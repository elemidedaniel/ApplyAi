import { useState } from "react";
import { PenLine } from "lucide-react";
import { useStore } from "../store/useAppStore.jsx";
import { getCoverLetter } from "../lib/gemini.js";
import { PageHead, RunButton, ErrorNote, Working, CopyButton, NeedsInputs } from "../components/ui.jsx";

const TONES = [
  { key: "professional", label: "Professional", desc: "Formal and polished" },
  { key: "confident",    label: "Confident",    desc: "Direct and assured" },
  { key: "enthusiastic", label: "Enthusiastic", desc: "Warm, suits startups" },
  { key: "concise",      label: "Concise",      desc: "Short and to the point" },
];

export default function CoverLetterPage() {
  const { resumeText, jobDescription, results, setResult } = useStore();
  const [tone, setTone] = useState("professional");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const letter = results.coverLetter;

  async function handleGenerate() {
    setLoading(true); setError("");
    try {
      const { letter: text, flags } = await getCoverLetter({ resumeText, jobDescription, tone });
      setResult("coverLetter", text);
      setResult("coverLetterFlags", flags);
    }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  return (
    <div className="stack">
      <PageHead title="Cover letter">A first draft built from your resume. Make it sound like you before sending.</PageHead>
      <NeedsInputs />

      <fieldset className="choices">
        <legend className="label mb-2">Tone</legend>
        {TONES.map(({ key, label, desc }) => (
          <label key={key} className="choice">
            <input type="radio" name="tone" value={key} checked={tone === key} onChange={() => setTone(key)} />
            <span className="block font-semibold">{label}</span>
            <span className="small muted block">{desc}</span>
          </label>
        ))}
      </fieldset>

      <div className="actions">
        <RunButton onClick={handleGenerate} loading={loading} disabled={!resumeText || !jobDescription} busyLabel="Writing…" icon={PenLine}>
          {letter ? "Write a new draft" : "Write my letter"}
        </RunButton>
      </div>
      <ErrorNote message={error} />
      {loading && <Working label="Writing your cover letter" />}

      {letter && !loading && (
        <section className="paper">
          <div className="paper-head">
            <h2>Draft <span className="small muted font-normal">{letter.split(/\s+/).filter(Boolean).length} words</span></h2>
            <CopyButton text={letter} label="Copy letter" />
          </div>
          {results.coverLetterFlags?.length > 0 && (
            <div className="notice notice-warn mb-3">
              <div>
                <p className="font-semibold">Check these lines. Your profile may not support them:</p>
                <ul className="bullets mt-1">{results.coverLetterFlags.map((f) => <li key={f}>{f}</li>)}</ul>
              </div>
            </div>
          )}
          <div className="doc-frame" tabIndex={0} role="region" aria-label="Cover letter draft">
            <div className="sheet-doc">{letter}</div>
          </div>
        </section>
      )}
    </div>
  );
}
