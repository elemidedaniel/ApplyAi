import { useState } from "react";
import { PenLine, Highlighter } from "lucide-react";
import { useStore } from "../store/useAppStore.jsx";
import { getTailoredResume, getKeywords } from "../lib/gemini.js";
import { ResumeInput, JobInput } from "../components/Documents.jsx";
import { PageHead, RunButton, ErrorNote, Working, CopyButton, NeedsInputs } from "../components/ui.jsx";

export default function ResumePage() {
  const { resumeText, jobDescription, results, setResult } = useStore();
  const [tailoring, setTailoring] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState("");
  const canRun = Boolean(resumeText && jobDescription);
  const keywords = results.keywords;

  async function run(setBusy, key, request) {
    setBusy(true); setError("");
    try { setResult(key, await request({ resumeText, jobDescription })); }
    catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  return (
    <div className="stack">
      <PageHead title="Resume">Match your wording to the job, without inventing experience.</PageHead>
      <div className="pair">
        <ResumeInput />
        <JobInput />
      </div>

      <NeedsInputs />
      <div className="actions">
        <RunButton onClick={() => run(setTailoring, "tailoredResume", getTailoredResume)} loading={tailoring} disabled={!canRun} busyLabel="Rewriting…" icon={PenLine}>
          Tailor my resume
        </RunButton>
        <RunButton variant="secondary" onClick={() => run(setAnalyzing, "keywords", getKeywords)} loading={analyzing} disabled={!canRun} busyLabel="Checking…" icon={Highlighter}>
          Check keywords
        </RunButton>
      </div>
      <ErrorNote message={error} />

      {analyzing && <Working label="Comparing the words in both documents" />}
      {keywords && !analyzing && (
        <section className="paper stack">
          <div>
            <h2 className="mb-2">In your resume and the job post</h2>
            {keywords.present?.length
              ? <ul className="chips">{keywords.present.map((k) => <li key={k} className="chip chip-hit">{k}</li>)}</ul>
              : <p className="muted small">None found yet.</p>}
          </div>
          <div>
            <h2 className="mb-2">Asked for, but missing from your resume</h2>
            {keywords.missing?.length
              ? <ul className="chips">{keywords.missing.map((k) => <li key={k} className="chip chip-miss">{k}</li>)}</ul>
              : <p className="muted small">Nothing important is missing.</p>}
          </div>
          {keywords.suggestions?.length > 0 && (
            <div>
              <h2 className="mb-2">How to add them honestly</h2>
              <ul className="bullets">{keywords.suggestions.map((s) => <li key={s}>{s}</li>)}</ul>
            </div>
          )}
        </section>
      )}

      {tailoring && <Working label="Rewriting your resume for this job" />}
      {results.tailoredResume && !tailoring && (
        <section className="paper">
          <div className="paper-head">
            <div>
              <h2>Tailored resume</h2>
              <p className="small muted">Read every line before you send it. Remove anything that is not true.</p>
            </div>
            <CopyButton text={results.tailoredResume} />
          </div>
          <div className="doc-frame" tabIndex={0} role="region" aria-label="Tailored resume text">
            <div className="sheet-doc">{results.tailoredResume}</div>
          </div>
        </section>
      )}
    </div>
  );
}
