// What a recruiter would stop at. Checks only, nothing is rewritten.
import { covers, numbers } from "./ground.js";

const words = (s) => String(s).trim().split(/\s+/).length;

/** Things that can rule you out however good the CV is. */
export function blockers(jd, role = "") {
  const out = [];
  const add = (_, text) => out.push(text);
  const place = jd.match(/^\s*location\s*:\s*(.+)$/im)?.[1]?.trim();

  if (!/\b(remote|worldwide|anywhere|nigeria|africa|lagos)\b/i.test(jd)) {
    add("stop", `${place ? `The post lists ${place} and` : "The post"} never says remote or Nigeria. Confirm they hire from Nigeria before you spend time on it.`);
  }
  const years = jd.match(/\b(\d{1,2})\s*(?:\+|or more)?\s*(?:-\s*\d+\s*)?years?\b[^.\n]{0,40}experience/i)?.[1];
  if (years) add("stop", `The post asks for ${years}+ years of experience. Check your dates against that honestly.`);
  if (/\b(senior|staff|principal|lead|head of)\b/i.test(role || "")) add("stop", "This is a senior title and is likely a stretch.");
  return out;
}

export function review({ cv, profile, analysis, jd, pages = 1 }) {
  const out = [];
  const add = (level, text) => out.push({ level, text });
  blockers(jd, analysis.role).forEach((text) => add("stop", text));

  const missing = analysis.requirements.filter((r) => r.level === "none" && r.must).map((r) => r.term);
  if (missing.length) add("fix", `Required, and nothing in your profile shows it: ${missing.join(", ")}.`);

  if (!cv.summary) add("fix", "There is no summary.");
  // A number in the summary should be backed by something on the page.
  const onPage = [...cv.experience, ...cv.projects].flatMap((e) => e.bullets).join(" ");
  const unbacked = numbers(cv.summary).filter((n) => !numbers(onPage).includes(n));
  if (unbacked.length) add("fix", `Your summary mentions ${unbacked.join(", ")}, but the role that shows it is not on this CV. Tick it under "Edit by hand", or take the number out.`);
  const lower = cv.projects.map((p) => p.name).filter((n) => /^[a-z]/.test(n || ""));
  if (lower.length) add("fix", `Capitalise these project names in My profile: ${lower.join(", ")}.`);
  if (!cv.education.some((e) => /\b(b\.?\s?sc|bachelor|b\.?\s?eng|b\.?\s?a\b|hnd|m\.?\s?sc|master|diploma)/i.test(e.degree || ""))) add("fix", "Education has no degree type, such as B.Sc.");
  if (cv.education.some((e) => /illorin/i.test(e.school || ""))) add("fix", 'Spelling: the university is "Ilorin", with one L.');
  if (/^\s*0\d{9,}/.test(profile.basics.phone || "")) add("fix", "Write your phone number with the country code (+234).");
  if (pages > 1) add("tip", `The PDF is ${pages} pages. One is better at your stage: untick a role, project or bullet.`);

  const shown = [...profile.experience, ...profile.projects].map((e) => [e.title, e.stack, ...(e.bullets || [])].join(". ")).join(". ");
  const unproven = cv.skills.filter((s) => !s.includes(" ") && !/^git(hub)?$/i.test(s) && !covers(shown, s) && !shown.toLowerCase().includes(s.toLowerCase().slice(0, 5)));
  if (unproven.length) add("tip", `No role or project shows these skills, so expect questions: ${unproven.join(", ")}.`);
  const long = [...cv.experience, ...cv.projects].flatMap((e) => e.bullets).filter((b) => words(b) > 32).length;
  if (long) add("tip", `${long} bullet(s) run past 32 words. Shorten them or ask the writer to.`);
  return out;
}
