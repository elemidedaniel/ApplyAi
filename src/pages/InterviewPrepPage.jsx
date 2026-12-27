import { useState } from "react";
import { MessagesSquare, ChevronDown } from "lucide-react";
import { useStore } from "../store/useAppStore.jsx";
import { getInterviewQuestions } from "../lib/gemini.js";
import { PageHead, RunButton, ErrorNote, Working, NeedsInputs } from "../components/ui.jsx";

const CATEGORIES = [
  { key: "behavioral",  label: "Behavioral" },
  { key: "technical",   label: "Technical" },
  { key: "situational", label: "Situational" },
  { key: "theyWillAsk", label: "Likely" },
];

export default function InterviewPage() {
  const { resumeText, jobDescription, results, setResult } = useStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("behavioral");
  const result = results.interviewQuestions;
  const hasResult = result && !Array.isArray(result);
  const questions = hasResult ? result[tab] ?? [] : [];

  async function handleGenerate() {
    setLoading(true); setError("");
    try { setResult("interviewQuestions", await getInterviewQuestions({ resumeText, jobDescription })); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  return (
    <div className="stack">
      <PageHead title="Interview prep">Answer each question out loud first, then open the tip.</PageHead>
      <NeedsInputs />
      <div className="actions">
        <RunButton onClick={handleGenerate} loading={loading} disabled={!resumeText || !jobDescription} busyLabel="Preparing…" icon={MessagesSquare}>
          {hasResult ? "Get new questions" : "Get my questions"}
        </RunButton>
      </div>
      <ErrorNote message={error} />
      {loading && <Working label="Writing questions for this role" />}

      {hasResult && !loading && (
        <>
          <div className="segmented" role="group" aria-label="Question type" data-scroll-x>
            {CATEGORIES.map(({ key, label }) => (
              <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)}>
                {label} ({result[key]?.length ?? 0})
              </button>
            ))}
          </div>

          <section className="paper">
            {questions.length === 0 && <p className="muted">No questions of this type.</p>}
            <ul className="list">
              {questions.map((q) => (
                <li key={q.question}>
                  <details className="group">
                    <summary className="flex list-none items-start justify-between gap-3 py-1 font-semibold">
                      <span>{q.question}</span>
                      <ChevronDown size={18} aria-hidden="true" className="mt-0.5 shrink-0 group-open:rotate-180" />
                    </summary>
                    <p className="muted mt-2">{q.tip}</p>
                  </details>
                </li>
              ))}
            </ul>
          </section>

          <p className="muted small">
            For past-experience questions, cover the situation, your task, the action you took and the result.
          </p>
        </>
      )}
    </div>
  );
}
