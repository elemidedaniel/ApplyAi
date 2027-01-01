// The rules a cold email must pass. Checked in code, so the model cannot wave itself through.
import { norm, hasTerm, numbers, BUZZWORDS } from "./ground.js";

export const RULES = [
  "About them first: the opening line is about their product or company, not about you.",
  "One problem only, tied to something they published or something you saw yourself.",
  "Say what you would do and how, in concrete steps.",
  "One piece of proof from your own work.",
  "One easy ask, as a single question.",
  "50 to 130 words, short sentences, plain language.",
  "A short, specific subject line.",
  "Never claim you used their product unless you wrote what you saw.",
  "No flattery, no filler, no invented facts.",
];

const FILLER = [...BUZZWORDS, "i hope this email finds you well", "i hope this finds you well", "i hope you are doing well", "i hope you're doing well",
  "my name is", "reaching out", "touch base", "pick your brain", "love what you", "huge fan", "big fan", "impressed", "amazing", "incredible",
  "exciting opportunity", "i am confident", "perfect fit", "dear sir", "to whom it may concern", "synergies", "circle back"];

const USED = /\b(i|i've|i have)\s+(just\s+)?(tried|used|tested|signed up|played|explored|ran|noticed|found|spotted|saw)\b|\bwhen i\b/i;

// Sentences about your past are never left to the model.
const PAST_CLAIM = /\b(i|i've|i have|we)\s+(have\s+)?(recently\s+)?(built|worked|created|developed|led|shipped|designed|made|delivered|run|managed|helped|fixed|evaluated|reviewed|tested)\b|\b(in|on) (a|my) (recent|previous|past|last)\b|\bmy experience\b/i;

/** Drops any claim the model wrote about you, then puts your own sentence before the question. */
export function withProof(body, proofLine = "") {
  const sentences = String(body).split(/(?<=[.!?])\s+/).filter((s) => s.trim() && !PAST_CLAIM.test(s));
  const ask = sentences.length && sentences.at(-1).endsWith("?") ? sentences.pop() : "";
  return [...sentences, String(proofLine).trim(), ask].filter(Boolean).join(" ");
}

/** A first draft of your proof sentence from one of your own points. You can edit it. */
export function proofSentence(point, project = "") {
  let text = String(point || "").trim().replace(/[.\s]+$/, "");
  if (!text) return "";
  const first = text.split(/\s+/)[0];
  const rest = (s) => s[0].toLowerCase() + s.slice(1);
  const name = String(project).split(/[:(|–—]/)[0].trim();
  if (/(ed|^Built|^Wrote|^Led|^Made|^Ran)$/i.test(first)) text = name ? `On ${name}, I ${rest(text)}` : `I ${rest(text)}`;
  else if (name && /s$/i.test(first)) text = `I built ${name}, which ${rest(text)}`;
  else text = name ? `My work on ${name}: ${rest(text)}` : `My work includes this: ${rest(text)}`;
  return `${text}.`;
}

// Words a busy founder should not have to read, unless they used them first.
const JARGON = /\b(fastapi|django|react|python|node\.js|postgres\w*|chromadb|csv|api|endpoint|hash\w*|checksum|rag|embedding\w*|pipeline|validation layer|backend|frontend|vector\w*|schema|llm)\b/gi;

export const jargon = (message, theirWords = "") => [...new Set(String(message).match(JARGON) || [])].filter((w) => !norm(theirWords).includes(norm(w)));

/** The point of yours that has most in common with the problem, preferring projects. */
export function closestProof(work, problemText) {
  const stems = (s) => new Set(norm(s).split(/[^a-z0-9]+/).filter((w) => w.length > 3).map((w) => w.slice(0, 5)));
  const wanted = stems(problemText);
  const score = (line) => [...stems(line.text)].filter((w) => wanted.has(w)).length;
  return [...work].sort((a, b) => score(b) - score(a))[0];
}

export const wordCount = (s) => String(s).trim().split(/\s+/).filter(Boolean).length;

/** Returns every rule with pass or fail. `body` is the message without greeting and signature. */
export function checkEmail({ subject = "", body = "" }, { company = "", facts = [], observation = "", sources = "", greeting = "", proofLine = "" }) {
  const first = body.split(/(?<=[.!?])\s+/)[0] || "";
  const theirs = [company, ...facts].join(" ");
  const shares = norm(first).split(/[^a-z0-9]+/).filter((w) => w.length > 4).some((w) => norm(theirs).includes(w));
  const filler = FILLER.filter((f) => hasTerm(`${subject} ${body}`, f) && !hasTerm(observation, f));
  const known = new Set(numbers(`${sources} ${observation}`));
  const unknown = numbers(`${subject} ${body}`).filter((n) => !known.has(n));
  const words = wordCount(body);
  const technical = jargon(`${subject} ${proofLine ? body.replace(proofLine, " ") : body}`, theirs + " " + observation);
  const asks = (body.match(/\?/g) || []).length;
  const subjectWords = wordCount(subject);
  const rule = (name, pass, fix) => ({ name, pass: Boolean(pass), fix });
  return [
    rule("Opens with them", first && !/^(i|i'm|i am|my)\b/i.test(first) && (shares || !theirs.trim()), "Start with their product or something they published."),
    rule("Length", words >= 50 && words <= 130, `It is ${words} words. Aim for 50 to 130.`),
    rule("One ask", asks === 1, asks ? `There are ${asks} questions. Keep one.` : "End with one easy question."),
    rule("Subject", subjectWords >= 2 && subjectWords <= 8 && !/job|opportunity|application|quick question|!/i.test(subject) && subject !== subject.toUpperCase(), "Use 2 to 8 specific words, with no 'job' or 'opportunity'."),
    rule("No filler or flattery", !filler.length, `Cut: ${filler.join(", ")}.`),
    rule("Honest about testing", observation.trim() || !USED.test(body), "It says you used or noticed something, but you have not written what you saw."),
    rule("Plain words", !technical.length, `Say it without: ${technical.join(", ")}. You do not know how their product is built.`),
    rule("No made-up numbers", !unknown.length, `Not in your notes or their site: ${unknown.join(", ")}.`),
    rule("Addressed to a person", greeting && !/there|team/i.test(greeting), "Find the founder's name. 'Hi there' is often ignored."),
  ];
}
