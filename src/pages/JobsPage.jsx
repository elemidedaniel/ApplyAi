import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, ExternalLink } from "lucide-react";
import { useStore } from "../store/useAppStore.jsx";
import { PageHead, RunButton, ErrorNote, Working } from "../components/ui.jsx";
import Startups from "../components/Startups.jsx";

const ACCESS = { open: ["Open to you", "tag-good"], unclear: ["Check location", "tag-warn"], excluded: ["Location excluded", "tag-bad"] };

export default function JobsPage() {
  const [view, setView] = useState("boards");
  const { profile, setProfile, jobs, set, addJob, tracker } = useStore();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [all, setAll] = useState(false);
  const [board, setBoard] = useState("All");
  const navigate = useNavigate();
  const tracked = new Set(tracker.map((j) => j.url));

  async function search(e) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const q = new URLSearchParams({ titles: profile.targets, skills: profile.skills.join(","), all: all ? "1" : "0" });
      const res = await fetch(`/api/jobs?${q}`);
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) throw new Error(data?.error || "Job search failed.");
      set({ jobs: { ...data, at: new Date().toISOString() } });
      setBoard("All");
    } catch (err) { setError(err.message); }
    setBusy(false);
  }

  return (
    <div className="stack">
      <PageHead title="Find jobs">Live postings and startups from public sources. No AI is used here, so nothing is invented.</PageHead>

      <div className="actions" role="group" aria-label="What to search">
        {[["boards", "Job boards"], ["startups", "Startups"]].map(([id, name]) => (
          <button key={id} type="button" className={`btn ${view === id ? "btn-primary" : ""}`} aria-pressed={view === id} onClick={() => setView(id)}>{name}</button>
        ))}
      </div>

      {view === "startups" ? <Startups /> : (
      <>
      <p className="small muted">Remote roles from Remotive, Jobicy, Himalayas, Remote OK and We Work Remotely.</p>

      <form className="paper stack" onSubmit={search}>
        <label className="field">
          <span>Job titles, separated by commas</span>
          <input className="input" value={profile.targets} onChange={(e) => setProfile((p) => ({ ...p, targets: e.target.value }))} />
        </label>
        <div className="actions">
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? <span className="spinner" aria-hidden="true" /> : <Search size={17} aria-hidden="true" />}
            {busy ? "Searching…" : "Search"}
          </button>
          <label className="small flex items-center gap-2"><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /> Include jobs that exclude Nigeria</label>
        </div>
      </form>

      <ErrorNote message={error} />
      {busy && <Working label="Asking the job boards" />}

      <section className="paper stack">
        <div>
          <h2>Also search here</h2>
          <p className="small muted">These sites do not offer a public feed, so they open in a new tab.</p>
        </div>
        <div className="actions">
          {[
            ["LinkedIn", `https://www.linkedin.com/jobs/search/?f_WT=2&keywords=${encodeURIComponent(profile.targets.split(",")[0]?.trim() || "AI")}`],
            ["Y Combinator", "https://www.workatastartup.com/jobs"],
            ["Wellfound", "https://wellfound.com/jobs"],
            ["Jobberman (Nigeria)", "https://www.jobberman.com/jobs"],
            ["MyJobMag (Nigeria)", "https://www.myjobmag.com"],
          ].map(([name, href]) => <a key={name} className="btn btn-sm" href={href} target="_blank" rel="noopener">{name} <ExternalLink size={14} aria-hidden="true" /></a>)}
        </div>
      </section>

      {jobs && !busy && (
        <>
          <details className="paper small" open>
            <summary className="font-semibold">What each job board returned</summary>
            <ul className="list mt-2">
              {Object.entries(jobs.report || {}).map(([name, c]) => (
                <li key={name}><strong>{name}</strong>: {c.read} read, {c.otherTitle} other titles, {c.location} not open to your location, {c.shown} shown</li>
              ))}
              {Object.entries(jobs.failed || {}).map(([name, why]) => <li key={name}><strong>{name}</strong>: could not be reached ({why})</li>)}
            </ul>
          </details>
          <p className="small muted">{jobs.jobs.length} matches, searched {new Date(jobs.at).toLocaleString()}. The location label is a guess from the post, so confirm it on the job page.</p>
          <div className="actions" role="group" aria-label="Show one job board">
            {["All", ...new Set(jobs.jobs.map((j) => j.source))].map((name) => (
              <button key={name} type="button" className={`btn btn-sm ${board === name ? "btn-primary" : ""}`} aria-pressed={board === name} onClick={() => setBoard(name)}>
                {name} ({name === "All" ? jobs.jobs.length : jobs.jobs.filter((j) => j.source === name).length})
              </button>
            ))}
          </div>
          {jobs.jobs.filter((j) => board === "All" || j.source === board).map((j) => (
            <article key={j.url} className="paper stack" style={{ gap: "0.625rem" }}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="min-w-0">{j.title}</h2>
                <span className={`tag ${ACCESS[j.access][1]}`}>{ACCESS[j.access][0]}</span>
              </div>
              <p className="small muted">{[j.company, j.location, j.date, j.salary].filter(Boolean).join(" · ")}</p>
              <p className="small">
                {j.matched.length ? `Your skills mentioned: ${j.matched.join(", ")}` : "None of your listed skills are mentioned."}
                {j.senior && <strong> Senior title, so likely a stretch.</strong>}
              </p>
              <div className="actions">
                <RunButton onClick={() => { set({ jobDescription: `${j.title} at ${j.company}\n\n${j.description}`, cv: null }); navigate("/resume"); }}>Tailor my CV</RunButton>
                <button type="button" className="btn" disabled={tracked.has(j.url)} onClick={() => addJob({ company: j.company, role: j.title, url: j.url, notes: `Found on ${j.source}` })}>
                  {tracked.has(j.url) ? "Tracked" : "Track"}
                </button>
                <a className="btn btn-quiet" href={j.url} target="_blank" rel="noopener">
                  View on {j.source} <ExternalLink size={15} aria-hidden="true" />
                </a>
              </div>
            </article>
          ))}
        </>
      )}
      </>
      )}
    </div>
  );
}
