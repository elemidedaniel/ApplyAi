import { useState } from "react";
import { Plus, Upload, ChevronUp, ChevronDown, Trash2, Download } from "lucide-react";
import { useStore } from "../store/useAppStore.jsx";
import { PageHead, RunButton, ErrorNote } from "../components/ui.jsx";
import { EMPTY_PROFILE, newId, merge } from "../lib/profile.js";
import { extractResumeText } from "../lib/parsePDF.js";
import { importExperience, summarizeRepo } from "../lib/gemini.js";
import { listRepos, repoDetails } from "../lib/github.js";
import { save } from "../lib/cv.js";

const SHAPES = {
  experience: { title: "Experience", add: "Add experience", hint: "Newest first. This is the order on your CV.", bullets: true,
    fields: [["title", "Job title"], ["company", "Company"], ["location", "Location"], ["start", "Start, e.g. Aug 2025"], ["end", "End, or Present"]],
    name: (e) => [e.title, e.company].filter(Boolean).join(", ") },
  projects: { title: "Projects", add: "Add project", bullets: true,
    fields: [["name", "Project name"], ["link", "Link"], ["stack", "Tools used, separated by commas"]], name: (e) => e.name },
  education: { title: "Education", add: "Add education",
    fields: [["degree", "Degree"], ["school", "School"], ["dates", "Dates"]], name: (e) => [e.degree, e.school].filter(Boolean).join(", ") },
};

function Field({ label, rows, ...props }) {
  return (
    <label className="field">
      <span>{label}</span>
      {rows ? <textarea className="input" rows={rows} {...props} /> : <input className="input" {...props} />}
    </label>
  );
}

/** A file picker that looks like the other buttons and still works from the keyboard. */
function FileButton({ accept, onFile, children }) {
  return (
    <label className="btn relative">
      <Upload size={17} aria-hidden="true" /> {children}
      <input type="file" accept={accept} className="absolute inset-0 opacity-0 cursor-pointer"
        onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) onFile(file); }} />
    </label>
  );
}

function Entry({ shape, entry, onPatch, onMove, onDelete, first, last }) {
  const [open, setOpen] = useState(() => !shape.name(entry));
  return (
    <li>
      <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
        <summary className="font-semibold py-1">{shape.name(entry) || "New entry"}</summary>
        <div className="stack pt-3">
          <div className="pair">
            {shape.fields.map(([key, label]) => <Field key={key} label={label} value={entry[key] || ""} onChange={(e) => onPatch({ [key]: e.target.value })} />)}
          </div>
          {shape.bullets && (
            <Field rows={5} label="What you did, one point per line. Only true things: your CV is built from these."
              value={(entry.bullets || []).join("\n")} onChange={(e) => onPatch({ bullets: e.target.value.split("\n") })} />
          )}
          <div className="actions">
            <button type="button" className="btn btn-sm" disabled={first} onClick={() => onMove(-1)}><ChevronUp size={15} aria-hidden="true" />Up</button>
            <button type="button" className="btn btn-sm" disabled={last} onClick={() => onMove(1)}><ChevronDown size={15} aria-hidden="true" />Down</button>
            <button type="button" className="btn btn-sm" onClick={onDelete}><Trash2 size={15} aria-hidden="true" />Delete</button>
          </div>
        </div>
      </details>
    </li>
  );
}

function Entries({ kind, list, onChange }) {
  const shape = SHAPES[kind];
  function move(i, step) {
    const next = [...list];
    [next[i], next[i + step]] = [next[i + step], next[i]];
    onChange(next);
  }
  return (
    <section className="paper stack">
      <div>
        <h2>{shape.title}</h2>
        {shape.hint && <p className="small muted">{shape.hint}</p>}
      </div>
      {list.length > 0 && (
        <ul className="list">
          {list.map((entry, i) => (
            <Entry key={entry.id} shape={shape} entry={entry} first={i === 0} last={i === list.length - 1}
              onPatch={(data) => onChange(list.map((x) => (x.id === entry.id ? { ...x, ...data } : x)))}
              onMove={(step) => move(i, step)}
              onDelete={() => window.confirm("Delete this entry?") && onChange(list.filter((x) => x.id !== entry.id))} />
          ))}
        </ul>
      )}
      <button type="button" className="btn self-start" onClick={() => onChange([...list, { id: newId(), bullets: [] }])}>
        <Plus size={17} aria-hidden="true" />{shape.add}
      </button>
    </section>
  );
}

