// Builds the first draft of a CV for one job. Plain code: the same input gives the same
// draft. The AI may then reword it, and you can change anything in it.
import { covers, norm, entryText } from "./ground.js";
import { cleanStack, tidyCase } from "./text.js";
import { weight } from "./fit.js";
import { groupSkills } from "./skills.js";

const FIELD_WORDS = {
  ai_engineering: /\b(rag|llm|pipeline|api|fastapi|python|built|developed|implemented|embeddings|model)\b/gi,
  ai_evaluation: /\b(evaluat\w*|test\w*|defects?|quality|review\w*|annotat\w*|rubric\w*|scor\w*|guidelines?|outputs?)\b/gi,
  qa: /\b(test\w*|defects?|quality|retest\w*|severity|bugs?|edge cases)\b/gi,
  software: /\b(built|developed|implemented|api|code|debugg\w*|database|backend|frontend)\b/gi,
  technical_writing: /\b(document\w*|wrote|written|guides?|instructions?)\b/gi,
  support: /\b(clear|reported|feedback|issues?|document\w*|clarif\w*)\b/gi,
  design: /\b(illustrat\w*|draw\w*|photoshop|visual|images?|proportions)\b/gi,
  general: /\b(built|developed|reviewed|tested|wrote|delivered)\b/gi,
};

export const HEADLINES = {
  ai_engineering: "AI Engineer", ai_evaluation: "AI Evaluation Specialist", qa: "QA Engineer",
  software: "Software Engineer", technical_writing: "Software Engineer and Technical Documentation",
  support: "Computer Science Graduate", design: "Technical Illustrator", general: "Computer Science Graduate",
};

// "QA Engineer" has to match a post asking for a "Quality Analyst".
const spelled = (s) => String(s).replace(/\bQA\b/gi, "quality assurance");

const words = (s) => new Set(norm(spelled(s)).split(/[^a-z0-9+#]+/).filter((w) => w.length > 1).map((w) => w.slice(0, 6)));

const sorted = (list, score) => list.map((item, i) => [score(item, i), i, item]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);

export const stackFor = (stack, requirements = []) =>
  sorted(cleanStack(stack), (s) => (requirements.some((r) => covers(s, r.term)) ? 1 : 0)).slice(0, 7).map((x) => x[2]).join(", ");

export function draftCV(profile, analysis) {
  const { requirements, lines, family, role } = analysis;
  const at = new Map(lines.map((l) => [l.id, l]));
  const value = {}; // "entryId" and "entryId:bulletIndex" -> how much this job cares
  for (const r of requirements) {
    for (const line of (r.lines || []).map((id) => at.get(id)).filter((l) => l?.entry)) {
      const share = weight(r) * (r.level === "strong" ? 1 : 0.5);
      value[line.entry] = (value[line.entry] || 0) + share;
      value[`${line.entry}:${line.index}`] = (value[`${line.entry}:${line.index}`] || 0) + share;
    }
  }
  const field = (text) => Math.min(new Set(String(text).match(FIELD_WORDS[family] || FIELD_WORDS.general)?.map((w) => w.toLowerCase())).size, 6);
  const roleWords = words(role);
  const entryScore = (e) => (value[e.id] || 0) + field(entryText(e)) + 3 * [...words(e.title || e.name)].filter((w) => roleWords.has(w)).length;

  const rankedRoles = sorted(profile.experience, entryScore).map((x) => x[2]);
  const max = Math.max(1, profile.maxExperience || 4);
  // Your latest role always stays, then the most relevant ones.
  // After that, each pick should prove something the chosen roles do not prove yet.
  const proves = (e) => requirements.filter((r) => r.kind !== "soft" && (r.lines || []).some((id) => at.get(id)?.entry === e.id));
  const chosen = profile.experience.slice(0, 1);
  const covered = new Set(chosen.flatMap(proves));
  while (chosen.length < Math.min(max, profile.experience.length)) {
    const gain = (e) => proves(e).filter((r) => !covered.has(r)).reduce((sum, r) => sum + weight(r) * 10, 0) + entryScore(e);
    const next = sorted(rankedRoles.filter((e) => !chosen.includes(e)), gain)[0][2];
    proves(next).forEach((r) => covered.add(r));
    chosen.push(next);
  }
  const roleIds = new Set(chosen.map((e) => e.id));
  const rankedProjects = sorted(profile.projects, entryScore).map((x) => x[2]);
  const projectIds = new Set(rankedProjects.slice(0, 2).map((e) => e.id));

  const entry = (e, on, limit) => {
    const best = new Set(sorted(e.bullets || [], (b, i) => (value[`${e.id}:${i}`] || 0) + field(b) * 0.5).slice(0, limit).map((x) => x[1]));
    return {
      id: e.id, on,
      bullets: (e.bullets || []).map((text, i) => ({ text, original: text, on: best.has(i) })),
    };
  };

  return {
    headline: HEADLINES[family] || tidyCase(profile.basics.headline),
    summary: tidyCase(profile.basics.summary),
    experience: profile.experience.map((e) => entry(e, roleIds.has(e.id), e.id === rankedRoles[0]?.id ? 4 : 3)),
    projects: rankedProjects.map((e) => entry(e, projectIds.has(e.id), 2)),
    skillGroups: groupSkills(profile.skills, profile.softSkills, family, requirements),
  };
}

/** Switches off the least important point still showing, or returns null if nothing should go.
 *  Projects shrink first, then older roles, then the last project. Nothing is deleted. */
export function trimOnce(draft) {
  const shown = (e) => e.bullets.filter((b) => b.on).length;
  const without = (kind, i, fn) => ({ ...draft, [kind]: draft[kind].map((e, j) => (j === i ? fn(e) : e)) });
  const dropLast = (e) => {
    const last = e.bullets.map((b) => b.on).lastIndexOf(true);
    return { ...e, bullets: e.bullets.map((b, i) => (i === last ? { ...b, on: false } : b)) };
  };
  for (const [kind, keep] of [["projects", 1], ["experience", 2]]) {
    const i = draft[kind].map((e) => e.on && shown(e) > keep).lastIndexOf(true);
    if (i >= 0) return without(kind, i, dropLast);
  }
  if (draft.projects.filter((e) => e.on).length > 1) {
    return without("projects", draft.projects.map((e) => e.on).lastIndexOf(true), (e) => ({ ...e, on: false }));
  }
  return null;
}

/** The bullets that are switched on, keyed so a rewrite can be put back where it came from. */
export const activeBullets = (draft) =>
  [...draft.experience, ...draft.projects].filter((e) => e.on)
    .flatMap((e) => e.bullets.map((b, i) => ({ key: `${e.id}:${i}`, text: b.text, original: b.original, on: b.on })))
    .filter((b) => b.on && b.text.trim());

export function applyWriting(draft, written) {
  const change = (e) => ({
    ...e,
    on: written.remove?.includes(e.id) ? false : e.on,
    bullets: e.bullets.map((b, i) => {
      const key = `${e.id}:${i}`;
      return { ...b, on: written.remove?.includes(key) ? false : b.on, text: written.bullets?.[key] || b.text };
    }),
  });
  return {
    ...draft,
    headline: written.headline || draft.headline,
    summary: written.summary || draft.summary,
    experience: draft.experience.map(change),
    projects: draft.projects.map(change),
  };
}
