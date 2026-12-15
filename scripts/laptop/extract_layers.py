"""
Cut the exploded-view laptop render into independently animatable layers.

Usage (from repo root, with Pillow + numpy + scipy installed):
    python scripts/laptop/extract_layers.py [--source path/to/image.png] [--upscaled path/to/x4.png] [--debug dir]

Writes RGBA layers to assets-src/laptop/layers/ (4K masters, laptop stage height 3860 px)
and the layout manifest to assets-src/laptop/manifest.json. Afterwards run
`npm run stills:laptop` to render the footer sticker, Open Graph card and touch icon.

The source is a studio render on a light, slightly graded backdrop. Each part is
separated by matting against a smooth model of that backdrop:

  1. backdrop model: small dark details (screws) are removed with a morphological
     closing, then the big parts are painted over from the surrounding backdrop
  2. a pixel belongs to a part when it is clearly darker than the backdrop; holes
     inside a part are filled, so dark and bright details alike stay solid
  3. edge alpha comes from projecting each pixel onto the line between the backdrop
     colour and the part's own colour, which removes the light halo around parts
     and gives clean anti-aliased edges on any page colour

--upscaled lets you feed an AI-upscaled copy of the same source (for example the
output of Real-ESRGAN x4). Its size can be anything; regions are scaled from the
source's coordinates.
"""
import argparse, json, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import scipy.ndimage as nd

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
CFG = json.load(open(os.path.join(os.path.dirname(__file__), "components.json")))
TARGET_LONG_EDGE = 3860  # px on the longest edge of the laptop stage

ap = argparse.ArgumentParser()
ap.add_argument("--source", default=os.path.join(ROOT, "assets-src/laptop", CFG["source"]))
ap.add_argument("--upscaled", default=None)
ap.add_argument("--debug", default=None, help="folder for debug composites")
args = ap.parse_args()

src = Image.open(args.source).convert("RGB")
SW, SH = src.size
sx0, sy0, sx1, sy1 = CFG["stage"]
stage_w, stage_h = sx1 - sx0, sy1 - sy0
S = TARGET_LONG_EDGE / max(stage_w, stage_h)
W, H = round(stage_w * S), round(stage_h * S)
print(f"scale x{S:.3f} -> stage {W}x{H}")


def disk(r):
    r = max(1, int(round(r)))
    y, x = np.ogrid[-r:r + 1, -r:r + 1]
    return x * x + y * y <= r * r


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ---------- 1. backdrop model (at source resolution, it is smooth) ----------
s_np = np.asarray(src).astype(np.float32)
s_lum = s_np.mean(axis=2)
edge_cols = np.r_[0:40, SW - 40:SW]
row_bg = np.median(s_lum[:, edge_cols], axis=1)[:, None]
FLOOR = int(CFG.get("floor", SH))  # below this row sits the soft floor shadow (backdrop)
dark0 = (row_bg - s_lum) > 8
dark0[FLOOR:] = False
lab, n = nd.label(nd.binary_opening(dark0, structure=disk(1)))
sizes = np.asarray(nd.sum(dark0, lab, range(1, n + 1))) if n else np.zeros(0)
big = np.isin(lab, np.where(sizes > 3000)[0] + 1)      # the parts themselves
small = dark0 & ~big                                  # screws and specks on the backdrop
big = nd.binary_dilation(big, structure=disk(1))
small = nd.binary_dilation(small, structure=disk(3)) & ~big
# backdrop pixels are trusted as they are (they carry the real local shading);
# under small specks the backdrop comes from a grey closing, under parts it is
# painted in from the surrounding backdrop
closed = np.stack([nd.grey_closing(s_np[..., c], size=(21, 21)) for c in range(3)], axis=2)
bg = np.where(small[..., None], closed, s_np)
bg[FLOOR:] = closed[FLOOR:]  # screws on the floor shadow: backdrop = shadow without screws
filled = ~big
for sigma in (4, 12, 32, 90):
    w = nd.gaussian_filter(filled.astype(np.float32), sigma)
    est = np.stack([nd.gaussian_filter(bg[..., c] * filled, sigma) for c in range(3)], 2) / np.maximum(w, 1e-4)[..., None]
    take = ~filled & (w > 0.02)
    bg[take] = est[take]
    filled |= take
bg = np.stack([nd.gaussian_filter(bg[..., c], 1.2) for c in range(3)], 2)

# ---------- 2. high-res plates ----------
box = (sx0, sy0, sx1, sy1)
if args.upscaled:
    up = Image.open(args.upscaled).convert("RGB")
    k = up.size[0] / SW
    base = up.crop(tuple(round(v * k) for v in box)).resize((W, H), Image.LANCZOS)
else:
    base = src.crop(box).resize((W, H), Image.LANCZOS)
    # recover some micro-contrast lost to interpolation
    base = base.filter(ImageFilter.UnsharpMask(radius=S * 0.8, percent=45, threshold=2))
P_all = np.asarray(base).astype(np.float32)
bg_img = Image.fromarray(np.clip(bg, 0, 255).astype(np.uint8)).crop(box).resize((W, H), Image.BICUBIC)
B_all = np.asarray(bg_img).astype(np.float32)


