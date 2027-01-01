// Vercel serverless function: POST /api/ai
import * as general from "./_features.js";
import * as grounded from "./_grounded.js";
import * as outreach from "./_outreach.js";
import { ask, askJSON } from "./_llm.js";

const features = { ...general, ...grounded, ...outreach };
const MAX_INPUT_CHARS = 60_000;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Use POST." });
  }

  const { feature, input } = req.body ?? {};

  if (!Object.hasOwn(features, feature) || typeof input !== "object" || !input) {
    return res.status(400).json({ error: "Unknown feature or missing input." });
  }

  if (JSON.stringify(input).length > MAX_INPUT_CHARS) {
    return res.status(413).json({ error: "That is too long. Shorten the job post or your profile." });
  }

  if (!process.env.GROQ_API_KEY) {
    return res.status(500).json({ error: "The AI service is not configured." });
  }

  try {
    const result = await features[feature](input, { ask, askJSON });
    return res.status(200).json({ result });
  } catch (error) {
    console.error(feature, error.message);
    if (error.retryAfter) return res.status(429).json({ error: error.message, retryAfter: error.retryAfter });
    return res.status(502).json({ error: error.expose ? error.message : "The AI request failed. Please try again." });
  }
}
