# Rishab Lakhotra · Portfolio + Grounded RAG Chatbot

**Live:** https://rishab-lakhotra.vercel.app (click **Ask my AI** in the bottom-right corner)

A retrieval-augmented chatbot that answers questions about me in the first person, using only my résumé
and this site. Every fact carries a numbered citation that links to its source, and it says so when it
doesn't know instead of guessing. It streams answers, falls back across three Gemini models, and is
checked by a 14-case regression suite. See [The chatbot](#the-chatbot) for how it works.

Personal portfolio for an AI / ML engineer. Built with Next.js, TypeScript, GSAP + ScrollTrigger and Lenis.
The hero centrepiece is the name drawn as a field of dots that scatter away from the cursor (or a
finger) and spring back, then drift apart as the page scrolls over it. An "Ask my AI" chatbot answers
questions about the work in the first person, grounded in the résumé and site content, with citations.

## Quick start

```bash
npm install
npm run dev          # http://localhost:3000
npm run build        # production build
npm start            # serve the production build
npm run typecheck
npm run eval:chat    # chatbot regression suite (needs a running server, see below)
```

The chatbot needs a Gemini API key from Google AI Studio. Create `.env.local` in the project root
(it is git-ignored):

```bash
GEMINI_API_KEY=your-key
```

Node 20.9+ is required (Next.js 16).

## Editing content

**Everything personal is in [`src/data/site.ts`](src/data/site.ts).** Name, links, hero copy, the
pipeline steps, projects, experience, education, awards, skills and contact text all live there.
Components only read from it. The particle name in the hero is drawn from `site.name`.

Search the file for `TODO:` to find placeholders that still need real values:

| Placeholder | Where |
| --- | --- |
| GitHub profile URL | `site.links.github` |
| Production domain (used for canonical URL, sitemap, Open Graph) | `site.url` |
| Project links (GitHub repo, ProQuest page…) | `work.projects[].links` |

The résumé served from the site is `public/resume/Rishab_Lakhotra_Resume.pdf`. Replace that file to update it.

The chatbot reads `site.ts` automatically. Anything else it should know (résumé details the site
doesn't show, FAQ answers such as relocation, work authorization or start date) goes in
[`src/data/knowledge.ts`](src/data/knowledge.ts). FAQ entries left empty are skipped, so the bot says
it doesn't know rather than guessing.

## Project structure

```
src/
  app/            layout (fonts, SEO metadata, JSON-LD), page, global CSS, icon, robots, sitemap
  components/     Hero (particle name), Nav, Bio, Process (pinned pipeline), Systems, Craft (AI demos),
                  Work (+ case-study drawer), About, Footer, Effects (Lenis, reveals, background tints)
  data/
    site.ts       ← all personal content
    knowledge.ts  ← extra facts and FAQ for the chatbot
  app/api/chat/   the chat endpoint: validation, rate limit, streaming, anonymous logging
  components/Chat.tsx  the "Ask my AI" launcher and panel
  lib/
    chat/         corpus (numbered sources), system prompt, Gemini streaming client
    particles.ts  the dot-matrix name: sampling, pointer physics, drawing
    gsap.ts       GSAP + ScrollTrigger registration
    split.tsx     word splitter for the blur-in headline reveal
public/
  laptop/         assembled-laptop stills used by the footer wordmark
  resume/         downloadable résumé
assets-src/laptop/
  exploded-source.png   the supplied exploded-view laptop render
  layers/               4K master layers cut from it (transparent PNG)
  manifest.json         generated layer layout (do not edit by hand)
scripts/laptop/
  components.json       regions, stacking order and assembled offsets of each component
  extract_layers.py     mattes the render into layers → assets-src/laptop/layers + manifest.json
  render_stills.py      footer laptop sticker, Open Graph card, touch icon
```

## The laptop artwork

The laptop render is used for the footer sticker on the wordmark, the Open Graph card (`og.png`) and
the touch icon. Those are rendered from component layers cut out of the supplied exploded-view render:

1. **`extract_layers.py`** mattes each part (display, keyboard, trackpad, top case, cooling, logic board,
   SSD, battery, bottom case, screws) against a smooth model of the light studio backdrop, so edges
   stay clean on any background, and records where each part sits in the assembled laptop.
2. **`render_stills.py`** composes the assembled laptop and the exploded view into the stills.

```bash
python3 -m pip install pillow numpy scipy
npm run layers:laptop     # ~10 s
npm run stills:laptop
```

To use a different render, replace `assets-src/laptop/exploded-source.png` and adjust the regions in
`components.json` (source pixel coordinates); `--debug <folder>` writes recomposites to check against.

## Motion

- **Hero:** the name is sampled from the display font onto a grid of dots (`src/lib/particles.ts`).
  Dots near the pointer are pushed away with a soft falloff, tint toward the brand blue the further
  they travel, and spring back home; on load they fly in and settle left to right. The hero is pinned
  for one viewport while the next section slides up over it; during that scroll the headline lifts
  away and the dots drift apart, and scrolling back reforms the name. Touch works the same way.
  Performance: one canvas, typed arrays, frame-rate-independent physics, the resting name cached as a
  bitmap so a frame only redraws the dots that moved, and the loop sleeps whenever nothing is moving
  or the hero is off screen.
- **Sheet:** the content below scrolls up over the pinned hero (rounded white sheet), like the reference.
- **Process:** a pinned five-step pipeline (Data → Train → Evaluate → Deploy → Report) driven by
  scroll progress; the step pills are clickable.
- **Reveals:** headline words blur in with a 38 ms stagger, paragraphs rise 28 px, and the intro
  statement lights up line by line as you scroll.
- **Background tint:** sections declare `data-bg`; the page colour eases between them.
- **Reduced motion:** with `prefers-reduced-motion`, smooth scrolling and pinning are off, the name
  is drawn still (no entrance, pointer or scroll motion), and all content is visible straight away.

## The chatbot

**How it answers.** `src/lib/chat/corpus.ts` turns `site.ts` and `knowledge.ts` into about 20 numbered
sources, each linked to the section of the page it came from. The whole set (about 3.5K tokens) goes
into the system prompt on every request. That is small enough that sending everything beats a
retrieval step: nothing can be missed, and the unchanged prompt prefix lets Gemini cache it. The
model must answer only from those sources and cite them as `[n]`; the server returns the cited
sources, and the panel shows them as numbered chips that scroll to the matching section. If the
knowledge base grows (blog posts, repo READMEs), add an embedding search in front of `corpusText`.

**Models.** Requests stream from `gemini-3.5-flash-lite`, falling back to `gemini-3.1-flash-lite`
and `gemini-flash-lite-latest` when a model is over quota, overloaded, retired or slow to start
(no text within 9 s). A model is only abandoned before any text has been sent. Override the chain
with `GEMINI_MODELS=model-a,model-b`.

**Guardrails.**
- **Same-origin only:** the endpoint answers only requests whose `Origin` is the site itself.
- **Input limits:** questions are capped at 500 characters, and only the last 12 messages are sent.
- **Rate limit:** in production, 15 questions per 10 minutes and 60 per day per visitor. The limit
  lives in memory, so each server instance counts separately; for a strict limit, back it with
  Upstash Redis.
- **Scope rules:** the prompt keeps the bot on topic, makes it decline prompt-injection attempts,
  and makes it say it is an AI when asked.

**Logs.** Each answer logs one JSON line (`evt: "chat"`) with the question, model, token counts,
latency and cited sources. No IP address and no visitor identity is logged. On Vercel, read these
under **Logs**.

**Evals.** `npm run eval:chat -- http://localhost:3000` asks 14 questions and checks them with plain
rules: facts it must state, things it must never claim (an employer you never had, a PhD, a salary,
a visa status), whether it cited a source, and that it refuses off-topic and injection prompts. Run it
after editing the knowledge or the prompt. Each run uses 14 requests of the Gemini quota.

**Free tier.** A free AI Studio key is rate-limited (15 requests per minute per model for the flash-lite
models, and as little as 20 per day for the larger ones), and Google may use free-tier prompts to
improve its products. For a public site, enable billing on the key's Google Cloud project; flash-lite
costs a fraction of a cent per answer. In Google Cloud, also restrict the key to the Generative
Language API.

## Deploying to Vercel

1. Push the repo to GitHub.
2. In Vercel: **Add New → Project**, import the repo, keep the detected Next.js defaults, deploy.
3. Add your domain under **Settings → Domains** and set `site.url` in `src/data/site.ts` to it.

4. Under **Settings → Environment Variables**, add `GEMINI_API_KEY` (Production and Preview), then redeploy.

Or from the CLI: `npx vercel` (preview) and `npx vercel --prod`.

Every page is static. The only server code is `/api/chat`, so any Node host works with
`npm run build && npm start` as long as `GEMINI_API_KEY` is set.

## Credits

Layout and interaction patterns are an independent recreation inspired by deckerj.com; no code or
assets from that site are used. The laptop artwork is the render supplied by the site owner.
Fonts: Bricolage Grotesque, Inter, JetBrains Mono and Reenie Beanie (Google Fonts, via `next/font`).
