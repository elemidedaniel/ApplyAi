import { verdict } from "../../shared/fit.js";
import { blockers } from "../../shared/review.js";

const LEVEL = { strong: ["Shown", "tag-good"], partial: ["Partly", "tag-warn"], none: ["Not shown", "tag-bad"] };

/** The score, and the line from your profile behind each part of it. */
export default function Fit({ analysis, jd = "" }) {
  const stops = blockers(jd, analysis.role);
  const advice = verdict(analysis, stops);
  const at = new Map(analysis.lines.map((l) => [l.id, l.text]));
  return (
    <section className="paper stack">
      <div>
        <h2>Fit score: {analysis.score} of 100</h2>
        <p className="small mb-1"><span className={`tag ${advice.tone}`}>{advice.label}</span> {advice.counted}</p>
        {stops.map((s) => <p key={s} className="small">{s}</p>)}
        <p className="small muted">Worked out from your whole profile. Required items count three times, nice-to-haves one and a half. "Shown" needs proof in a role, project or qualification; a skills list alone counts as partly. It stays the same until the job post or your profile changes.</p>
      </div>
      {analysis.requirements.length === 0 && <p className="small muted">The post states no specific requirements.</p>}
      <ul className="list">
        {analysis.requirements.map((r) => (
          <li key={r.term}>
            <details>
              <summary className="flex items-center gap-2">
                <span className={`tag ${LEVEL[r.level][1]}`}>{LEVEL[r.level][0]}</span>
                <span className="min-w-0">{r.term}{r.must && <span className="small muted"> (required)</span>}</span>
              </summary>
              {r.lines.length
                ? <ul className="bullets small mt-2">{r.lines.map((id) => <li key={id}>{at.get(id)}</li>)}</ul>
                : <p className="small muted mt-2">Nothing in your profile shows this. Add it only if you have really done it.</p>}
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}
