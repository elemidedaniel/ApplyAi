// Anti-hallucination checks. Plain code, shared by the server and the browser.
// The model proposes wording; these functions decide whether it may be used.
import { plain } from "./text.js";

export const norm = (s) =>
  plain(s).toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Whole-term match, so "Java" does not match "JavaScript". */
export function hasTerm(text, term) {
  const t = norm(term);
  if (!t) return false;
  return new RegExp(`(^|[^a-z0-9+#])${escapeRe(t)}(s|es)?($|[^a-z0-9+#])`).test(norm(text));
}

const SYNONYMS = [
  ["javascript", "js"], ["typescript", "ts"], ["postgresql", "postgres"],
  ["rest api", "rest apis", "restful api", "restful apis"], ["node.js", "nodejs", "node"],
  ["react", "react.js", "reactjs"], ["large language model", "llm", "llms"],
  ["retrieval-augmented generation", "retrieval augmented generation", "rag"],
  ["quality assurance", "qa"], ["artificial intelligence", "ai"],
  ["ci/cd", "continuous integration"], ["command-line interface", "cli", "command line interface", "command-line"],
  ["united kingdom", "uk"], ["sign-in", "login", "log-in"], ["data annotation", "data labeling", "data labelling"],
];

export function variants(term) {
  const t = norm(term);
  const group = SYNONYMS.find((g) => g.includes(t));
  return group ? group : [t];
}

export const covers = (text, term) => variants(term).some((v) => hasTerm(text, v));

export const numbers = (s) =>
  (String(s ?? "").match(/\d+(?:[.,]\d+)*/g) || []).map((n) => n.replace(/,/g, ""));

// Technologies a model likes to slip in. Each must already be in the source.
const TECH = ("python java javascript typescript react angular vue node express django flask fastapi " +
  "spring ruby rails php laravel golang rust swift kotlin flutter aws azure gcp docker kubernetes " +
  "terraform jenkins kafka redis mongodb mysql postgresql sqlite graphql pytorch tensorflow opencv " +
  "langchain langgraph chromadb pinecone groq openai selenium playwright cypress jest pytest jira " +
  "figma photoshop illustrator tableau excel linux git sql nosql html css tailwind next.js redux " +
  "rag llm ocr nlp mlops devops microservices agile scrum").split(" ");

// Words that quietly raise seniority or impact.
const INFLATION = ["led", "lead", "leading", "managed", "headed", "architected", "spearheaded", "pioneered",
  "mentored", "owned", "expert", "senior", "award", "revenue", "million", "doubled", "tripled", "significantly"];

export const BUZZWORDS = ["passionate", "results-driven", "results driven", "dynamic", "synergy", "leverage",
  "leveraged", "leveraging", "utilize", "utilized", "cutting-edge", "seamless", "seamlessly", "robust",
  "spearheaded", "go-getter", "team player", "detail-oriented", "proven track record", "fast-paced",
  "delve", "game-changer", "innovative", "highly motivated", "i am writing to apply", "thrilled", "esteemed"];

const STOP = new Set(("the a an and or of to in on for with by from at as is are was were be been that this " +
  "these those it its their his her my our your into over under than then using use used via per also " +
  "both while where which who whom how what when more most other such each any all not no").split(" "));

const stems = (s) => norm(s).split(/[^a-z0-9+#]+/).filter((w) => w.length > 2 && !STOP.has(w)).map((w) => w.slice(0, 5));

/** Returns the reasons `text` is not supported by `source`. Empty means it passed. */
export function problems(text, source, { minOverlap = 0.6 } = {}) {
  const out = [];
  const have = new Set(numbers(source));
  for (const n of numbers(text)) if (!have.has(n)) out.push(`number "${n}" is not in your profile`);
  for (const t of TECH) if (hasTerm(text, t) && !covers(source, t)) out.push(`"${t}" is not in this entry`);
  // Capitalised names and acronyms inside the sentence (AWS, Salesforce, gRPC).
  const names = String(text).match(/(?<![.!?]\s)(?<!^)\b(?:[A-Z]{2,}|[A-Z][a-z]+[A-Z]\w*)\b/g) || [];
  for (const n of names) if (!covers(source, n.replace(/s$/, "")) && !covers(source, n)) out.push(`"${n}" is not in this entry`);
  for (const w of INFLATION) if (hasTerm(text, w) && !hasTerm(source, w)) out.push(`"${w}" overstates your role`);
  for (const w of BUZZWORDS) if (hasTerm(text, w) && !hasTerm(source, w)) out.push(`buzzword "${w}"`);
  const words = stems(text);
  const pool = new Set(stems(source));
  if (words.length && words.filter((w) => pool.has(w)).length / words.length < minOverlap) {
    out.push("drifts too far from what you wrote");
  }
  return [...new Set(out)];
}

export const entryText = (e) =>
  [e.title, e.name, e.company, e.location, e.stack, ...(e.bullets || [])].filter(Boolean).join(". ");

export const profileText = (p) =>
  [
    p?.basics?.headline, p?.basics?.summary,
    ...(p?.experience || []).map(entryText), ...(p?.projects || []).map(entryText),
    (p?.skills || []).join(", "),
    ...(p?.education || []).map((e) => `${e.degree}, ${e.school}`),
    ...(p?.certifications || []),
  ].filter(Boolean).join(". ");
