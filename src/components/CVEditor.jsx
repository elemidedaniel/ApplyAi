import { RotateCcw } from "lucide-react";

/** Every word on the CV can be changed here; nothing is locked. */
export default function CVEditor({ profile, draft, onChange }) {
  const set = (patch) => onChange({ ...draft, ...patch });
  const entries = (kind) => {
    const patchEntry = (id, fn) => set({ [kind]: draft[kind].map((e) => (e.id === id ? fn(e) : e)) });
    return draft[kind].map((c) => {
      const e = profile[kind].find((x) => x.id === c.id);
      if (!e) return null;
      const name = kind === "experience" ? `${e.title}, ${e.company}` : e.name;
      const patchBullet = (i, data) => patchEntry(c.id, (x) => ({ ...x, bullets: x.bullets.map((b, j) => (j === i ? { ...b, ...data } : b)) }));
      return (
        <li key={c.id}>
          <label className="flex items-start gap-2 font-semibold">
            <input type="checkbox" className="mt-1.5" checked={c.on} onChange={() => patchEntry(c.id, (x) => ({ ...x, on: !x.on }))} />
            <span>{name}</span>
          </label>
          {c.on && (
            <details className="mt-1">
              <summary className="small muted">{c.bullets.filter((b) => b.on).length} of {c.bullets.length} points shown. Edit them</summary>
              <div className="stack pt-2" style={{ gap: "0.5rem" }}>
                {c.bullets.map((b, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <input type="checkbox" className="mt-3" aria-label={`Show point ${i + 1} of ${name}`} checked={b.on} onChange={() => patchBullet(i, { on: !b.on })} />
                    <textarea className="input" rows={2} aria-label={`Point ${i + 1} of ${name}`} value={b.text} onChange={(ev) => patchBullet(i, { text: ev.target.value })} />
                    {b.text !== b.original && (
                      <button type="button" className="btn btn-icon" title="Back to my wording" aria-label={`Restore my wording for point ${i + 1} of ${name}`} onClick={() => patchBullet(i, { text: b.original })}>
                        <RotateCcw size={16} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </details>
          )}
        </li>
      );
    });
  };

  return (
    <div className="stack">
      <label className="field"><span>Headline</span><input className="input" value={draft.headline} onChange={(e) => set({ headline: e.target.value })} /></label>
      <label className="field"><span>Summary</span><textarea className="input" rows={5} value={draft.summary} onChange={(e) => set({ summary: e.target.value })} /></label>
      <div><h3 className="mb-1">Experience</h3><ul className="list">{entries("experience")}</ul></div>
      <div><h3 className="mb-1">Projects</h3><ul className="list">{entries("projects")}</ul></div>
      <div className="stack" style={{ gap: "0.5rem" }}>
        <h3>Skills</h3>
        {draft.skillGroups.map((g, i) => (
          <label key={g.label} className="field">
            <span>{g.label}</span>
            <input className="input" value={g.items} onChange={(e) => set({ skillGroups: draft.skillGroups.map((x, j) => (j === i ? { ...x, items: e.target.value } : x)) })} />
          </label>
        ))}
      </div>
    </div>
  );
}
