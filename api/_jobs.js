// Turns public job feeds into one shape. No AI, so nothing can be made up.
import { covers } from "../shared/ground.js";
import { plain } from "../shared/text.js";

const strip = (html) =>
  String(html ?? "").replace(/<(br|\/p|\/li|\/h\d)[^>]*>/gi, "\n").replace(/<li[^>]*>/gi, "- ").replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"')
    .replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();

const list = (v) => (Array.isArray(v) ? v : v ? [v] : []).map((x) => (typeof x === "string" ? x : x?.name || x?.alpha2 || "")).filter(Boolean);
const day = (v) => {
  if (!v) return "";
  const d = new Date(typeof v === "number" && v < 1e12 ? v * 1000 : v);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
};
const make = (j) => ({ ...j, title: plain(j.title || ""), description: plain(strip(j.description)).slice(0, 7000) });

const xml = (block, tag) =>
  (block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`))?.[1] || "").replace(/^<!\[CDATA\[|\]\]>$/g, "").trim();
const unescape = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

// Each source says which addresses to read for the titles you want.
export const SOURCES = {
  Remotive: {
    urls: () => ["https://remotive.com/api/remote-jobs"],
    parse: (d) => (d.jobs || []).map((j) => make({ title: j.title, company: j.company_name, url: j.url, location: j.candidate_required_location || "", date: day(j.publication_date), salary: j.salary || "", description: j.description, source: "Remotive" })),
  },
  Jobicy: {
    urls: (titles) => ["https://jobicy.com/api/jobs?count=200", ...searchTerms(titles).map((t) => `https://jobicy.com/api/jobs?count=100&tag=${encodeURIComponent(t)}`)],
    parse: (d) => (d.jobs || d.data || []).map((j) => make({ title: strip(j.jobTitle), company: strip(j.companyName), url: j.url, location: list(j.jobGeo).join(", "), date: day(j.pubDate), salary: "", description: j.jobDescription || j.jobExcerpt, source: "Jobicy" })),
  },
  Himalayas: {
    urls: (titles) => searchTerms(titles).flatMap((t) => [
      `https://himalayas.app/jobs/api/search?worldwide=true&sort=recent&q=${encodeURIComponent(t)}`,
      `https://himalayas.app/jobs/api/search?country=NG&sort=recent&q=${encodeURIComponent(t)}`,
    ]),
    parse: (d) => (d.jobs || []).map((j) => make({ title: j.title, company: j.companyName, url: j.applicationLink || j.guid, location: list(j.locationRestrictions).join(", ") || "Worldwide", date: day(j.pubDate), salary: "", description: j.description || j.excerpt, source: "Himalayas" })),
  },
  "Remote OK": {
    urls: () => ["https://remoteok.com/api"],
    parse: (d) => (Array.isArray(d) ? d : []).filter((j) => j.position).map((j) => make({ title: j.position, company: j.company, url: j.url, location: j.location || "", date: day(j.date || j.epoch), salary: "", description: j.description, source: "Remote OK" })),
  },
  "We Work Remotely": {
    text: true,
    urls: () => ["https://weworkremotely.com/remote-jobs.rss"],
    parse: (body) => (String(body).match(/<item>[\s\S]*?<\/item>/g) || []).map((item) => {
      const [company, ...title] = unescape(xml(item, "title")).split(": ");
      return make({ title: title.join(": "), company, url: xml(item, "link"), location: unescape(xml(item, "region")), date: day(xml(item, "pubDate")), salary: "", description: unescape(xml(item, "description")), source: "We Work Remotely" });
    }),
  },
};

// Other names employers use for the same work.
const SAME = [
  ["engineer", "developer"],
  ["ai evaluator", "ai trainer", "data annotator", "ai rater", "llm evaluator", "ai tutor", "data labeler", "ai quality"],
  ["qa engineer", "qa tester", "software tester", "quality assurance", "qa analyst", "test engineer"],
  ["backend", "back-end", "back end"], ["frontend", "front-end", "front end"], ["full stack", "full-stack", "fullstack"],
  ["technical support", "it support", "support engineer", "helpdesk"],
  ["technical writer", "documentation specialist"],
  ["illustrator", "graphic designer"],
];

