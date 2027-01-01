import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PenLine, Download, Wand2, Undo2 } from "lucide-react";
import { useStore } from "../store/useAppStore.jsx";
import { JobInput } from "../components/Documents.jsx";
import { PageHead, RunButton, ErrorNote, Working } from "../components/ui.jsx";
import CVPreview from "../components/CVPreview.jsx";
import CVEditor from "../components/CVEditor.jsx";
import Fit from "../components/Fit.jsx";
import { analyse, analysisKey, remember, write } from "../lib/tailor.js";
import { clean, hasContent } from "../lib/profile.js";
import { TEMPLATES, COLOURS, theme, contrast, buildCV, makePDF, downloadPDF, downloadDOCX } from "../lib/cv.js";
import { draftCV, applyWriting, trimOnce } from "../../shared/select.js";
import { review } from "../../shared/review.js";

const LEVEL = { stop: ["Check first", "tag-bad"], fix: ["Fix", "tag-warn"], tip: ["Tip", ""] };
const QUICK = ["Make the summary shorter", "Lead with AI evaluation work", "Lead with engineering work", "Shorten every bullet"];

export default function ResumePage() {
  const { profile, jobDescription, cv: saved, analyses, cvColour, set, addJob } = useStore();
  const [busy, setBusy] = useState("");
  const [wait, setWait] = useState(0);
  const [error, setError] = useState("");
  const [ask, setAsk] = useState("");
  const [tracked, setTracked] = useState(false);
  const [pages, setPages] = useState(1);

  const ready = jobDescription.trim().length > 80;
  const usable = hasContent(profile);
  const key = usable && ready ? analysisKey(profile, jobDescription) : "";
  const current = saved?.v === 3 && saved.key === key ? saved : null;
  const analysis = current && analyses[current.key];
  const template = saved?.template || "modern";
  const built = analysis ? buildCV(profile, current.draft, analysis.requirements) : null;
  const builtKey = built ? JSON.stringify(built) : "";

  const accent = theme(template, cvColour).accent;

  // Count the pages of the real PDF, so the warning matches what you download.
  useEffect(() => {
    if (!builtKey) return;
    let live = true;
    makePDF(JSON.parse(builtKey), template).then((doc) => live && setPages(doc.getNumberOfPages())).catch(() => {});
    return () => { live = false; };
  }, [builtKey, template]);

  const head = <PageHead title="CV builder">A CV written for one job, using only what is true in your profile.</PageHead>;

  if (!usable) {
    return (
      <div className="stack">
        {head}
        <div className="paper stack">
          <h2>Add your experience first</h2>
          <p className="muted">Nothing is made up, so the builder needs your real roles and projects.</p>
          <Link to="/profile" className="btn btn-primary self-start">Open My profile</Link>
        </div>
      </div>
    );
  }

  const patch = (data) => set({ cv: { ...current, ...data } });

  async function build() {
    setBusy("build"); setError(""); setTracked(false);
    try {
      const found = await analyse(profile, jobDescription, analyses, setWait);
      set({ analyses: remember(analyses, found) });
      const p = clean(profile);
      const result = await write(p, found, draftCV(p, found), jobDescription, "", setWait);
      set({ cv: { v: 3, key: found.key, template, draft: result.draft, rejected: result.rejected, unchecked: result.unchecked, history: [] } });
    } catch (e) { setError(e.message); }
    setBusy(""); setWait(0);
  }

  async function revise(instruction) {
    setBusy("revise"); setError("");
    try {
      const result = await write(profile, analysis, current.draft, jobDescription, instruction, setWait);
      patch({ draft: result.draft, rejected: result.rejected, unchecked: result.unchecked, history: [...current.history, current.draft].slice(-5) });
      setAsk("");
    } catch (e) { setError(e.message); }
    setBusy(""); setWait(0);
  }

  // You know your own work better than the checker does, so you get the last word.
  function accept(item) {
    patch({
      draft: applyWriting(current.draft, { bullets: { [item.key]: item.rejected } }),
      rejected: current.rejected.filter((r) => r !== item),
      history: [...current.history, current.draft].slice(-5),
    });
  }

  async function fitOnePage() {
    setBusy("fit"); setError("");
    try {
      let draft = current.draft;
      for (let i = 0; i < 20; i++) {
        const doc = await makePDF(buildCV(profile, draft, analysis.requirements), template);
        if (doc.getNumberOfPages() === 1) break;
        const next = trimOnce(draft);
        if (!next) { setError("It is still over one page. Untick a role or shorten the summary under Edit by hand."); break; }
        draft = next;
      }
      patch({ draft, history: [...current.history, current.draft].slice(-5) });
    } catch (e) { setError(e.message); }
    setBusy("");
  }

  async function download(type) {
    setBusy(type); setError("");
    try { await (type === "pdf" ? downloadPDF : downloadDOCX)(built, template, cvColour); }
    catch (e) { setError(e.message); }
    setBusy("");
  }

  const notes = built ? review({ cv: built, profile, analysis, jd: jobDescription, pages }) : [];
  const waiting = wait ? `Free AI limit: continuing in ${wait}s` : "";

  return (
    <div className="stack">
      {head}
      <JobInput />
      <div className="actions">
        <RunButton onClick={build} loading={busy === "build"} disabled={!ready} busyLabel="Writing…" icon={PenLine}>
          {current ? "Start this CV again" : "Write my CV for this job"}
        </RunButton>
        {!ready && <span className="small muted">Paste the job post first.</span>}
      </div>
      <ErrorNote message={error} />
      {saved?.v === 3 && !current && ready && <p className="notice notice-warn">The job post or your profile changed since your last CV. Write it again to bring it up to date.</p>}
      {busy === "build" && <Working label={waiting || "Reading the job, writing your CV, then fact-checking it"} />}

      {built && busy !== "build" && (
        <>
          {notes.length > 0 && (
            <section className="paper stack">
              <h2>Before you send</h2>
              <ul className="list">
                {notes.map((n) => (
                  <li key={n.text} className="flex items-start gap-3">
                    <span className={`tag ${LEVEL[n.level][1]}`}>{LEVEL[n.level][0]}</span>
                    <span className="small min-w-0">{n.text}</span>
                  </li>
                ))}
              </ul>
              {pages > 1 && (
                <RunButton variant="secondary" onClick={fitOnePage} loading={busy === "fit"} busyLabel="Fitting…">Fit to one page</RunButton>
              )}
            </section>
          )}

          <Fit analysis={analysis} jd={jobDescription} />

          <section className="paper stack">
            <div>
              <h2>Ask for changes</h2>
              <p className="small muted">Say what you want in your own words. It cannot add experience you have not saved.</p>
            </div>
            <div className="actions">
              {QUICK.map((q) => <button key={q} type="button" className="btn btn-sm" disabled={Boolean(busy)} onClick={() => revise(q)}>{q}</button>)}
            </div>
            <label className="field">
              <span>Your request</span>
              <textarea className="input" rows={2} value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="Remove PayFlow and open the summary with my QA work" />
            </label>
            <div className="actions">
              <RunButton onClick={() => revise(ask)} loading={busy === "revise"} disabled={ask.trim().length < 4} busyLabel={waiting || "Changing…"} icon={Wand2}>Make the change</RunButton>
              {current.history.length > 0 && (
                <button type="button" className="btn" onClick={() => patch({ draft: current.history.at(-1), history: current.history.slice(0, -1), rejected: [] })}>
                  <Undo2 size={16} aria-hidden="true" />Undo
                </button>
              )}
            </div>
            {current.unchecked && <p className="notice notice-warn">The fact check did not run, so your own wording was kept. Try again in a minute.</p>}
            {current.rejected.length > 0 && (
              <details className="small">
                <summary className="muted">{current.rejected.length} suggestion(s) failed the fact check and were not used</summary>
                <p className="muted mt-2">If one of these is true and you can defend it in an interview, you can use it.</p>
                <ul className="bullets mt-2">
                  {current.rejected.map((r, i) => (
                    <li key={i}>
                      "{r.rejected}" ({r.reason}){" "}
                      {r.key?.includes(":") && <button type="button" className="btn btn-sm" onClick={() => accept(r)}>Use it anyway</button>}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </section>

          <section className="paper stack">
            <h2>Edit by hand</h2>
            <CVEditor profile={clean(profile)} draft={current.draft} onChange={(draft) => patch({ draft })} />
          </section>

          <section className="paper stack">
            <h2>Template and download</h2>
            <div className="segmented" role="group" aria-label="Template" data-scroll-x>
              {Object.entries(TEMPLATES).map(([k, t]) => <button key={k} type="button" aria-pressed={template === k} onClick={() => patch({ template: k })}>{t.label}</button>)}
            </div>
            <div className="actions" role="group" aria-label="Colour">
              {COLOURS.map(([name, hex]) => (
                <button key={hex} type="button" title={name} aria-label={name} aria-pressed={accent.toLowerCase() === hex.toLowerCase()} onClick={() => set({ cvColour: hex })}
                  style={{ width: 32, height: 32, borderRadius: "50%", background: hex, cursor: "pointer", border: "2px solid var(--paper)", boxShadow: accent.toLowerCase() === hex.toLowerCase() ? "0 0 0 2px var(--ink)" : "0 0 0 1px var(--line-2)" }} />
              ))}
              <label className="small flex items-center gap-2">
                Your own <input type="color" value={accent} onChange={(e) => set({ cvColour: e.target.value })} style={{ width: 40, height: 32, padding: 0, border: 0, background: "none" }} />
              </label>
              {cvColour && <button type="button" className="btn btn-sm btn-quiet" onClick={() => set({ cvColour: "" })}>Template colour</button>}
            </div>
            {contrast(accent) < 4.5 && <p className="notice notice-warn">This colour is light and will be hard to read when printed. Pick a darker one.</p>}
            <div className="actions">
              <RunButton onClick={() => download("pdf")} loading={busy === "pdf"} busyLabel="Making…" icon={Download}>PDF</RunButton>
              <RunButton variant="secondary" onClick={() => download("docx")} loading={busy === "docx"} busyLabel="Making…" icon={Download}>Word</RunButton>
              <button type="button" className="btn" disabled={tracked}
                onClick={() => { addJob({ company: analysis.company, role: analysis.role || "Untitled role", url: "", notes: `Fit ${analysis.score}. Template: ${TEMPLATES[template].label}.` }); setTracked(true); }}>
                {tracked ? "Saved to tracker" : "Save to tracker"}
              </button>
            </div>
            <div style={{ border: "1px solid var(--line)", borderRadius: 8, overflow: "hidden" }}>
              <CVPreview cv={built} template={template} colour={cvColour} />
            </div>
          </section>
        </>
      )}
    </div>
  );
}
