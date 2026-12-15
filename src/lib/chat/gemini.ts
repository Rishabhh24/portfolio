/**
 * Minimal streaming client for the Gemini API (REST + server-sent events),
 * with a fallback chain: if a model is over quota, overloaded or slow to
 * start, the next one is tried. A model is only abandoned before any text
 * has been streamed, so visitors never see a half answer restart.
 */

export type Turn = { role: "user" | "model"; text: string };

const API = "https://generativelanguage.googleapis.com/v1beta/models";

// fastest first; each model has its own free-tier quota, so the chain also
// stretches the daily allowance
const DEFAULT_MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-flash-lite-latest"];

export function models(): string[] {
  const fromEnv = process.env.GEMINI_MODELS?.split(",").map((m) => m.trim()).filter(Boolean);
  return fromEnv?.length ? fromEnv : DEFAULT_MODELS;
}

const START_TIMEOUT_MS = 9000; // give up on a model if no text arrives within this

export class ChatError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

type Opts = { system: string; turns: Turn[]; signal: AbortSignal; maxOutputTokens?: number };

/**
 * Yields the answer as text deltas. Returns which model produced it.
 */
export type Done = { model: string; finish: string; tokens?: { in?: number; out?: number; thought?: number; cached?: number } };

export async function* streamAnswer(opts: Opts): AsyncGenerator<string, Done> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new ChatError("GEMINI_API_KEY is not set", 500);

  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: opts.system }] },
    contents: opts.turns.map((t) => ({ role: t.role, parts: [{ text: t.text }] })),
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: opts.maxOutputTokens ?? 3000, // includes hidden thinking tokens
      thinkingConfig: { thinkingLevel: "low" },
    },
  });

  let lastError = new ChatError("No model available", 503);
  for (const model of models()) {
    if (opts.signal.aborted) break;
    const started = new AbortController();
    const timer = setTimeout(() => started.abort(), START_TIMEOUT_MS);
    const signal = AbortSignal.any([opts.signal, started.signal]);
    let sentText = false;
    let finish = "";
    let usage: Record<string, number> | undefined;
    try {
      const res = await fetch(`${API}/${model}:streamGenerateContent?alt=sse`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": key },
        body,
        signal,
      });
      if (!res.ok || !res.body) {
        const detail = await res.text().catch(() => "");
        lastError = new ChatError(`${model} → HTTP ${res.status} ${detail.slice(0, 200)}`, res.status === 429 ? 429 : 503);
        clearTimeout(timer);
        continue; // quota, overload, retired model: try the next one
      }

      const decoder = new TextDecoder();
      let buf = "";
      for await (const chunk of res.body as unknown as AsyncIterable<Uint8Array>) {
        buf += decoder.decode(chunk, { stream: true });
        let nl: number;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          if (!line.startsWith("data:")) continue;
          const data = JSON.parse(line.slice(5));
          const cand = data.candidates?.[0];
          usage = data.usageMetadata ?? usage;
          if (cand?.finishReason) finish = cand.finishReason;
          for (const part of cand?.content?.parts ?? []) {
            if (typeof part.text === "string" && part.text && !part.thought) {
              if (!sentText) clearTimeout(timer);
              sentText = true;
              yield part.text;
            }
          }
          if (cand?.finishReason && cand.finishReason !== "STOP" && cand.finishReason !== "MAX_TOKENS" && !sentText) {
            throw new ChatError(`${model} finished with ${cand.finishReason}`, 503);
          }
        }
      }
      clearTimeout(timer);
      if (sentText)
        return {
          model,
          finish,
          tokens: { in: usage?.promptTokenCount, out: usage?.candidatesTokenCount, thought: usage?.thoughtsTokenCount, cached: usage?.cachedContentTokenCount },
        };
      lastError = new ChatError(`${model} returned no text`, 503);
    } catch (err) {
      clearTimeout(timer);
      if (opts.signal.aborted) throw err; // the visitor left: stop quietly
      if (sentText) throw err; // can't switch models mid-answer
      lastError = err instanceof ChatError ? err : new ChatError(`${model} → ${(err as Error).message}`, 503);
    }
  }
  throw lastError;
}
