// ─── Client-side PDF text extractor using pdfjs-dist ─────────────────────────
// Runs entirely in the browser — no server, no upload, no cost.
// pdfjs-dist must be installed: npm install pdfjs-dist

// The PDF reader is large, so it is loaded only when someone picks a PDF.
async function loadPdfjs() {
  const [pdfjs, { default: workerUrl }] = await Promise.all([
    import("pdfjs-dist"),
    import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  return pdfjs;
}

// ── Extract text from a File object (from <input type="file">) ────────────────
export async function extractTextFromPDF(file) {
  const pdfjs = await loadPdfjs();
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;

  const pages = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items
      .map((item) => ("str" in item ? item.str + (item.hasEOL ? "\n" : "") : ""))
      .join(" ")
      .replace(/[ \t]+/g, " ")
      .trim();
    pages.push(pageText);
  }

  return pages.join("\n\n");
}

// ── Extract text from a plain .txt or .docx-as-text file ─────────────────────
export async function extractTextFromTxt(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload  = (e) => resolve(e.target.result);
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsText(file);
  });
}

// ── Main entry — auto-detects file type ──────────────────────────────────────
export async function extractResumeText(file) {
  if (!file) throw new Error("No file provided");

  const name = file.name.toLowerCase();

  if (name.endsWith(".pdf")) {
    return extractTextFromPDF(file);
  }

  if (name.endsWith(".txt")) {
    return extractTextFromTxt(file);
  }

  // A .docx file is a zip archive, so it has to be unpacked. The reader is
  // loaded only when someone actually picks a Word file.
  if (name.endsWith(".docx")) {
    try {
      const { default: mammoth } = await import("mammoth");
      const { value } = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
      return value;
    } catch {
      throw new Error("Could not read that Word file. Save it as PDF or TXT and try again.");
    }
  }

  if (name.endsWith(".md")) return extractTextFromTxt(file);

  throw new Error(`Unsupported file type: ${name.split(".").pop().toUpperCase()}. Use PDF, DOCX or TXT.`);
}

// ── Validate extracted text is usable ────────────────────────────────────────
export function validateResumeText(text) {
  if (!text || text.trim().length < 100) {
    throw new Error(
      "Extracted text is too short. The PDF may be image-based (scanned). " +
      "Try copying your resume text manually into the text area."
    );
  }
  return true;
}