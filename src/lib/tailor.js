// The one place that analyses a job. Results are saved by the fingerprint of the job post
// and your profile, so the same pair always shows the same score without asking again.
import { analyzeJob, writeCV } from "./gemini.js";
import { clean } from "./profile.js";
import { evidenceLines, settle, score, hash } from "../../shared/fit.js";
import { profileText } from "../../shared/ground.js";
import { activeBullets, applyWriting } from "../../shared/select.js";

export const analysisKey = (profile, jd) => hash(`v2|${jd.trim()}|${JSON.stringify(evidenceLines(clean(profile)))}`);

export async function analyse(profile, jd, saved = {}, onWait) {
  const p = clean(profile);
  const key = analysisKey(p, jd);
  if (saved[key]) return saved[key];
  const lines = evidenceLines(p);
  const found = await analyzeJob({ jobDescription: jd.trim(), lines: lines.map(({ id, text }) => ({ id, text })) }, onWait);
  const requirements = settle(found.requirements, lines, p.softSkills);
  return { ...found, key, lines, requirements, score: score(requirements) };
}

/** Keeps the newest 25, so the browser's storage does not fill up. */
export const remember = (saved, analysis) =>
  Object.fromEntries([...Object.entries(saved).filter(([k]) => k !== analysis.key), [analysis.key, analysis]].slice(-25));

export async function write(profile, analysis, draft, jd, instruction = "", onWait) {
  const p = clean(profile);
  const written = await writeCV({
    role: analysis.role,
    family: analysis.family,
    wanted: analysis.requirements.filter((r) => r.level !== "none").map((r) => r.term),
    jobDescription: jd,
    voice: instruction ? draft.summary : p.basics.summary,
    facts: profileText({ ...p, basics: { summary: p.basics.summary }, certifications: p.certifications }) +
      (p.softSkills?.length ? `. Strengths: ${p.softSkills.join(", ")}` : ""),
    bullets: activeBullets(draft),
    headline: draft.headline,
    instruction,
  }, onWait);
  return { draft: applyWriting(draft, written), rejected: written.rejected, unchecked: written.unchecked };
}
