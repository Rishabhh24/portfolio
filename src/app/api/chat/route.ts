import { site } from "@/data/site";
import { corpus } from "@/lib/chat/corpus";
import { systemPrompt } from "@/lib/chat/prompt";
import { ChatError, streamAnswer, type Done, type Turn } from "@/lib/chat/gemini";

export const maxDuration = 30;

/* ── limits ─────────────────────────────────────────────────────────────────── */
const MAX_QUESTION = 500; // characters in the newest message
const MAX_TURN = 4000; // characters in any earlier message (answers can be long)
const MAX_TURNS = 12; // messages of history sent to the model
const PER_IP = [
  { windowMs: 10 * 60_000, max: 15 },
  { windowMs: 24 * 60 * 60_000, max: 60 },
];

/* Best-effort per-visitor rate limit. It lives in memory, so each server
   instance counts separately; good enough to stop casual abuse. For a hard
   limit across instances, swap in a shared store such as Upstash Redis.
   Off in development so local testing and `npm run eval:chat` aren't blocked. */
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const longest = Math.max(...PER_IP.map((l) => l.windowMs));
  const list = (hits.get(ip) ?? []).filter((t) => now - t < longest);
  const over = PER_IP.some((l) => list.filter((t) => now - t < l.windowMs).length >= l.max);
  if (!over) list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.length || now - v[v.length - 1] > longest) hits.delete(k);
  return over;
}

/** [3], [2][5] and [2, 5] all count as citations */
const CITE = /\[(\d+(?:\s*,\s*\d+)*)\]/g;

const json = (status: number, error: string) => Response.json({ error }, { status });

type Incoming = { role: "user" | "assistant"; text: string };

function parse(body: unknown): Turn[] | string {
  const msgs = (body as { messages?: unknown })?.messages;
  if (!Array.isArray(msgs) || msgs.length === 0) return "No message.";
  const recent = msgs.slice(-MAX_TURNS) as Incoming[];
  const turns: Turn[] = [];
  for (const [i, m] of recent.entries()) {
    const last = i === recent.length - 1;
    if (!m || (m.role !== "user" && m.role !== "assistant") || typeof m.text !== "string") return "Bad message.";
    const text = m.text.trim();
    if (!text) return "Empty message.";
    if (text.length > (last ? MAX_QUESTION : MAX_TURN)) return last ? `Please keep questions under ${MAX_QUESTION} characters.` : "Conversation too long.";
    turns.push({ role: m.role === "user" ? "user" : "model", text });
  }
  while (turns.length && turns[0].role !== "user") turns.shift(); // history must open with the visitor
  if (!turns.length || turns[turns.length - 1].role !== "user") return "The last message must be a question.";
  return turns;
}

export async function POST(req: Request) {
  // only this site's own pages may call the endpoint
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  let originHost = "";
  try {
    originHost = new URL(req.headers.get("origin") ?? "").host;
  } catch {}
  if (!host || originHost !== host) return json(403, "Forbidden.");

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
  if (process.env.NODE_ENV === "production" && limited(ip)) return json(429, "You've asked a lot of questions! Give it a few minutes, or just email me.");

  const turns = parse(await req.json().catch(() => null));
  if (typeof turns === "string") return json(400, turns);

  const today = new Date().toLocaleDateString("en-US", { timeZone: site.timezone, year: "numeric", month: "long", day: "numeric" });
  const t0 = Date.now();
  const answer = streamAnswer({ system: systemPrompt(today), turns, signal: req.signal });

  // wait for the first words, so a failure can still be a proper HTTP error
  let first: IteratorResult<string, Done>;
  try {
    first = await answer.next();
  } catch (err) {
    const status = err instanceof ChatError ? err.status : 503;
    console.error(JSON.stringify({ evt: "chat_error", error: (err as Error).message.slice(0, 300) }));
    return json(
      status === 429 ? 503 : status,
      status === 500 ? "The chat isn't configured yet." : "I'm a little overloaded right now. Try again in a minute, or email me.",
    );
  }

  const enc = new TextEncoder();
  const line = (o: object) => enc.encode(JSON.stringify(o) + "\n");
  const question = turns[turns.length - 1].text;

  const stream = new ReadableStream<Uint8Array>({
    async start(ctrl) {
      let text = "";
      let done: Done | undefined;
      let failed = false;
      try {
        let step = first;
        while (!step.done) {
          text += step.value;
          ctrl.enqueue(line({ t: "d", v: step.value }));
          step = await answer.next();
        }
        done = step.value;
      } catch (err) {
        failed = true;
        if (!req.signal.aborted) ctrl.enqueue(line({ t: "err", v: "Sorry, I lost my train of thought. Please ask again." }));
        console.error(JSON.stringify({ evt: "chat_error", error: (err as Error).message.slice(0, 300) }));
      }
      // only the sources the answer actually cited, in citation order
      const cited = [...new Set([...text.matchAll(CITE)].flatMap((m) => m[1].split(",").map(Number)))];
      const sources = cited
        .map((n) => corpus.find((c) => c.id === n))
        .filter((c): c is NonNullable<typeof c> => !!c)
        .map((c) => ({ n: c.id, title: c.title, href: c.href }));
      if (!failed) ctrl.enqueue(line({ t: "end", sources }));
      ctrl.close();

      // anonymous log: the question and how it went, never who asked
      console.info(
        JSON.stringify({ evt: "chat", q: question.slice(0, 300), turn: turns.length, ...done, ms: Date.now() - t0, chars: text.length, cited, failed }),
      );
    },
    cancel() {
      void answer.return({ model: "", finish: "cancelled" });
    },
  });

  return new Response(stream, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" },
  });
}
