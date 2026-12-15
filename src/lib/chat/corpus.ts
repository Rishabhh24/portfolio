import { site, hero, bio, process, principles, craft, work, about, contact } from "@/data/site";
import { knowledge } from "@/data/knowledge";

/**
 * The chatbot's knowledge base: one small, self-contained chunk per fact
 * group, each tied to the place on the page (or the résumé) it came from.
 * Built from the same data the site renders, so the bot never drifts from it.
 */
export type Chunk = { id: number; title: string; href: string; text: string };

const strip = (s: string) => s.replace(/<[^>]+>/g, "");
const flat = (parts: readonly Record<string, string>[]) => parts.map((p) => p.t ?? p.chip ?? p.pill ?? "").join("");
const isReal = (u: string) => !u.includes("TODO");

function build(): Chunk[] {
  const out: Omit<Chunk, "id">[] = [];
  const add = (title: string, href: string, text: string) => out.push({ title, href, text: text.trim() });

  const links = Object.entries(site.links).filter(([, u]) => isReal(u)).map(([k, u]) => `${k}: ${u}`);
  add(
    "Profile & contact",
    "#contact",
    `${site.name}, ${site.role}, based in ${site.location}. ${site.seo.description} ${hero.titleA} ${hero.titleB} ` +
      `${contact.headB} Email: ${site.email}. Phone: ${knowledge.contact.phone}. ${knowledge.contact.preferred} ` +
      `${links.join(". ")}. Résumé: ${site.resume}.`,
  );
  add("In one sentence", "#intro", `${flat(bio.lead)} ${bio.lines.map(flat).join(" ")}`);

  add(
    "Thesis pipeline, step by step",
    "#process",
    `${process.frameTitle}. ${process.steps.map((s) => strip(s.caption)).join(" ")} ` +
      `Metrics: ${process.metrics.map((m) => `${m.k} ${m.v}%`).join(", ")}.`,
  );

  add(
    "How I build LLM systems",
    "#systems",
    `${principles.intro} Every stage answers one question: ${principles.journey.map((j) => `${j.k} ${j.q}`).join("; ")}. ` +
      `${principles.tiles.map((t) => `${t.title}: ${t.text}`).join(" ")} Fluent with: ${principles.fluent.map((f) => f.label).join(", ")}.`,
  );
  add(
    "How I work with AI",
    "#ai",
    `${craft.intro} ${craft.cards.map((c) => `${c.tag}. ${c.title} ${c.text}`).join(" ")} ` +
      craft.rules.map((r) => `${r.tag}: ${r.title} ${r.text}`).join(" "),
  );

  for (const p of work.projects) {
    const stats = p.stats?.map((s) => `${s.v} ${s.k}`).join(", ");
    add(
      `Project: ${p.title}`,
      "#work",
      `${p.title} (${p.kicker}, ${p.period}). ${p.summary} Stack: ${p.stack.join(", ")}.` +
        (p.pipeline ? ` Pipeline: ${p.pipeline.join(" → ")}.` : "") +
        (stats ? ` Key numbers: ${stats}.` : "") +
        ` ${p.bullets.map((b) => `${b.k}: ${b.v}`).join(" ")}`,
    );
  }

  for (const e of about.experience) add(`Experience: ${e.role}`, "#about", `${e.role} at ${e.org}, ${e.period}. ${e.text}`);
  add(
    "Education",
    "#about",
    about.education.map((e) => `${e.degree}, ${e.school} (${e.period})${e.note ? `, ${e.note}` : ""}.`).join(" "),
  );
  add(
    "Awards & publications",
    "#about",
    `${about.awards.map((a) => `${a.title} (${a.year}): ${a.text}`).join(" ")} Publications: ` +
      about.publications.map((p) => `“${p.title}”, ${p.venue}`).join("; ") + ".",
  );
  add("Skills", "#about", about.skills.map((s) => `${s.group}: ${s.items.join(", ")}.`).join(" "));

  for (const r of knowledge.resume) add(r.title, site.resume, r.text);
  const faq = knowledge.faq.filter((f) => f.a.trim());
  if (faq.length) add("FAQ", "#contact", faq.map((f) => `Q: ${f.q} A: ${f.a}`).join("\n"));

  return out.map((c, i) => ({ ...c, id: i + 1 }));
}

export const corpus: Chunk[] = build();

export const corpusText = corpus.map((c) => `[${c.id}] ${c.title}\n${c.text}`).join("\n\n");