def to_px(pt):
    return ((pt[0] - sx0) * S, (pt[1] - sy0) * S)


def poly_alpha(polys, x0, y0, w, h, ss=4):
    """Anti-aliased polygon coverage (supersampled) in a crop."""
    im = Image.new("L", (w * ss, h * ss), 0)
    d = ImageDraw.Draw(im)
    for poly in polys:
        d.polygon([((px - x0) * ss, (py - y0) * ss) for px, py in (to_px(p) for p in poly)], fill=255)
    return np.asarray(im.resize((w, h), Image.BOX)).astype(np.float32) / 255


def comp_box(comp):
    pts = np.array([to_px(p) for poly in comp["polys"] for p in poly])
    x0, y0 = np.floor(pts.min(0)).astype(int)
    x1, y1 = np.ceil(pts.max(0)).astype(int)
    return max(0, x0), max(0, y0), min(W, x1), min(H, y1)


comps = {c["id"]: c for c in CFG["components"]}
layers, masks = {}, {}
rng = np.random.default_rng(7)

# hard parts first (their hosts need the masks to paint what they cover)
order = sorted(CFG["components"], key=lambda c: 0 if c.get("hard") else 1)
for comp in order:
    cid = comp["id"]
    x0, y0, x1, y1 = comp_box(comp)
    w, h = x1 - x0, y1 - y0
    P = P_all[y0:y1, x0:x1].copy()
    B = B_all[y0:y1, x0:x1]
    region_a = poly_alpha(comp["polys"], x0, y0, w, h)
    region = region_a > 0.5

    if comp.get("hard"):
        alpha = region_a
        col = P
        core = region
    else:
        th = comp["th"]
        dark = (B - P).mean(axis=2)
        core = (dark > th) & region
        if comp.get("chroma"):  # saturated metal (copper) can be as bright as the backdrop
            sat = P.max(axis=2) - P.min(axis=2) - (B.max(axis=2) - B.min(axis=2))
            core |= (sat > comp["chroma"]) & region
        core = nd.binary_opening(core, structure=disk(S * (0.35 if comp.get("small") else 0.6)))
        lab, n = nd.label(core)
        if n:
            sz = nd.sum(core, lab, range(1, n + 1))
            if comp.get("small"):
                core = np.isin(lab, np.where(sz > S * S * 12)[0] + 1)
            else:  # one solid part: keep the main piece only
                core = lab == (int(np.argmax(sz)) + 1)
        if "fillmax" in comp:
            holes = nd.binary_fill_holes(core) & ~core
            hl, hn = nd.label(holes)
            if hn:
                hs = nd.sum(holes, hl, range(1, hn + 1))
                core |= np.isin(hl, np.where(hs <= comp["fillmax"] * S * S)[0] + 1)
        else:
            core = nd.binary_fill_holes(core)
        if comp.get("solid"):  # plates whose highlights run into the edge (copper block)
            core |= poly_alpha(comp["solid"], x0, y0, w, h) > 0.5
        core &= region

        interior = nd.binary_erosion(core, structure=disk(S * 0.9))
        band = nd.binary_dilation(core, structure=disk(S * 1.4)) & ~interior & region
        # each band pixel borrows the colour of the nearest interior pixel as "pure part colour"
        _, (iy, ix) = nd.distance_transform_edt(~interior, return_indices=True)
        F = P[iy, ix]
        FB = F - B
        denom = (FB * FB).sum(axis=2)
        a_proj = ((P - B) * FB).sum(axis=2) / np.maximum(denom, 1e-3)
        a_dark = smoothstep(2, th * 1.6, dark)
        a_band = np.where(denom > 22 * 22, a_proj, a_dark)
        a_band = np.clip(a_band, 0, 1)
        alpha = np.where(interior, 1.0, np.where(band, a_band, 0.0)).astype(np.float32)
        # un-mix the backdrop from edge pixels
        decon = np.clip(B + (P - B) / np.maximum(alpha, 0.05)[..., None], 0, 255)
        wgt = smoothstep(0.3, 0.85, alpha)[..., None]
        col = np.where(interior[..., None], P, F * (1 - wgt) + decon * wgt)

    # paint the area hard parts leave behind on their host
    for other, style in comp.get("fill", {}).items():
        ox0, oy0, oa, _ = layers[other]
        hole = np.zeros((h, w), np.float32)
        oh, ow = oa.shape
        gx0, gx1 = max(x0, ox0), min(x0 + w, ox0 + ow)
        gy0, gy1 = max(y0, oy0), min(y0 + h, oy0 + oh)
        hole[gy0 - y0:gy1 - y0, gx0 - x0:gx1 - x0] = oa[gy0 - oy0:gy1 - oy0, gx0 - ox0:gx1 - ox0]
        hm = nd.binary_dilation(hole > 0.02, structure=disk(S * 0.5))
        ring = nd.binary_dilation(hm, structure=disk(S * 4)) & ~hm & (alpha > 0.99)
        deck = P[ring].mean(axis=0) if ring.any() else np.array([80, 80, 84], np.float32)
        noise = rng.normal(0, 1.4, (h, w, 1)).astype(np.float32)
        if style == "keybed":
            yy = np.linspace(0, 1, h, dtype=np.float32)[:, None, None]
            tone = deck * (0.36 + 0.08 * yy) + noise
        else:  # recess: a shallow, slightly darker pocket with a shaded lip
            edge = hm & ~nd.binary_erosion(hm, structure=disk(S * 1.1))
            tone = np.broadcast_to(deck * 0.8, (h, w, 3)) + noise
            tone = np.where(edge[..., None], deck * 0.55, tone)
        col = np.where(hm[..., None], tone, col)
        alpha = np.where(hm, 1.0, alpha)

    layers[cid] = (x0, y0, alpha, np.clip(col, 0, 255))
    masks[cid] = core

