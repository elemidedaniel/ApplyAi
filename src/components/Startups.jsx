import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, ExternalLink } from "lucide-react";
import { useStore } from "../store/useAppStore.jsx";
import { RunButton, ErrorNote, Working } from "./ui.jsx";

const PLACE = {
  africa: ["Based in or hiring in Africa", "tag-good"],
  remote: ["Remote, Nigeria not confirmed", "tag-warn"],
  unknown: ["Location not confirmed", "tag-warn"],
};
const HN_ACCESS = { open: ["Looks open to you", "tag-good"], unclear: ["Check location", "tag-warn"] };

const Out = ({ href, children, className = "btn btn-quiet" }) =>
  <a className={className} href={href} target="_blank" rel="noopener">{children} <ExternalLink size={15} aria-hidden="true" /></a>;

export default function Startups() {
  const { profile, setProfile, startups, startupAreas, outreach, set, addJob, tracker } = useStore();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [size, setSize] = useState("50");
  const [remote, setRemote] = useState(true);
  const [view, setView] = useState("yc");
  const navigate = useNavigate();
  const tracked = (url) => tracker.some((j) => j.url === url);

  async function search(e) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const q = new URLSearchParams({ type: "startups", areas: startupAreas, skills: profile.skills.join(","), titles: profile.targets, size, remote: remote ? "1" : "0" });
      const res = await fetch(`/api/jobs?${q}`);
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) throw new Error(data?.error || "Startup search failed.");
      set({ startups: { ...data, at: new Date().toISOString() } });
    } catch (err) { setError(err.message); }
    setBusy(false);
  }

  // Starts a fresh founder email for this company, without silently losing the one in progress.
  function emailFounder(company, website, notes) {
    const current = outreach?.company;
    if (current && current !== company && outreach.email && !window.confirm(`Replace your email draft for ${current}?`)) return;
    if (current !== company) set({ outreach: { company, website, notes } });
    navigate("/outreach");
  }

  const yc = startups?.yc;
  const hn = startups?.hn;

  return (
    <div className="stack">
      <form className="paper stack" onSubmit={search}>
        <label className="field">
          <span>Areas you can speak to, separated by commas</span>
          <input className="input" value={startupAreas} onChange={(e) => set({ startupAreas: e.target.value })} />
        </label>
        <label className="field">
          <span>Job titles (used for Hacker News)</span>
          <input className="input" value={profile.targets} onChange={(e) => setProfile((p) => ({ ...p, targets: e.target.value }))} />
        </label>
        <div className="actions">
          <label className="small flex items-center gap-2">Team size
            <select className="input" style={{ width: "auto" }} value={size} onChange={(e) => setSize(e.target.value)}>
              <option value="10">Up to 10</option>
              <option value="50">Up to 50</option>
              <option value="200">Up to 200</option>
              <option value="0">Any</option>
            </select>
          </label>
          <label className="small flex items-center gap-2"><input type="checkbox" checked={remote} onChange={(e) => setRemote(e.target.checked)} /> Only remote or African companies</label>
        </div>
        <button type="submit" className="btn btn-primary self-start" disabled={busy}>
          {busy ? <span className="spinner" aria-hidden="true" /> : <Search size={17} aria-hidden="true" />}
          {busy ? "Searching…" : "Find startups"}
        </button>
      </form>

      <ErrorNote message={error} />
      {busy && <Working label="Reading the Y Combinator list and Hacker News" />}

      <section className="paper stack">
        <p className="small muted">These have no public feed for job seekers, so they open in a new tab.</p>
        <div className="actions">
          <Out className="btn btn-sm" href="https://www.workatastartup.com/jobs">Work at a Startup</Out>
          <Out className="btn btn-sm" href="https://wellfound.com/jobs">Wellfound</Out>
        </div>
      </section>

      {startups && !busy && (
        <>
          {Object.entries(startups.failed || {}).map(([name, why]) => <p key={name} className="notice notice-warn">{name} could not be reached ({why}). Try again in a few minutes.</p>)}

          <div className="actions" role="group" aria-label="Choose a source">
            <button type="button" className={`btn btn-sm ${view === "yc" ? "btn-primary" : ""}`} aria-pressed={view === "yc"} onClick={() => setView("yc")}>Startups to email ({yc?.companies.length || 0})</button>
            <button type="button" className={`btn btn-sm ${view === "hn" ? "btn-primary" : ""}`} aria-pressed={view === "hn"} onClick={() => setView("hn")}>Posted roles ({hn?.jobs.length || 0})</button>
          </div>

          {view === "yc" && yc && (
            <>
              <p className="small muted">
                {yc.report.read} companies read, {yc.report.tooBig} too big, {yc.report.location} not remote or African, {yc.report.otherArea} in other areas. Showing {yc.companies.length} of {yc.matched}.
                From an unofficial copy of the Y Combinator directory, so check that they are still hiring.
              </p>
              {yc.companies.map((c) => (
                <article key={c.page || c.website} className="paper stack" style={{ gap: "0.625rem" }}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h2 className="min-w-0">{c.name}</h2>
                    <span className={`tag ${PLACE[c.access][1]}`}>{PLACE[c.access][0]}</span>
                  </div>
                  <p>{c.oneLiner}</p>
                  <p className="small muted">{[c.size && `${c.size} people`, c.batch, c.where].filter(Boolean).join(" · ")}</p>
                  <p className="small">
                    <strong>Why it is here:</strong> {c.fits.length ? `works in ${c.fits.join(", ").replace(/\bai\b/, "AI")}` : "marked as hiring"}
                    {c.matched.length ? `; mentions ${c.matched.join(", ")}` : ""}{c.recent ? "; recent batch" : ""}.
                  </p>
                  {c.about && <details className="small"><summary className="muted">What they say they do</summary><p className="mt-2">{c.about}</p></details>}
                  <div className="actions">
                    <RunButton onClick={() => emailFounder(c.name, c.website, `${c.oneLiner}\n${c.about}`)}>Email the founder</RunButton>
                    <button type="button" className="btn" disabled={tracked(c.page || c.website)} onClick={() => addJob({ company: c.name, role: "Startup to contact", url: c.page || c.website, notes: c.oneLiner })}>
                      {tracked(c.page || c.website) ? "Tracked" : "Track"}
                    </button>
                    {c.website && <Out href={c.website}>Website</Out>}
                    {c.page && <Out href={c.page}>YC page and jobs</Out>}
                  </div>
                </article>
              ))}
            </>
          )}

          {view === "hn" && hn && (
            <>
              <p className="small muted">
                From {hn.threads.join(" and ")}. {hn.report.read} posts read, {hn.report.location} not remote or closed to you, {hn.report.otherWork} not matching your skills. Showing {hn.jobs.length} of {hn.matched}.
              </p>
              {hn.jobs.map((j) => (
                <article key={j.url} className="paper stack" style={{ gap: "0.625rem" }}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h2 className="min-w-0">{j.company}</h2>
                    <span className={`tag ${HN_ACCESS[j.access][1]}`}>{HN_ACCESS[j.access][0]}</span>
                  </div>
                  <p className="small">{j.header}</p>
                  <p className="small muted">
                    {j.date}{j.matched.length ? ` · Your skills mentioned: ${j.matched.join(", ")}` : ""}
                    {j.senior && <strong> · Senior title, so likely a stretch.</strong>}
                  </p>
                  <details className="small"><summary className="muted">Read the post</summary><p className="mt-2" style={{ whiteSpace: "pre-line" }}>{j.text}</p></details>
                  <div className="actions">
                    <RunButton onClick={() => { set({ jobDescription: `${j.header}\n\n${j.text}`, cv: null }); navigate("/resume"); }}>Tailor my CV</RunButton>
                    <button type="button" className="btn" onClick={() => emailFounder(j.company, j.website, j.text)}>Write an email</button>
                    <button type="button" className="btn" disabled={tracked(j.url)} onClick={() => addJob({ company: j.company, role: j.header.split("|")[1]?.trim() || "Role", url: j.url, notes: "Found on Hacker News" })}>
                      {tracked(j.url) ? "Tracked" : "Track"}
                    </button>
                    <Out href={j.url}>Open the post</Out>
                  </div>
                </article>
              ))}
            </>
          )}
          <p className="small muted">Searched {new Date(startups.at).toLocaleString()}. "Hiring" and location labels come from the listings, so confirm them before you write.</p>
        </>
      )}
    </div>
  );
}
