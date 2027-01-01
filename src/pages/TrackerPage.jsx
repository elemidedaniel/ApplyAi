import { useEffect, useRef, useState } from "react";
import { Plus, Trash2, ExternalLink, Pencil } from "lucide-react";
import { useStore } from "../store/useAppStore.jsx";
import { PageHead } from "../components/ui.jsx";
import { STATUSES } from "./TrackerStatus.js";
import { save } from "../lib/cv.js";

const EMPTY_FORM = { company: "", role: "", url: "", status: "Saved", followUp: "", notes: "" };

const today = () => new Date().toLocaleDateString("en-CA");
const isDue = (job) => job.followUp && job.followUp <= today() && !["Offer", "Rejected"].includes(job.status);

function exportCSV(rows) {
  const cols = ["company", "role", "status", "date", "followUp", "url", "notes"];
  // A leading =, +, - or @ would run as a formula in a spreadsheet.
  const cell = (v) => `"${String(v ?? "").replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const csv = [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\n");
  save(new Blob([csv], { type: "text/csv" }), "applications.csv");
}

/** Only web links are clickable; a pasted "example.com/job" gets https://. */
function safeUrl(url) {
  const text = url?.trim();
  if (!text) return null;
  if (/^https?:\/\//i.test(text)) return text;
  return /^[a-z][a-z0-9+.-]*:/i.test(text) ? null : `https://${text}`;
}

export default function TrackerPage() {
  const { tracker, addJob, updateJob, deleteJob, set } = useStore();
  const [form, setForm] = useState(null);   // null: form is closed
  const [editId, setEditId] = useState(null);
  const [filter, setFilter] = useState("All");
  const [removed, setRemoved] = useState(null);
  const [error, setError] = useState("");
  const firstField = useRef(null);
  const formKey = form ? editId ?? "new" : null;

  useEffect(() => {
    if (formKey) firstField.current?.focus();
  }, [formKey]);

  useEffect(() => {
    if (!removed) return;
    const timer = setTimeout(() => setRemoved(null), 8000);
    return () => clearTimeout(timer);
  }, [removed]);

  const field = (key) => ({ value: form[key], onChange: (e) => setForm((f) => ({ ...f, [key]: e.target.value })) });

  function open(job) {
    setEditId(job?.id ?? null);
    setError("");
    setForm(job ? Object.fromEntries(Object.keys(EMPTY_FORM).map((k) => [k, job[k] ?? EMPTY_FORM[k]])) : EMPTY_FORM);
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!form.company.trim() && !form.role.trim()) return setError("Add a company or a role first.");
    if (editId) updateJob(editId, form);
    else { addJob(form); setFilter("All"); }
    setForm(null); setEditId(null);
  }

  function remove(job) {
    setRemoved({ job, index: tracker.indexOf(job) });
    deleteJob(job.id);
    if (editId === job.id) { setForm(null); setEditId(null); }
  }

  function undo() {
    const next = [...tracker];
    next.splice(removed.index, 0, removed.job);
    set({ tracker: next });
    setRemoved(null);
  }

  const count = (s) => (s === "All" ? tracker.length : tracker.filter((j) => j.status === s).length);
  const shown = filter === "All" ? tracker : tracker.filter((j) => j.status === filter);

  return (
    <div className="stack">
      <PageHead title="Job tracker">Where you applied, and what happens next.</PageHead>

      {!form && (
        <div className="actions">
          <button type="button" className="btn btn-primary" onClick={() => open(null)}>
            <Plus size={17} aria-hidden="true" /> Add application
          </button>
          {tracker.length > 0 && <button type="button" className="btn" onClick={() => exportCSV(tracker)}>Export CSV</button>}
        </div>
      )}

      {tracker.some(isDue) && (
        <p className="notice notice-warn">Follow up now: {tracker.filter(isDue).map((j) => j.company || j.role).join(", ")}</p>
      )}

      {form && (
        <form className="paper stack" onSubmit={handleSubmit} noValidate>
          <h2>{editId ? "Edit application" : "New application"}</h2>
          <div className="pair">
            <label className="field"><span>Company</span><input ref={firstField} className="input" {...field("company")} /></label>
            <label className="field"><span>Role</span><input className="input" {...field("role")} /></label>
            <label className="field"><span>Link to the post (optional)</span><input className="input" type="url" inputMode="url" {...field("url")} /></label>
            <label className="field"><span>Status</span>
              <select className="input" {...field("status")}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
            </label>
            <label className="field"><span>Follow up on (optional)</span><input className="input" type="date" {...field("followUp")} /></label>
          </div>
          <label className="field"><span>Notes (optional)</span><textarea className="input" rows={3} {...field("notes")} /></label>
          {error && <p className="notice notice-bad" role="alert">{error}</p>}
          <div className="actions">
            <button type="submit" className="btn btn-primary">{editId ? "Save changes" : "Add application"}</button>
            <button type="button" className="btn" onClick={() => setForm(null)}>Cancel</button>
          </div>
        </form>
      )}

      {tracker.length > 0 && (
        <div className="segmented" role="group" aria-label="Filter by status" data-scroll-x>
          {["All", ...STATUSES].map((s) => (
            <button key={s} type="button" aria-pressed={filter === s} onClick={() => setFilter(s)}>
              {s} ({count(s)})
            </button>
          ))}
        </div>
      )}

      {shown.length === 0 ? (
        <div className="paper py-10 text-center">
          <h2>{tracker.length ? `Nothing marked ${filter}` : "No applications yet"}</h2>
          <p className="muted mt-1">{tracker.length ? "Choose another filter above." : "Add the first job you want to follow."}</p>
        </div>
      ) : (
        <ul className="paper list">
          {shown.map((job) => {
            const name = [job.role, job.company].filter(Boolean).join(" at ");
            const url = safeUrl(job.url);
            return (
              <li key={job.id}>
                <div className="job">
                  <div className="min-w-0 col-span-full sm:col-span-1">
                    <h2 className="!text-[0.9375rem]">{job.role || "Untitled role"}</h2>
                    <p className="small muted">
                      {job.company || "Unknown company"}, added {new Date(job.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </p>
                  </div>
                  <div className="job-actions">
                    <select className="select" value={job.status} aria-label={`Status of ${name}`} onChange={(e) => updateJob(job.id, { status: e.target.value })}>
                      {STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                    <div className="flex">
                      {url && <a className="btn btn-icon" href={url} target="_blank" rel="noreferrer" aria-label={`Open the post for ${name}`}><ExternalLink size={17} /></a>}
                      <button type="button" className="btn btn-icon" aria-label={`Edit ${name}`} onClick={() => open(job)}><Pencil size={17} /></button>
                      <button type="button" className="btn btn-icon" aria-label={`Delete ${name}`} onClick={() => remove(job)}><Trash2 size={17} /></button>
                    </div>
                  </div>
                </div>
                {job.followUp && <p className={`small mt-1.5 ${isDue(job) ? "font-semibold" : "muted"}`}>Follow up {job.followUp}</p>}
                {job.notes && <p className="small muted mt-1.5 whitespace-pre-wrap">{job.notes}</p>}
              </li>
            );
          })}
        </ul>
      )}

      {removed && (
        <div className="toast" role="status">
          <span className="truncate">Deleted {removed.job.role || removed.job.company}</span>
          <button type="button" onClick={undo}>Undo</button>
        </div>
      )}
    </div>
  );
}
