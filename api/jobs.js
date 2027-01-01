// Vercel serverless function: GET /api/jobs
import { SOURCES, rank } from "./_jobs.js";
import { YC_URL, HN_THREADS, hnComments, parseYC, rankYC, hiringThreads, parseHN, rankHN } from "./_startups.js";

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

async function json(url, parse) {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < 6 * 3600_000) return hit.data;
  const res = await fetch(url, { headers: { "User-Agent": AGENT, Accept: "application/json" }, signal: AbortSignal.timeout(9000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = parse(await res.json());
  cache.set(url, { at: Date.now(), data });
  return data;
}

async function hackerNews() {
  const threads = await json(HN_THREADS, hiringThreads);
  if (!threads.length) throw new Error("no hiring thread found");
  // The newest thread is thin in the first days of a month, so the one before is read too.
  const read = await Promise.allSettled(threads.map((t) => json(hnComments(t.objectID), (d) => parseHN(d, t.objectID))));
  const ok = read.filter((r) => r.status === "fulfilled");
  if (!ok.length) throw read[0].reason;
  return { jobs: ok.flatMap((r) => r.value), threads: threads.filter((_, i) => read[i].status === "fulfilled").map((t) => t.title) };
}

async function startups(q, split, res) {
  const skills = split("skills");
  const areas = split("areas").slice(0, 10).map((a) => a.toLowerCase());
  const [yc, hn] = await Promise.allSettled([json(YC_URL, parseYC), hackerNews()]);
  const failed = {};
  if (yc.status === "rejected") failed["Y Combinator"] = String(yc.reason?.message || "no answer").slice(0, 60);
  if (hn.status === "rejected") failed["Hacker News"] = String(hn.reason?.message || "no answer").slice(0, 60);
  if (Object.keys(failed).length) console.error("startup sources failed:", failed);
  const maxSize = Math.max(0, Math.min(10000, Number(q.get("size") ?? 50) || 0));
  // A failed answer must not be kept by the cache for six hours.
  res.setHeader("Cache-Control", Object.keys(failed).length ? "no-store" : "s-maxage=21600, stale-while-revalidate=3600");
  return res.status(200).json({
    yc: yc.status === "fulfilled" ? rankYC(yc.value, { areas, skills, maxSize, remoteOnly: q.get("remote") !== "0" }) : null,
    hn: hn.status === "fulfilled" ? { ...rankHN(hn.value.jobs, { skills, titles: split("titles").slice(0, 8) }), threads: hn.value.threads } : null,
    failed,
  });
}

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Use GET." });
  const q = new URL(req.url, "http://x").searchParams;
  const split = (k) => (q.get(k) || "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 40);
  if (q.get("type") === "startups") return startups(q, split, res);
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