function Importer() {
  const { setProfile } = useStore();
  const [text, setText] = useState("");
  const [found, setFound] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  async function upload(file) {
    setError(""); setDone("");
    try { setText(await extractResumeText(file)); }
    catch (e) { setError(e.message); }
  }
  async function read() {
    setBusy(true); setError(""); setDone("");
    try { setFound(await importExperience({ text })); }
    catch (e) { setError(e.message); }
    setBusy(false);
  }
  function accept() {
    setProfile((p) => merge(p, found));
    setFound(null); setText("");
    setDone("Added to your profile and saved.");
  }

  const entries = found && [
    ...found.experience.map((e) => ({ head: `${e.title} at ${e.company} (${e.start} - ${e.end})`, bullets: e.bullets })),
    ...found.projects.map((e) => ({ head: `Project: ${e.name}`, bullets: e.bullets })),
  ];

  return (
    <section className="paper stack">
      <div>
        <h2>Add by upload or writing</h2>
        <p className="small muted">Upload a CV, or describe a job or project in your own words. You check the result before it is saved.</p>
      </div>
      <div className="actions"><FileButton accept=".pdf,.docx,.txt,.md" onFile={upload}>Choose a file</FileButton></div>
      <Field label="Your text" rows={6} value={text} onChange={(e) => setText(e.target.value)} placeholder="From May to August 2026 I worked at … as … I did …" />
      <RunButton onClick={read} loading={busy} disabled={text.trim().length < 40} busyLabel="Reading…">Read my text</RunButton>
      <ErrorNote message={error} />
      {done && <p className="small muted" role="status">{done}</p>}
      {found && (
        <div className="stack">
          {found.rejected?.length > 0 && <p className="notice notice-warn">Left out because your text does not support it: {found.rejected.join("; ")}</p>}
          {entries.map((e, i) => (
            <div key={i}>
              <h3>{e.head}</h3>
              <ul className="bullets small">{e.bullets.map((b, j) => <li key={j}>{b}</li>)}</ul>
            </div>
          ))}
          <p className="small muted">Also found: {found.skills.length} skills, {found.education.length} education, {found.certifications.length} certifications.</p>
          <div className="actions">
            <button type="button" className="btn btn-primary" onClick={accept}>Add to my profile</button>
            <button type="button" className="btn" onClick={() => setFound(null)}>Discard</button>
          </div>
        </div>
      )}
    </section>
  );
}

