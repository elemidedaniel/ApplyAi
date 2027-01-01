// One fit score, worked out in code from evidence in your profile. The AI only points at
// lines; it never chooses the number. The result is saved per job, so it does not move.
import { covers, norm } from "./ground.js";

/** Your profile as numbered lines the AI can point to. */
export function evidenceLines(profile) {
  const lines = [];
  // type: "work" is something you did, "study" is a qualification, "listed" is only a claim.
  const add = (text, entry = null, index = -1, type = entry ? "work" : "listed") => {
    if (String(text || "").trim()) lines.push({ id: `E${lines.length + 1}`, text: String(text).trim(), entry, index, type });
  };
  for (const e of [...profile.experience, ...profile.projects]) {
    add([e.title || e.name, e.company, e.stack].filter(Boolean).join(", "), e.id);
    (e.bullets || []).forEach((b, i) => add(b, e.id, i));
  }
  add(profile.skills.length && `Skills: ${profile.skills.join(", ")}`);
  add(profile.softSkills?.length && `Strengths: ${profile.softSkills.join(", ")}`);
  for (const e of profile.education) add([e.degree, e.school].filter(Boolean).join(", "), null, -1, "study");
  for (const c of profile.certifications) add(`Certification: ${c}`, null, -1, "study");
  return lines;
}

const SOFT_WORDS = ["communication", "written", "english", "detail", "guideline", "independen", "remote", "collaborat", "team", "problem", "time", "organi", "learn", "feedback", "adaptab"];

const stems = (s) => new Set(norm(s).split(/[^a-z0-9+#]+/).filter((w) => w.length > 3).map((w) => w.slice(0, 5)));

/** Checks the AI's answer against your lines. "strong" needs proof in work or study:
 *  the exact term, or words the AI quoted that really are in the line. A bare skills
 *  list or strengths line only counts as partly shown. */
export function settle(requirements, lines, softSkills = []) {
  const at = new Map(lines.map((l) => [l.id, l]));
  const soft = softSkills.join(". ").toLowerCase();
  return requirements.map((r) => {
    const done = (level, ids) => ({ term: r.term, must: r.must, kind: r.kind, level, lines: level === "none" ? [] : [...new Set(ids)].slice(0, 6) });
    const literal = lines.filter((l) => covers(l.text, r.term));
    const proven = literal.filter((l) => l.type !== "listed");
    if (proven.length) return done("strong", literal.map((l) => l.id));

    const cited = (r.lines || []).map((id) => at.get(id)).filter((l) => l && l.type !== "listed");
    if (cited.length && ["strong", "partial"].includes(r.level)) {
      const quote = norm(r.quote || "");
      const quoted = quote.length > 7 && cited.some((l) => norm(l.text).includes(quote));
      const related = [...stems(r.term)].some((w) => cited.some((l) => stems(l.text).has(w)));
      if (quoted) return done(r.level, cited.map((l) => l.id));
      if (related) return done("partial", cited.map((l) => l.id));
    }
    if (literal.length) return done("partial", literal.map((l) => l.id));
    if (r.kind === "soft") {
      const asked = SOFT_WORDS.filter((w) => r.term.toLowerCase().includes(w));
      if (asked.some((w) => soft.includes(w))) return done("partial", lines.filter((l) => l.text.startsWith("Strengths:")).map((l) => l.id));
    }
    return done("none", []);
  });
}

export const weight = (r) => (r.kind === "soft" ? 1 : r.must ? 3 : 1.5);
const value = { strong: 1, partial: 0.5, none: 0 };

export function score(requirements) {
  const total = requirements.reduce((n, r) => n + weight(r), 0);
  return total ? Math.round((requirements.reduce((n, r) => n + weight(r) * value[r.level], 0) / total) * 100) : 0;
}

/** Plain advice from the score, the required items and anything that rules you out. */
export function verdict(analysis, blockers = []) {
  const must = analysis.requirements.filter((r) => r.must && r.kind !== "soft");
  const shown = must.filter((r) => r.level === "strong").length;
  const missing = must.filter((r) => r.level === "none").length;
  const counted = must.length ? `${shown} of ${must.length} required items are shown in your work or study.` : "The post marks nothing as required.";
  if (blockers.length) return { label: "Check first", tone: "tag-bad", counted };
  if (must.length && missing * 2 > must.length) return { label: "Weak fit", tone: "tag-bad", counted };
  if (analysis.score >= 70 && !missing) return { label: "Worth applying", tone: "tag-good", counted };
  return { label: "Apply with care", tone: "tag-warn", counted };
}

/** Short, stable fingerprint of the inputs, used as the cache key. */
export function hash(text) {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36) + text.length.toString(36);
}
