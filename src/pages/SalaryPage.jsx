import { useState } from "react";
import { Banknote } from "lucide-react";
import { useStore } from "../store/useAppStore.jsx";
import { getSalaryEstimate } from "../lib/gemini.js";
import { PageHead, RunButton, ErrorNote, Working, NeedsInputs } from "../components/ui.jsx";

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const fmt = (n) => (n ? money.format(n) : "Unknown");
const DEMAND_TAG = { High: "tag-good", Medium: "tag-warn", Low: "tag-bad" };

export default function SalaryPage() {
  const { resumeText, jobDescription, results, setResult } = useStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const result = results.salaryEstimate;

  async function handleRun() {
    setLoading(true); setError("");
    try { setResult("salaryEstimate", await getSalaryEstimate({ resumeText, jobDescription })); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  return (
    <div className="stack">
      <PageHead title="Salary estimate">
        An AI estimate in US dollars, not live market data. Check it against real listings before you negotiate.
      </PageHead>
      <NeedsInputs />
      <div className="actions">
        <RunButton onClick={handleRun} loading={loading} disabled={!resumeText || !jobDescription} busyLabel="Estimating…" icon={Banknote}>
          {result ? "Estimate again" : "Estimate my salary"}
        </RunButton>
      </div>
      <ErrorNote message={error} />
      {loading && <Working label="Estimating a range for this role" />}

      {result && !loading && (
        <>
          <section className="paper stack">
            <div className="actions">
              <span className="tag tag-pen">{result.level} level</span>
              <span className={`tag ${DEMAND_TAG[result.marketDemand] ?? ""}`}>{result.marketDemand} demand</span>
            </div>
            <dl className="figures">
              {[["Low", "low"], ["Aim for", "mid"], ["High", "high"]].map(([label, key]) => (
                <div key={key}>
                  <dt className="small muted">{label}</dt>
                  <dd>
                    {key === "mid" ? <mark className="rounded-sm bg-[var(--mark)] px-1 text-[var(--on-mark)]">{fmt(result[key])}</mark> : fmt(result[key])}
                  </dd>
                  {result.hourly?.[key] && <dd className="!font-[family-name:var(--ui)] !text-sm !font-normal muted">${result.hourly[key]} an hour</dd>}
                </div>
              ))}
            </dl>
            <p className="muted">{result.reasoning}</p>
          </section>

          {result.negotiationTips?.length > 0 && (
            <section className="paper">
              <h2 className="mb-3">When you negotiate</h2>
              <ul className="list">{result.negotiationTips.map((tip) => <li key={tip}>{tip}</li>)}</ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
