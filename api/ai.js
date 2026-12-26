// Vercel serverless function: POST /api/ai
import * as features from "./_features.js";

const ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = "openai/gpt-oss-120b";
const MAX_INPUT_CHARS = 40_000;

async function ask(prompt) {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      max_completion_tokens: 8192,
    }),
  });

  if (!res.ok) throw new Error(`Groq API error: ${res.status}`);

  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error("Empty response from Groq");
  return text.trim();
}

// Strips the markdown fences the model sometimes wraps around JSON.
async function askJSON(prompt) {
  const raw = await ask(prompt);
  const clean = raw.replace(/^```(json)?\s*/i, "").replace(/```\s*$/, "").trim();
  return JSON.parse(clean);
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Use POST." });
  }

  const { feature, input } = req.body ?? {};

  if (!Object.hasOwn(features, feature) || typeof input !== "object" || !input) {
    return res.status(400).json({ error: "Unknown feature or missing input." });
  }

  if (JSON.stringify(input).length > MAX_INPUT_CHARS) {
    return res.status(413).json({ error: "The resume or job description is too long." });
  }

  if (!process.env.GROQ_API_KEY) {
    return res.status(500).json({ error: "The AI service is not configured." });
  }

  try {
    const result = await features[feature](input, { ask, askJSON });
    return res.status(200).json({ result });
  } catch (error) {
    console.error(feature, error.message);
    return res.status(502).json({ error: "The AI request failed. Please try again." });
  }
}
