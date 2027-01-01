import { useId, useRef, useState } from "react";
import { Upload, FileCheck2, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useStore } from "../store/useAppStore.jsx";
import { hasContent } from "../lib/profile.js";
import { extractResumeText, validateResumeText } from "../lib/parsePDF.js";
import { ErrorNote } from "./ui.jsx";

export function ResumeInput() {
  const { resumeText, resumeFile, set, setResult, profile } = useStore();
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState("");
  const [over, setOver] = useState(false);
  const fileRef = useRef(null);
  const pasteId = useId();

  // Results written for the old resume no longer apply to a new one.
  function save(text, name) {
    set({ resumeText: text, resumeFile: name });
    setResult("tailoredResume", "");
    setResult("keywords", null);
  }

  async function handleFile(file) {
    if (!file) return;
    setReading(true); setError("");
    try {
      const text = await extractResumeText(file);
      validateResumeText(text);
      save(text, file.name);
    } catch (e) { setError(e.message); }
    finally { setReading(false); if (fileRef.current) fileRef.current.value = ""; }
  }

  function usePasted() {
    setError("");
    try { validateResumeText(draft); save(draft.trim(), "Pasted text"); setDraft(""); }
    catch { setError("That is too short to be a resume. Paste the whole thing."); }
  }

  // Once a profile is saved, every tool reads it, so there is nothing to upload here.
  if (hasContent(profile)) {
    return (
      <section className="paper stack">
        <h2>Your resume</h2>
        <div className="file">
          <FileCheck2 size={20} aria-hidden="true" className="shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">Using your saved profile</p>
            <p className="small muted">{profile.experience.length} roles, {profile.projects.length} projects</p>
          </div>
          <Link to="/profile" className="btn btn-sm">Edit</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="paper stack" aria-labelledby={`${pasteId}-title`}>
      <h2 id={`${pasteId}-title`}>Your resume</h2>

      {resumeText ? (
        <div className="file">
          <FileCheck2 size={20} aria-hidden="true" className="shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{resumeFile}</p>
            <p className="small muted">{resumeText.length.toLocaleString()} characters read</p>
          </div>
          <button type="button" className="btn btn-icon" aria-label="Remove resume" onClick={() => save("", "")}><X size={18} /></button>
        </div>
      ) : (
        <>
          <button type="button" className="drop" data-over={over} onClick={() => fileRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setOver(true); }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => { e.preventDefault(); setOver(false); handleFile(e.dataTransfer.files[0]); }}>
            <Upload size={20} aria-hidden="true" />
            <span className="font-semibold">{reading ? "Reading your file…" : "Choose a file"}</span>
            <span className="small muted">PDF, DOCX or TXT</span>
          </button>
          <label className="field" htmlFor={pasteId}>
            <span>Or paste the text</span>
            <textarea id={pasteId} className="input" rows={3} value={draft} onChange={(e) => setDraft(e.target.value)} />
          </label>
          {draft.trim() && <button type="button" className="btn btn-primary self-start" onClick={usePasted}>Use this text</button>}
        </>
      )}

      <ErrorNote message={error} />
      <input ref={fileRef} type="file" accept=".pdf,.txt,.docx" className="hidden" onChange={(e) => handleFile(e.target.files[0])} />
    </section>
  );
}

export function JobInput() {
  const { resumeText, jobDescription, set } = useStore();
  const id = useId();

  return (
    <section className="paper stack">
      <div className="flex items-center justify-between gap-3">
        <h2><label htmlFor={id}>The job post</label></h2>
        {jobDescription && <button type="button" className="btn btn-quiet btn-sm" onClick={() => set({ jobDescription: "" })}>Clear</button>}
      </div>
      <textarea id={id} className="input flex-1" rows={resumeText ? 5 : 9} value={jobDescription}
        onChange={(e) => set({ jobDescription: e.target.value })}
        placeholder="Paste the whole post: title, responsibilities and requirements." />
    </section>
  );
}
