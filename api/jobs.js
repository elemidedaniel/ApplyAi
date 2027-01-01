// Vercel serverless function: GET /api/jobs
import { SOURCES, rank } from "./_jobs.js";

const cache = new Map(); // the feeds ask not to be polled often
const AGENT = "Mozilla/5.0 (compatible; ApplyAI/1.0; +https://github.com/elemidedaniel/ApplyAi)";

async function load(name, url) {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < 6 * 3600_000) return hit.jobs;
  const res = await fetch(url, { headers: { "User-Agent": AGENT, Accept: "application/json, application/rss+xml, */*" }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const source = SOURCES[name];
  const jobs = source.parse(source.text ? await res.text() : await res.json());
  cache.set(url, { at: Date.now(), jobs });
  return jobs;
}

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Use GET." });
  const q = new URL(req.url, "http://x").searchParams;
  const split = (k) => (q.get(k) || "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 40);
  const titles = split("titles").slice(0, 8);
  const tasks = Object.entries(SOURCES).flatMap(([name, s]) => s.urls(titles).map((url) => [name, url]));
  const results = await Promise.allSettled(tasks.map(([name, url]) => load(name, url)));

  // A source failed only if every one of its addresses did; keep the reason.
  const failed = {};
  for (const name of Object.keys(SOURCES)) {
    const mine = results.filter((_, i) => tasks[i][0] === name);
    if (mine.length && mine.every((r) => r.status === "rejected")) failed[name] = String(mine[0].reason?.message || "no answer").slice(0, 60);
  }
  if (Object.keys(failed).length) console.error("job feeds failed:", failed);

  const found = rank(results.flatMap((r) => (r.status === "fulfilled" ? r.value : [])), { titles, skills: split("skills"), includeExcluded: q.get("all") === "1" });
  res.setHeader("Cache-Control", "s-maxage=21600, stale-while-revalidate=3600");
  return res.status(200).json({ ...found, failed });
}
