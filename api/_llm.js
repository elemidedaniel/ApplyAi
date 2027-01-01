import { plain } from "../shared/text.js";

// Groq calls. Each model has its own per-minute limit on the free plan, so work is split
// between them and the other one is used when one is full.
const ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";
const MODELS = { writer: "openai/gpt-oss-120b", checker: "openai/gpt-oss-20b" };

export async function ask(prompt, { maxTokens = 3000, temperature = 0.3, system, role = "writer" } = {}) {
  const order = role === "checker" ? [MODELS.checker, MODELS.writer] : [MODELS.writer, MODELS.checker];
  let status = 0;
  let wait = 0;
  for (const model of order) {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: JSON.stringify({
        model,
        messages: [...(system ? [{ role: "system", content: system }] : []), { role: "user", content: prompt }],
        temperature,
        seed: 7,
        max_completion_tokens: maxTokens,
        reasoning_effort: "low",
        include_reasoning: false,
      }),
    });
    status = res.status;
    if (res.ok) {
      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content?.trim();
      if (text) return plain(text);
      continue;
    }
    if (status === 429) {
      const seconds = Math.ceil(Number(res.headers?.get("retry-after")) || 20);
      wait = wait ? Math.min(wait, seconds) : seconds;
    }
    if (status !== 429 && status !== 413 && status < 500) break;
  }
  const limited = status === 429 || status === 413;
  const error = new Error(limited ? "The free AI limit was reached. Wait a minute and try again." : `Groq API error: ${status || "empty reply"}`);
  error.expose = limited;
  error.retryAfter = status === 429 ? wait : 0;
  throw error;
}

export function parseJSON(raw) {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("The AI did not return JSON");
  return JSON.parse(raw.slice(start, end + 1));
}

export const askJSON = async (prompt, options) => parseJSON(await ask(prompt, options));
