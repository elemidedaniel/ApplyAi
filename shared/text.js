// AI models and copied text often carry look-alike characters (non-breaking hyphens,
// narrow spaces) that PDF fonts drop, turning "hands-on" into "handson".
export const plain = (s) =>
  String(s ?? "")
    .replace(/[\u00AD\u200B-\u200D\uFEFF]/g, "")
    .replace(/[\u2010-\u2015\u2212]/g, "-")
    .replace(/[\u00A0\u2000-\u200A\u202F]/g, " ");

/** Common slips in hand-typed headlines and summaries. */
export const tidyCase = (s) => plain(s).replace(/\bAi\b/g, "AI").replace(/\bQa\b/g, "QA");

// Languages GitHub reports that say nothing to a recruiter.
const NOISE = new Set(["css", "html", "shell", "dockerfile", "batchfile", "makefile", "mako", "cli", "procfile", "powershell"]);

export const cleanStack = (stack) =>
  String(stack ?? "").split(",").map((s) => s.trim()).filter((s) => s && !NOISE.has(s.toLowerCase()));

export const shortLink = (url) => String(url ?? "").trim().replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