# ---------- write layers + manifest ----------
out_dir = os.path.join(ROOT, "assets-src/laptop/layers")
os.makedirs(out_dir, exist_ok=True)
for f in os.listdir(out_dir):
    if f.endswith(".png"):
        os.remove(os.path.join(out_dir, f))
manifest = []
for comp in sorted(CFG["components"], key=lambda c: -c["z"]):
    cid = comp["id"]
    x0, y0, a, col = layers[cid]
    vis = a > 0.01
    if not vis.any():
        print("empty layer", cid)
        continue
    ys, xs = np.where(vis)
    bx0, by0, bx1, by1 = max(0, xs.min() - 2), max(0, ys.min() - 2), min(a.shape[1], xs.max() + 3), min(a.shape[0], ys.max() + 3)
    rgba = np.dstack([col[by0:by1, bx0:bx1], a[by0:by1, bx0:bx1] * 255]).round().astype(np.uint8)
    Image.fromarray(rgba).save(os.path.join(out_dir, f"{cid}.png"), optimize=True)
    X0, Y0 = x0 + bx0, y0 + by0
    sub = a[by0:by1, bx0:bx1] > 0.5
    sy = np.where(sub)[0]
    manifest.append({
        "id": cid,
        "z": comp["z"],
        "x": X0 / W, "y": Y0 / H, "w": (bx1 - bx0) / W, "h": (by1 - by0) / H,
        "cy": (Y0 + sy.mean()) / H,
        "top": (Y0 + sy.min()) / H, "bottom": (Y0 + sy.max() + 1) / H,
        "asm": comp.get("asm", 0) * S / H,
        "asmScale": comp.get("asmScale", [1, 1]),
        "tucked": bool(comp.get("tucked")),
        "px": [int(bx1 - bx0), int(by1 - by0)],
    })
    print(f"{cid:11s} {bx1-bx0:5d}x{by1-by0:<5d}  src y {sy0 + Y0 / S:6.1f}–{sy0 + (Y0 + by1 - by0) / S:6.1f}")

# assembled bounding box (parts with an 'asm' offset), in stage fractions
asm_ids = [c["id"] for c in CFG["components"] if "asm" in c and not c.get("tucked")]
acc = np.zeros((H, W), bool)
for cid in asm_ids:
    x0, y0, a, _ = layers[cid]
    dy = round(comps[cid]["asm"] * S)
    h, w = a.shape
    ys, ye = y0 + dy, y0 + dy + h
    cy0, cy1 = max(0, ys), min(H, ye)
    acc[cy0:cy1, x0:x0 + w] |= a[cy0 - ys:cy1 - ys] > 0.5
ys, xs = np.where(acc)
assembled = {"top": ys.min() / H, "bottom": (ys.max() + 1) / H, "left": xs.min() / W, "right": (xs.max() + 1) / W}

json.dump({"stage": {"w": W, "h": H, "aspect": W / H}, "assembled": assembled, "layers": manifest},
          open(os.path.join(ROOT, "assets-src/laptop/manifest.json"), "w"), indent=2)
print("assembled box", {k: round(v, 4) for k, v in assembled.items()})

if args.debug:
    os.makedirs(args.debug, exist_ok=True)
    for name, asm in (("exploded", False), ("assembled", True)):
        for bg_name, bgc in (("white", 255.0), ("black", 12.0)):
            canvas = np.full((H, W, 3), bgc, np.float32)
            for comp in sorted(CFG["components"], key=lambda c: c["z"]):
                cid = comp["id"]
                if asm and ("asm" not in comp or comp.get("tucked")):
                    continue
                x0, y0, a, col = layers[cid]
                dy = round(comp.get("asm", 0) * S) if asm else 0
                h, w = a.shape
                ys, ye = y0 + dy, y0 + dy + h
                cy0, cy1 = max(0, ys), min(H, ye)
                sl = (slice(cy0, cy1), slice(x0, x0 + w))
                aa = a[cy0 - ys:cy1 - ys, :, None]
                canvas[sl] = canvas[sl] * (1 - aa) + col[cy0 - ys:cy1 - ys] * aa
            Image.fromarray(canvas.astype(np.uint8)).resize((W // 3, H // 3), Image.LANCZOS).save(
                os.path.join(args.debug, f"{name}-{bg_name}.png"))
print("done")
