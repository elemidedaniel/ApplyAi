import { plain } from "../../shared/text.js";

export const EMPTY_PROFILE = {
  basics: { name: "", headline: "", email: "", phone: "", location: "", links: "", summary: "" },
  targets: "AI Engineer, AI Evaluator, AI Trainer, QA Engineer, Backend Developer",
  githubUser: "",
  maxExperience: 4,
  rules: "",
  experience: [],
  projects: [],
  skills: [],
  softSkills: ["Written communication", "Written English", "Attention to detail", "Following detailed guidelines", "Independent remote work"],
  education: [],
  certifications: [],
};

export const newId = () => Math.random().toString(36).slice(2, 10);

export const hasContent = (p) => Boolean(p?.experience?.length || p?.projects?.length);

const lines = (list) => (list || []).map((b) => plain(b).trim()).filter(Boolean);
const tidy = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, typeof v === "string" ? plain(v).trim() : v]));

/** Drops half-typed blank lines before the profile is used. */
export const clean = (p) => ({
  ...EMPTY_PROFILE,
  ...p,
  basics: tidy(p.basics),
  experience: (p.experience || []).map((e) => ({ ...tidy(e), bullets: lines(e.bullets) })),
  projects: (p.projects || []).map((e) => ({ ...tidy(e), bullets: lines(e.bullets) })),
  education: (p.education || []).map(tidy),
});

/** Plain-text CV for the tools that take one. No phone or email is included. */
export function asText(profile) {
  const p = clean(profile);
  const out = [p.basics.name, p.basics.headline, p.basics.location, p.basics.summary, "", "EXPERIENCE"];
  for (const e of p.experience) out.push(`${e.title}, ${e.company} (${e.start} - ${e.end})`, ...e.bullets.map((b) => `- ${b}`));
  out.push("", "PROJECTS");
  for (const e of p.projects) out.push(`${e.name} (${e.stack})`, ...e.bullets.map((b) => `- ${b}`));
  out.push("", "SKILLS", p.skills.join(", "), "", "STRENGTHS", p.softSkills.join(", "), "", "EDUCATION", ...p.education.map((e) => `${e.degree}, ${e.school} ${e.dates}`), ...p.certifications);
  return out.join("\n");
}

/** Adds imported entries without overwriting or duplicating yours. */
export function merge(profile, data) {
  const key = (...v) => v.join("|").toLowerCase().trim();
  const add = (mine, theirs, keyOf) => {
    const seen = new Set(mine.map(keyOf));
    return [...mine, ...(theirs || []).filter((x) => !seen.has(keyOf(x))).map((x) => ({ ...x, id: newId() }))];
  };
  const skills = [...profile.skills];
  for (const s of data.skills || []) if (!skills.some((k) => key(k) === key(s))) skills.push(s);
  return {
    ...profile,
    experience: add(profile.experience, data.experience, (e) => key(e.title, e.company, e.start)),
    projects: add(profile.projects, data.projects, (e) => key(e.name)),
    education: add(profile.education, data.education, (e) => key(e.degree, e.school)),
    certifications: [...new Set([...profile.certifications, ...(data.certifications || [])])],
    skills,
  };
}
