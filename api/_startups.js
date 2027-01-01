// Finds startups from two public sources: the Y Combinator directory (an unofficial
// mirror) and Hacker News "Who is hiring?". No AI, so every fact comes from the listing.
import { covers } from "../shared/ground.js";
import { plain } from "../shared/text.js";
import { eligibility } from "./_jobs.js";

export const YC_URL = "https://yc-oss.github.io/api/companies/hiring.json";
export const HN_THREADS = "https://hn.algolia.com/api/v1/search_by_date?tags=story,author_whoishiring&hitsPerPage=12";
export const hnComments = (id) => `https://hn.algolia.com/api/v1/search?tags=comment,story_${id}&hitsPerPage=1000`;

// Words that show a company works in an area. Anything you type that is not listed is matched as it is.
const AREAS = {
  "ai": /\b(ai|a\.i\.|llms?|artificial intelligence|machine learning|agents?|generative)\b/i,
  "developer tools": /\b(developer tools?|dev ?tools?|devops|for developers|apis?|sdks?|infrastructure)\b/i,
  "testing": /\b(testing|qa|quality assurance|evals?|evaluation|reliability|observability)\b/i,
  "small business": /\b(small businesses?|smbs?|merchants|freelancers)\b/i,
  "fintech": /\b(fintech|payments?|banking|invoic\w+|accounting|cash ?flow|lending)\b/i,
  "education": /\b(education|edtech|students|learning platform|teachers)\b/i,
  "design": /\b(design tools?|designers|illustration|creative|video|images?)\b/i,
};

const mentions = (text, area) => (AREAS[area] ? AREAS[area].test(text) : covers(text, area));

const decode = (s) =>
  String(s ?? "").replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");

const strip = (html) => decode(String(html ?? "").replace(/<(p|br)[^>]*>/gi, "\n").replace(/<[^>]+>/g, "")).replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();

const https = (u) => (/^https?:\/\/\S+$/i.test(String(u || "")) ? String(u).replace(/^http:/i, "https:") : "");
const list = (v) => (Array.isArray(v) ? v : String(v || "").split(";")).map((s) => String(s).trim()).filter(Boolean);

/* ---------- Y Combinator ---------- */

export function parseYC(data) {
  const rows = Array.isArray(data) ? data : data?.companies || [];
  return rows.map((c) => ({
    name: plain(c.name || ""),
    oneLiner: plain(c.one_liner || c.oneLiner || ""),
    about: plain(strip(c.long_description || c.longDescription || "")).slice(0, 900),
    website: https(c.website),
    page: https(c.url || c.ycProfileUrl),
    size: Number(c.team_size ?? c.teamSize) || 0,
    where: plain(c.all_locations || c.location || ""),
    regions: list(c.regions),
    tags: [...list(c.tags), ...list(c.industries)],
    batch: String(c.batch || ""),
    status: String(c.status || ""),
    hiring: c.isHiring ?? c.is_hiring ?? true, // this file only lists companies marked as hiring
  })).filter((c) => c.name && (c.website || c.page));
}

// "Winter 2025", "W25" and "Summer 2024" all give a year.
export const batchYear = (batch) => {
  const m = String(batch).match(/(20\d\d)|[A-Z]{1,2}(\d\d)$/);
  return m ? Number(m[1] || `20${m[2]}`) : 0;
};

function place(c) {
  const text = `${c.where}; ${c.regions.join("; ")}`;
  if (/nigeria|africa|lagos|kenya|ghana|egypt/i.test(text)) return "africa";
  if (/remote/i.test(text)) return "remote";
  return "unknown";
}