/** A short list of searches that covers your titles and their other names. */
export function searchTerms(titles = []) {
  const wanted = titles.map((t) => t.toLowerCase().trim()).filter((t) => t.length >= 3);
  const extra = wanted.flatMap((t) => SAME.filter((g) => g.includes(t)).flatMap((g) => g.slice(0, 3)));
  return [...new Set([...wanted, ...extra])].slice(0, 5);
}

// One spelling for each title, so "Back-End Developer" and "backend engineer" meet.
const canon = (text) =>
  ` ${String(text).toLowerCase().replace(/[^a-z0-9+#]+/g, " ").trim()} `
    .replace(/ (back|front) end /g, " $1end ").replace(/ full stack /g, " fullstack ").replace(/ developer /g, " engineer ");

export function titleMatches(jobTitle, wanted) {
  const title = canon(jobTitle);
  const has = (phrase) => phrase.trim().split(" ").every((w) => title.includes(` ${w} `));
  return wanted.some((w) => {
    const own = canon(w);
    const variants = [own];
    for (const group of SAME) {
      const names = group.map(canon);
      for (const name of names) if (own.includes(name)) variants.push(...names.map((other) => own.replace(name, other)));
    }
    return variants.some(has);
  });
}

/** Can someone in Nigeria apply? "unclear" means read the post yourself. */
export function eligibility(job) {
  const where = String(job.location || "").toLowerCase();
  const text = `${where} ${String(job.description || "").toLowerCase()}`;
  if (/\b(us|u\.s\.|usa|uk|eu|canada)[- ](citizens?|residents?|based candidates)? ?only\b|must (be )?(located|reside|live|based) in (the )?(us\b|u\.s|united states|uk\b|united kingdom|canada|eu\b|europe)|authori[sz]ed to work in the (us|united states|uk)/.test(text)) return "excluded";
  if (/nigeria|africa|worldwide|anywhere|global/.test(where) || /open to (candidates|applicants) (from )?(anywhere|worldwide)|work from anywhere in the world/.test(text)) return "open";
  if (!where || /emea|remote$|^remote/.test(where)) return "unclear";
  return "excluded";
}

/** Ranks what matched, and records what happened to each source so nothing is hidden. */
export function rank(jobs, { titles = [], skills = [], includeExcluded = false }) {
  const wanted = titles.map((t) => t.toLowerCase().trim()).filter(Boolean);
  const seen = new Set();
  const report = {};
  const out = [];
  for (const job of jobs) {
    if (!job.title || !/^https:\/\//.test(job.url || "")) continue;
    const key = `${job.title}|${job.company}`.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const count = (report[job.source] ||= { read: 0, otherTitle: 0, location: 0, shown: 0 });
    count.read++;
    if (wanted.length && !titleMatches(job.title, wanted)) { count.otherTitle++; continue; }
    const access = eligibility(job);
    if (access === "excluded" && !includeExcluded) { count.location++; continue; }
    const matched = skills.filter((s) => covers(job.description, s)).slice(0, 8);
    const senior = /\b(senior|sr\.?|staff|principal|lead|head|director|manager)\b/i.test(job.title);
    const score = 30 + matched.length * 9 + (access === "open" ? 10 : 0) - (senior ? 30 : 0);
    out.push({ ...job, access, matched, senior, score: Math.max(0, Math.min(100, score)) });
  }
  out.sort((a, b) => b.score - a.score || b.date.localeCompare(a.date));
  // Take turns between boards, so one with many matches cannot crowd out the rest.
  const queues = [...new Set(out.map((j) => j.source))].map((name) => out.filter((j) => j.source === name));
  const top = [];
  for (let turn = 0; top.length < Math.min(80, out.length); turn++) {
    const next = queues.map((q) => q[turn]).filter(Boolean).sort((a, b) => b.score - a.score);
    top.push(...next.slice(0, 80 - top.length));
  }
  for (const job of top) report[job.source].shown++;
  return { jobs: top, report };
}
