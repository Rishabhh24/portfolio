"""
Renders stills from the layer masters:
  public/laptop/assembled-600.webp / assembled-1200.webp  – transparent assembled laptop
  public/og.png                                           – 1200x630 social card
  public/apple-touch-icon.png                             – 180x180 icon

Usage: python scripts/laptop/render_stills.py
Assembled offsets come from the manifest (scripts/laptop/components.json → 'asm').
"""
import json, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
M = json.load(open(os.path.join(ROOT, "assets-src/laptop/manifest.json")))
W, H = M["stage"]["w"], M["stage"]["h"]
LAYERS = {l["id"]: l for l in M["layers"]}


def load(i):
    return Image.open(os.path.join(ROOT, "assets-src/laptop/layers", f"{i}.png")).convert("RGBA")


def assembled():
    """Lid on the deck; the base is tucked out of sight behind it, internals hidden."""
    ids = [i for i in ("display", "topcase", "trackpad", "keyboard") if i in LAYERS]
    cv = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    for i in sorted(ids, key=lambda i: LAYERS[i]["z"]):
        l = LAYERS[i]
        cv.alpha_composite(load(i), (round(l["x"] * W), round((l["y"] + l["asm"]) * H)))
    return cv.crop(cv.getbbox())


def exploded():
    cv = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    for l in sorted(M["layers"], key=lambda l: l["z"]):
        cv.alpha_composite(load(l["id"]), (round(l["x"] * W), round(l["y"] * H)))
    return cv.crop(cv.getbbox())


out = os.path.join(ROOT, "public")
a = assembled()
for w in (600, 1200):
    h = round(a.height * w / a.width)
    a.resize((w, h), Image.LANCZOS).save(os.path.join(out, "laptop", f"assembled-{w}.webp"), quality=86, method=6)
print("assembled size ratio", a.width, a.height)

# social card
og = Image.new("RGB", (1200, 630), (11, 11, 12))
glow = Image.new("L", (1200, 630), 0)
ImageDraw.Draw(glow).ellipse((620, 40, 1180, 620), fill=70)
glow = glow.filter(ImageFilter.GaussianBlur(90))
og.paste(Image.new("RGB", og.size, (60, 70, 140)), (0, 0), glow)
e = exploded()
eh = 600
e = e.resize((round(e.width * eh / e.height), eh), Image.LANCZOS)
og.paste(e, (1200 - e.width - 70, 15), e)
d = ImageDraw.Draw(og)


def font(size, bold=True):
    for p in ["/System/Library/Fonts/Supplemental/Arial Bold.ttf" if bold else "/System/Library/Fonts/Supplemental/Arial.ttf",
              "/Library/Fonts/Arial.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"]:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


d.text((64, 200), "Rishab Lakhotra", font=font(68), fill="white")
d.text((64, 285), "AI / ML Engineer", font=font(40), fill=(140, 140, 135))
d.text((64, 372), "LLM apps · Agents · RAG · Real-time vision", font=font(26, False), fill=(190, 190, 196))
d.rounded_rectangle((64, 440, 330, 490), radius=25, fill=(31, 61, 255))
d.text((88, 452), "Los Angeles, CA", font=font(22), fill="white")
og.save(os.path.join(out, "og.png"), optimize=True)

# touch icon
ic = Image.new("RGB", (180, 180), (31, 61, 255))
s = a.resize((150, round(a.height * 150 / a.width)), Image.LANCZOS)
ic.paste(s, (15, (180 - s.height) // 2), s)
ic.save(os.path.join(out, "apple-touch-icon.png"))
print("done")