function GitHubImport() {
  const { profile, setProfile } = useStore();
  const [repos, setRepos] = useState([]);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const squash = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const have = new Set(profile.projects.map((p) => squash(p.name)));

  async function load(e) {
    e.preventDefault();
    setBusy("list"); setError(""); setDone("");
    try { setRepos(await listRepos(profile.githubUser)); }
    catch (err) { setError(err.message); }
    setBusy("");
  }
  async function add(repo) {
    setBusy(repo.name); setError(""); setDone("");
    try {
      const details = await repoDetails(profile.githubUser, repo);
      const data = await summarizeRepo(details);
      setProfile((p) => merge(p, { projects: [{ name: details.title, link: repo.url, stack: data.stack.join(", "), bullets: data.bullets }] }));
      setDone(`${repo.name} added. Check its points under Projects: a README can describe features that are not finished.`);
    } catch (err) { setError(err.message); }
    setBusy("");
  }

  return (
    <section className="paper stack">
      <div>
        <h2>Import from GitHub</h2>
        <p className="small muted">Reads your public repositories and their README files. No password or token needed.</p>
      </div>
      <form className="stack" onSubmit={load}>
        <Field label="GitHub username" value={profile.githubUser} onChange={(e) => setProfile((p) => ({ ...p, githubUser: e.target.value.trim() }))} />
        <button type="submit" className="btn self-start" disabled={!profile.githubUser || busy === "list"}>{busy === "list" ? "Loading…" : "Show my repositories"}</button>
      </form>
      <ErrorNote message={error} />
      {done && <p className="small muted" role="status">{done}</p>}
      {repos.length > 0 && (
        <ul className="list">
          {repos.map((r) => (
            <li key={r.name} className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p><strong>{r.name}</strong> <span className="small muted">{r.language}</span></p>
                <p className="small muted">{r.description}</p>
              </div>
              <button type="button" className="btn btn-sm" disabled={have.has(squash(r.name)) || Boolean(busy)} onClick={() => add(r)}>
                {have.has(squash(r.name)) ? "Added" : busy === r.name ? "Adding…" : "Add"}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function ProfilePage() {
  const { profile, setProfile, tracker, set } = useStore();
  const [message, setMessage] = useState("");
  const update = (key, value) => setProfile((p) => ({ ...p, [key]: value }));
  const basic = (key, value) => setProfile((p) => ({ ...p, basics: { ...p.basics, [key]: value } }));
  const commas = (value) => value.split(",").map((s) => s.trim()).filter(Boolean);

  const backup = () => save(new Blob([JSON.stringify({ profile, tracker }, null, 2)], { type: "application/json" }), "applyai-backup.json");

  async function restore(file) {
    try {
      const data = JSON.parse(await file.text());
      if (!data.profile?.basics) throw new Error();
      if (!window.confirm("Replace your current profile with this file?")) return;
      set({ profile: { ...EMPTY_PROFILE, ...data.profile }, ...(data.tracker?.length ? { tracker: data.tracker } : {}), cv: null });
      setMessage("Restored.");
    } catch { setMessage("That is not an ApplyAI backup file."); }
  }

  return (
    <div className="stack">
      <PageHead title="My profile">Saved automatically in this browser. Everything ApplyAI writes about you comes from this page.</PageHead>

      <section className="paper stack">
        <div>
          <h2>Backup and restore</h2>
          <p className="small muted">Clearing browser data erases your profile, so keep a backup. It includes your job tracker.</p>
        </div>
        <div className="actions">
          <button type="button" className="btn" onClick={backup}><Download size={17} aria-hidden="true" />Download backup</button>
          <FileButton accept=".json" onFile={restore}>Restore</FileButton>
        </div>
        {message && <p className="small" role="status">{message}</p>}
      </section>

      <Importer />
      <GitHubImport />

      <section className="paper stack">
        <h2>About you</h2>
        <div className="pair">
          {[["name", "Full name"], ["headline", "Headline"], ["email", "Email"], ["phone", "Phone"], ["location", "Location"], ["links", "Links, separated by commas"]].map(([k, label]) => (
            <Field key={k} label={label} value={profile.basics[k]} onChange={(e) => basic(k, e.target.value)} />
          ))}
        </div>
        <Field label="Summary in your own words" rows={4} value={profile.basics.summary} onChange={(e) => basic("summary", e.target.value)} />
      </section>

      <section className="paper stack">
        <h2>What you want</h2>
        <Field label="Job titles to search for, separated by commas" value={profile.targets} onChange={(e) => update("targets", e.target.value)} />
        <Field label="Most experience entries on one CV" type="number" min="1" max="8" value={profile.maxExperience} onChange={(e) => update("maxExperience", Number(e.target.value) || 4)} />
        <Field label="Writing instructions (style and focus only, they cannot add facts)" rows={3} value={profile.rules} onChange={(e) => update("rules", e.target.value)} placeholder="Lead with evaluation work for AI trainer roles. Keep bullets under 25 words." />
      </section>

      <Entries kind="experience" list={profile.experience} onChange={(v) => update("experience", v)} />
      <Entries kind="projects" list={profile.projects} onChange={(v) => update("projects", v)} />

      <section className="paper stack">
        <h2>Skills and certifications</h2>
        <Field label="Skills, separated by commas" rows={4} key={profile.skills.join("|")} defaultValue={profile.skills.join(", ")} onBlur={(e) => update("skills", commas(e.target.value))} />
        <Field label="Strengths, separated by commas (shown on your CV, so keep only what is true of you)" rows={2} key={"s" + (profile.softSkills || []).join("|")} defaultValue={(profile.softSkills || []).join(", ")} onBlur={(e) => update("softSkills", commas(e.target.value))} />
        <Field label="Certifications, one per line" rows={3} key={"c" + profile.certifications.join("|")} defaultValue={profile.certifications.join("\n")} onBlur={(e) => update("certifications", e.target.value.split("\n").map((s) => s.trim()).filter(Boolean))} />
      </section>

      <Entries kind="education" list={profile.education} onChange={(v) => update("education", v)} />
    </div>
  );
}
