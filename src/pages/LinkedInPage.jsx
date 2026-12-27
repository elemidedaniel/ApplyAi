import { useState } from "react";
import { PenLine } from "lucide-react";
import { useStore } from "../store/useAppStore.jsx";
import { getLinkedIn } from "../lib/gemini.js";
import { PageHead, RunButton, ErrorNote, Working, CopyButton, NeedsInputs } from "../components/ui.jsx";

export default function LinkedInPage() {
  const { resumeText, jobDescription, results, setResult } = useStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const headline = results.linkedInHeadline;
  const summary = results.linkedInSummary;
  const skills = results.linkedInSkills ?? [];

  async function handleGenerate() {
    setLoading(true); setError("");
    try {
      const data = await getLinkedIn({ resumeText, jobDescription });
      setResult("linkedInHeadline", data.headline);
      setResult("linkedInSummary", data.summary);
      setResult("linkedInSkills", data.skills);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  return (
    <div className="stack">
      <PageHead title="LinkedIn">A headline, About section and skills aimed at recruiters for this kind of role.</PageHead>
      <NeedsInputs />
      <div className="actions">
        <RunButton onClick={handleGenerate} loading={loading} disabled={!resumeText || !jobDescription} busyLabel="Rewriting…" icon={PenLine}>
          {headline ? "Rewrite again" : "Rewrite my profile"}
        </RunButton>
      </div>
      <ErrorNote message={error} />
      {loading && <Working label="Rewriting your profile" />}

      {headline && !loading && (
        <>
          <section className="paper">
            <div className="paper-head">
              <h2>Headline <span className="small muted font-normal">{headline.length} of 220 characters</span></h2>
              <CopyButton text={headline} label="Copy headline" />
            </div>
            <p className="sheet-doc mx-0 font-semibold">{headline}</p>
          </section>

          <section className="paper">
            <div className="paper-head">
              <h2>About</h2>
              <CopyButton text={summary} label="Copy About" />
            </div>
            <div className="doc-frame" tabIndex={0} role="region" aria-label="About section draft">
              <div className="sheet-doc">{summary}</div>
            </div>
          </section>

          {skills.length > 0 && (
            <section className="paper">
              <div className="paper-head">
                <h2>Skills to list</h2>
                <CopyButton text={skills.join(", ")} label="Copy skills" />
              </div>
              <ul className="chips">{skills.map((s) => <li key={s} className="chip">{s}</li>)}</ul>
              <p className="small muted mt-3">Only add the skills you really have.</p>
            </section>
          )}
        </>
      )}
    </div>
  );
}