export function rankYC(companies, { areas = [], skills = [], maxSize = 50, remoteOnly = true, limit = 40, year = new Date().getFullYear() } = {}) {
  const report = { read: companies.length, closed: 0, tooBig: 0, location: 0, otherArea: 0, shown: 0 };
  const out = [];
  for (const c of companies) {
    if (!c.hiring || /inactive|acquired|public/i.test(c.status)) { report.closed++; continue; }
    if (maxSize && c.size > maxSize) { report.tooBig++; continue; }
    const where = place(c);
    if (remoteOnly && where === "unknown") { report.location++; continue; }
    const text = [c.oneLiner, c.about, c.tags.join(", ")].join(". ");
    const fits = areas.filter((a) => mentions(text, a));
    if (areas.length && !fits.length) { report.otherArea++; continue; }
    const matched = skills.filter((s) => covers(text, s)).slice(0, 6);
    const recent = batchYear(c.batch) >= year - 2;
    // Small and young companies are the likeliest to read an email from a stranger.
    const score = fits.length * 10 + matched.length * 6 + (where === "africa" ? 25 : where === "remote" ? 8 : 0)
      + (recent ? 8 : 0) + (c.size && c.size <= 10 ? 10 : c.size && c.size <= 25 ? 5 : 0);
    out.push({ ...c, where: c.where, access: where, fits, matched, recent, score });
  }
  out.sort((a, b) => b.score - a.score || batchYear(b.batch) - batchYear(a.batch) || a.name.localeCompare(b.name));
  const top = out.slice(0, limit);
  report.shown = top.length;
  return { companies: top, matched: out.length, report };
}

/* ---------- Hacker News "Who is hiring?" ---------- */

export const hiringThreads = (data) =>
  (data?.hits || []).filter((h) => /who is hiring/i.test(h.title || "")).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, 2);

const ELSEWHERE = /\bremote\b[^|\n]{0,20}?[([ :,-]\s*(us|usa|u\.s\.a?|united states|north america|eu|europe|uk|canada|americas|latam|india)\b|\b(us|usa|uk|eu|europe|canada|north america)[- ](only|based|remote)\b/i;

export function parseHN(data, storyId) {
  return (data?.hits || [])
    .filter((h) => String(h.parent_id) === String(storyId) && h.comment_text) // top-level comments are the job posts
    .map((h) => {
      const text = strip(h.comment_text);
      const header = text.split("\n")[0].slice(0, 220);
      const parts = header.split("|").map((s) => s.trim()).filter(Boolean);
      return {
        company: plain((parts[0] || header).replace(/\s*\(?https?:\/\/\S+?\)?(?=\s|$)/g, "")).slice(0, 60),
        header: plain(header),
        posted: parts.length > 1,
        text: plain(text).slice(0, 2500),
        website: https((text.match(/https?:\/\/[^\s)\]|<>"']+/) || [""])[0].replace(/[.,;]+$/, "")),
        url: `https://news.ycombinator.com/item?id=${h.objectID}`,
        date: String(h.created_at || "").slice(0, 10),
      };
    })
    .filter((j) => j.posted && j.company);
}

export function hnAccess(job) {
  const all = `${job.header}\n${job.text}`;
  if (!/\bremote\b/i.test(all)) return "excluded";
  if (ELSEWHERE.test(job.header) || eligibility({ location: "", description: job.text }) === "excluded") return "excluded";
  if (/worldwide|anywhere|global(?!ly recognised)|africa|nigeria/i.test(job.header) || eligibility({ location: "", description: job.text }) === "open") return "open";
  return "unclear";
}

export function rankHN(jobs, { skills = [], titles = [], limit = 40 } = {}) {
  const report = { read: jobs.length, location: 0, otherWork: 0, shown: 0 };
  const seen = new Set();
  const out = [];
  for (const job of jobs) {
    if (seen.has(job.url)) continue;
    seen.add(job.url);
    const access = hnAccess(job);
    if (access === "excluded") { report.location++; continue; }
    const matched = skills.filter((s) => covers(job.text, s)).slice(0, 8);
    const titled = titles.some((t) => covers(job.text, t));
    if (!matched.length && !titled) { report.otherWork++; continue; }
    const senior = /\b(senior|sr\.?|staff|principal|lead|head of|director)\b/i.test(job.header) && !/\b(junior|intern|entry|mid)\b/i.test(job.header);
    out.push({ ...job, access, matched, senior, score: matched.length * 9 + (titled ? 12 : 0) + (access === "open" ? 20 : 0) - (senior ? 25 : 0) });
  }
  out.sort((a, b) => b.score - a.score || b.date.localeCompare(a.date));
  const top = out.slice(0, limit);
  report.shown = top.length;
  return { jobs: top, matched: out.length, report };
}
