import { useState } from "react";
import { TrendingUp } from "lucide-react";
import { useStore } from "../store/useAppStore.jsx";
import { getSkillGap } from "../lib/gemini.js";
import { PageHead, RunButton, ErrorNote, Working, NeedsInputs } from "../components/ui.jsx";

const PRIORITY_TAG = { High: "tag-bad", Medium: "tag-warn", Low: "tag-pen" };

export default function SkillGapPage() {
  const { resumeText, jobDescription, results, setResult } = useStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const result = results.skillGap;

  async function handleRun() {
    setLoading(true); setError("");
    try { setResult("skillGap", await getSkillGap({ resumeText, jobDescription })); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  return (
    <div className="stack">
      <PageHead title="Skill gap">What the job asks for, what you already show, and a plan for the rest.</PageHead>
      <NeedsInputs />
      <div className="actions">
        <RunButton onClick={handleRun} loading={loading} disabled={!resumeText || !jobDescription} busyLabel="Comparing…" icon={TrendingUp}>
          {result ? "Compare again" : "Find my gaps"}
        </RunButton>
      </div>
      <ErrorNote message={error} />
      {loading && <Working label="Building your learning plan" />}

      {result && !loading && (
        <>
          {result.summary && <p className="text-lg">{result.summary}</p>}

          <div className="pair">
            <section className="paper">
              <h2 className="mb-3">You already show</h2>
              {result.have?.length
                ? <ul className="chips">{result.have.map((s) => <li key={s} className="chip chip-hit">{s}</li>)}</ul>
                : <p className="muted small">No matching skills found.</p>}
            </section>
            <section className="paper">
              <h2 className="mb-3">Missing</h2>
              {result.missing?.length ? (
                <ul className="list">
                  {result.missing.map((item) => (
                    <li key={item.skill}>
                      <div className="flex items-start justify-between gap-3">
                        <strong>{item.skill}</strong>
                        <span className={`tag ${PRIORITY_TAG[item.priority] ?? ""}`}>{item.priority}</span>
                      </div>
                      <p className="small muted">{item.reason}</p>
                    </li>
                  ))}
                </ul>
              ) : <p className="muted small">No important gaps.</p>}
            </section>
          </div>

          {result.roadmap?.length > 0 && (
            <section className="paper">
              <h2 className="mb-3">Learning plan, in order</h2>
              <ol className="list">
                {result.roadmap.map((step, i) => (
                  <li key={step.skill} className="flex gap-3">
                    <span className="tag tag-pen mt-0.5 h-6 w-6 shrink-0 justify-center !p-0" aria-hidden="true">{i + 1}</span>
                    <div className="min-w-0">
                      <p><strong>{step.skill}</strong> <span className="small muted">about {step.timeEstimate}</span></p>
                      <p>{step.action}</p>
                      <p className="small muted">Use: {step.resource}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {result.quickWins?.length > 0 && (
            <section className="paper">
              <h2 className="mb-3">You can do these today</h2>
              <ul className="bullets">{result.quickWins.map((w) => <li key={w}>{w}</li>)}</ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
