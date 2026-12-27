import { useState } from "react";
import { Target } from "lucide-react";
import { useStore } from "../store/useAppStore.jsx";
import { getMatchScore } from "../lib/gemini.js";
import { PageHead, RunButton, ErrorNote, Working, NeedsInputs } from "../components/ui.jsx";

export default function MatchPage() {
  const { resumeText, jobDescription, results, setResult } = useStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const result = results.matchScore;

  async function handleRun() {
    setLoading(true); setError("");
    try { setResult("matchScore", await getMatchScore({ resumeText, jobDescription })); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  const verdict = result && (result.score >= 75 ? "Strong match" : result.score >= 50 ? "Partial match" : "Weak match");

  return (
    <div className="stack">
      <PageHead title="Match score">An estimate of how your resume reads against this job. It is a guide, not a hiring decision.</PageHead>
      <NeedsInputs />
      <div className="actions">
        <RunButton onClick={handleRun} loading={loading} disabled={!resumeText || !jobDescription} busyLabel="Scoring…" icon={Target}>
          {result ? "Score again" : "Score my resume"}
        </RunButton>
      </div>
      <ErrorNote message={error} />
      {loading && <Working label="Reading your resume against the job post" />}

      {result && !loading && (
        <>
          <section className="paper score">
            <p className="score-num"><span>{result.score}</span></p>
            <div className="min-w-0 flex-1 basis-60">
              <h2>{verdict}, out of 100</h2>
              <p className="muted mt-1">{result.verdict}</p>
            </div>
          </section>

          <div className="split">
            <div className="stack">
              <section className="paper">
                <h2 className="mb-3">What helps you</h2>
                <ul className="list">{result.strengths?.map((s) => <li key={s}>{s}</li>)}</ul>
              </section>
              <section className="paper">
                <h2 className="mb-3">What to work on</h2>
                <ul className="list">{result.gaps?.map((g) => <li key={g}>{g}</li>)}</ul>
              </section>
              {result.redFlags?.length > 0 && (
                <section className="paper">
                  <h2 className="mb-3">Check before you apply</h2>
                  <ul className="list">{result.redFlags.map((f) => <li key={f}>{f}</li>)}</ul>
                </section>
              )}
            </div>

            <div className="stack">
              <section className="paper">
                <h2 className="mb-3">Score by area</h2>
                <ul className="list">
                  {Object.entries(result.breakdown ?? {}).map(([key, val]) => (
                    <li key={key}>
                      <div className="mb-1.5 flex justify-between font-semibold">
                        <span className="capitalize">{key}</span><span>{val.score ?? 0}</span>
                      </div>
                      <div className="meter" aria-hidden="true"><i style={{ width: `${val.score ?? 0}%` }} /></div>
                      <p className="small muted mt-1.5">{val.comment}</p>
                    </li>
                  ))}
                </ul>
              </section>
              {result.tone && (
                <section className="paper">
                  <h2 className="mb-1 capitalize">{result.tone.culture} culture</h2>
                  <p className="small muted">{result.tone.description}</p>
                </section>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
