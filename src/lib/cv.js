// One CV model, three templates, three outputs (screen, PDF, Word). All single column, so ATS can read them.
import { clean } from "./profile.js";
import { plain, shortLink } from "../../shared/text.js";
import { stackFor } from "../../shared/select.js";

export const TEMPLATES = {
  classic: { label: "Classic", font: "times", css: "Georgia, 'Times New Roman', serif", docx: "Times New Roman", accent: "#111111", center: true, size: 11, skillsFirst: false },
  modern: { label: "Modern", font: "helvetica", css: "Inter, Arial, sans-serif", docx: "Calibri", accent: "#5B21B6", center: false, size: 11, skillsFirst: false },
  compact: { label: "Compact", font: "helvetica", css: "Arial, sans-serif", docx: "Arial", accent: "#0F4C5C", center: false, size: 10, skillsFirst: true },
};

export const COLOURS = [["Navy", "#1F3A5F"], ["Blue", "#2442C8"], ["Teal", "#0F5C63"], ["Green", "#1F5C3A"], ["Maroon", "#7A1F2B"], ["Purple", "#5B21B6"], ["Black", "#111111"]];

export const theme = (template, colour) => ({ ...TEMPLATES[template], ...(/^#[0-9a-f]{6}$/i.test(colour || "") && { accent: colour }) });

/** Contrast against white paper; under 4.5 is hard to read once printed. */
export function contrast(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
}

/** Turns the editable draft into the CV that is shown and downloaded. */
export function buildCV(profile, draft, requirements = []) {
  const p = clean(profile);
  const pick = (mine, chosen) =>
    chosen.filter((c) => c.on).map((c) => {
      const e = mine.find((x) => x.id === c.id);
      return e && { ...e, bullets: c.bullets.filter((b) => b.on && b.text.trim()).map((b) => plain(b.text).trim()) };
    }).filter(Boolean);
  const skillGroups = draft.skillGroups.filter((g) => g.items.trim());
  return {
    name: p.basics.name,
    headline: plain(draft.headline),
    contact: [p.basics.location, p.basics.phone, p.basics.email, ...String(p.basics.links || "").split(/[\n,]+/).map(shortLink)].map((s) => (s || "").trim()).filter(Boolean),
    summary: plain(draft.summary),
    skillGroups,
    skills: skillGroups.filter((g) => g.label !== "Strengths").flatMap((g) => g.items.split(",").map((s) => s.trim()).filter(Boolean)),
    experience: pick(p.experience, draft.experience),
    projects: pick(p.projects, draft.projects).map((e) => ({ ...e, stack: stackFor(e.stack, requirements), link: shortLink(e.link) })),
    education: p.education,
    certifications: p.certifications,
  };
}

/** The CV as a flat list of blocks, so all three outputs always agree. */
export function blocks(cv, template) {
  const t = TEMPLATES[template];
  const out = [{ kind: "name", text: cv.name }, { kind: "headline", text: cv.headline }, { kind: "contact", text: cv.contact.join("  |  ") }];
  const section = (title, body) => body.length && out.push({ kind: "section", text: title }, ...body);
  const skills = () => section("Skills", cv.skillGroups.map((g) => ({ kind: "skill", label: g.label, text: g.items })));
  section("Summary", cv.summary ? [{ kind: "text", text: cv.summary }] : []);
  if (t.skillsFirst) skills();
  section("Experience", cv.experience.flatMap((e) => [
    { kind: "role", text: [e.title, e.company].filter(Boolean).join(", ") },
    { kind: "meta", text: [[e.start, e.end].filter(Boolean).join(" - "), e.location].filter(Boolean).join("  |  ") },
    ...e.bullets.map((text) => ({ kind: "bullet", text })),
  ]));
  section("Projects", cv.projects.flatMap((e) => [
    { kind: "role", text: e.name },
    { kind: "meta", text: [e.stack, e.link].filter(Boolean).join("  |  ") },
    ...e.bullets.map((text) => ({ kind: "bullet", text })),
  ]));
  if (!t.skillsFirst) skills();
  section("Education", cv.education.map((e) => ({ kind: "text", text: [e.degree, e.school, e.dates].filter(Boolean).join(", ") })));
  section("Certifications", cv.certifications.map((text) => ({ kind: "bullet", text })));
  return out.filter((b) => b.text);
}

const fileName = (cv, ext) => `${(cv.name || "CV").replace(/[^\p{L}\p{N}]+/gu, "-")}-CV.${ext}`;

// The built-in PDF fonts only cover Latin-1.
const latin = (s) => plain(s).replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/₦/g, "NGN ").replace(/…/g, "...").replace(/[^\x20-\xFF]/g, "");

export async function makePDF(cv, template, colour) {
  const { jsPDF } = await import("jspdf");
  const t = theme(template, colour);
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const margin = 40, width = 595 - margin * 2;
  let y = margin;
  const write = (text, { size = t.size, style = "normal", color = "#222222", gap = 0, indent = 0, center = false, bullet = false } = {}) => {
    doc.setFont(t.font, style).setFontSize(size).setTextColor(color);
    const rows = doc.splitTextToSize(latin(text), width - indent);
    y += gap;
    rows.forEach((row, i) => {
      if (y + size > 842 - margin) { doc.addPage(); y = margin; }
      y += size;
      if (bullet && i === 0) doc.text("-", margin + 2, y);
      doc.text(row, center ? 297.5 : margin + indent, y, center ? { align: "center" } : undefined);
      y += size * 0.22;
    });
  };
  for (const b of blocks(cv, template)) {
    if (b.kind === "name") write(b.text, { size: 20, style: "bold", color: t.accent, center: t.center });
    else if (b.kind === "headline") write(b.text, { center: t.center, gap: 1 });
    else if (b.kind === "contact") write(b.text, { size: t.size - 1.5, color: "#444444", center: t.center, gap: 1 });
    else if (b.kind === "section") {
      if (y > 842 - margin - 60) { doc.addPage(); y = margin; }
      write(b.text.toUpperCase(), { size: t.size, style: "bold", color: t.accent, gap: 7.5 });
      doc.setDrawColor(t.accent).setLineWidth(0.6).line(margin, y, margin + width, y);
      y += 2;
    } else if (b.kind === "role") write(b.text, { style: "bold", gap: 2.5 });
    else if (b.kind === "meta") write(b.text, { size: t.size - 1.5, color: "#555555" });
    else if (b.kind === "bullet") write(b.text, { indent: 12, bullet: true });
    else if (b.kind === "skill") {
      // Label in its own column, so a recruiter can scan down the left edge.
      const column = 112;
      doc.setFont(t.font, "normal").setFontSize(t.size);
      const rows = doc.splitTextToSize(latin(b.text), width - column);
      if (y + rows.length * t.size * 1.22 > 842 - margin) { doc.addPage(); y = margin; }
      const top = y + 0.5;
      y = top;
      write(b.label, { style: "bold" });
      const labelEnd = y;
      y = top;
      write(b.text, { indent: column });
      y = Math.max(y, labelEnd);
    } else write(b.text, { gap: 0.5 });
  }
  return doc;
}

export async function downloadPDF(cv, template, colour) {
  (await makePDF(cv, template, colour)).save(fileName(cv, "pdf"));
}

export async function makeDOCX(cv, template, colour) {
  const { Document, Packer, Paragraph, TextRun, AlignmentType, BorderStyle } = await import("docx");
  const t = theme(template, colour);
  const accent = t.accent.slice(1);
  const run = (text, extra = {}) => new TextRun({ text, font: t.docx, size: t.size * 2, ...extra });
  const align = t.center ? AlignmentType.CENTER : AlignmentType.LEFT;
  const children = blocks(cv, template).map((b) => {
    if (b.kind === "name") return new Paragraph({ alignment: align, children: [run(b.text, { bold: true, size: 40, color: accent })] });
    if (b.kind === "headline" || b.kind === "contact") return new Paragraph({ alignment: align, children: [run(b.text)] });
    if (b.kind === "section") return new Paragraph({ spacing: { before: 120, after: 30 }, border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: accent } }, children: [run(b.text.toUpperCase(), { bold: true, color: accent })] });
    if (b.kind === "skill") return new Paragraph({ children: [run(`${b.label}: `, { bold: true }), run(b.text)] });
    if (b.kind === "role") return new Paragraph({ spacing: { before: 60 }, keepNext: true, children: [run(b.text, { bold: true })] });
    if (b.kind === "meta") return new Paragraph({ keepNext: true, children: [run(b.text, { size: t.size * 2 - 3, color: "555555" })] });
    if (b.kind === "bullet") return new Paragraph({ bullet: { level: 0 }, children: [run(b.text)] });
    return new Paragraph({ children: [run(b.text)] });
  });
  const doc = new Document({ sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 800, bottom: 800, left: 800, right: 800 } } }, children }] });
  return { Packer, doc };
}

export async function downloadDOCX(cv, template, colour) {
  const { Packer, doc } = await makeDOCX(cv, template, colour);
  save(await Packer.toBlob(doc), fileName(cv, "docx"));
}

export function save(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
