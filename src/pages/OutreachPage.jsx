import { useState } from "react";
import { Link } from "react-router-dom";
import { Search, PenLine, Send, ExternalLink } from "lucide-react";
import { useStore } from "../store/useAppStore.jsx";
import { PageHead, RunButton, ErrorNote, Working, CopyButton } from "../components/ui.jsx";
import { researchCompany, writeEmail } from "../lib/gemini.js";
import { clean, hasContent } from "../lib/profile.js";
import { tidyCase } from "../../shared/text.js";
import { evidenceLines } from "../../shared/fit.js";
import { profileText } from "../../shared/ground.js";
import { checkEmail, closestProof, proofSentence, RULES, wordCount } from "../../shared/outreach.js";

const GOALS = {
  trial: "Offer a small, clearly scoped trial piece of work",
  role: "Ask about an open or upcoming role",
  send: "Offer to send a one-page write-up of the problem and fix",
  call: "Ask for a 15 minute call",
};
const researchPrompt = (company, website) => `Research the company ${company || "[company name]"}${website ? ` (${website})` : ""} so I can write to its founder.
Give me, in under 400 words:
1. What the product does and who uses it.
2. Recent launches, funding, hiring or founder posts, with dates.
3. Problems users have reported, or weak points typical of this kind of product.
Put a source link after every point. If you cannot find something, say so. Do not guess, and label any opinion as opinion.`;

const BLANK = { website: "", company: "", person: "", role: "Founder", goal: "send", about: "", notes: "", observation: "", research: null, picked: 0, proofLine: null, email: null };

function Field({ label, rows, children, ...props }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children || (rows ? <textarea className="input" rows={rows} {...props} /> : <input className="input" {...props} />)}
    </label>
  );
}

export default function OutreachPage() {
  const { profile, outreach, set, addJob, tracker } = useStore();
  const o = { ...BLANK, ...outreach };
  const patch = (data) => set({ outreach: { ...o, ...data } });
  const [busy, setBusy] = useState("");
  const [wait, setWait] = useState(0);
  const [error, setError] = useState("");
  const [ask, setAsk] = useState("");

  const p = clean(profile);
  const lines = evidenceLines(p);
  const research = o.research;
  const problem = research?.problems[o.picked];
  const first = o.person.trim().split(/\s+/)[0];
  const greeting = first ? `Hi ${first},` : "Hi there,";
  // Your portfolio is the best thing to click, then GitHub, then LinkedIn.
  const links = String(p.basics.links || "").split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
  const link = links.find((l) => !/linkedin|github/i.test(l)) || links.find((l) => /github/i.test(l)) || links[0] || "";
  const fullName = p.basics.name === p.basics.name.toUpperCase() ? p.basics.name.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) : p.basics.name;
  const signature = [fullName, tidyCase(p.basics.headline), link].filter(Boolean).join("\n");
  const email = o.email;
  const full = email ? `${greeting}\n\n${email.body}\n\n${signature}` : "";
  // Your proof is your own sentence: suggested from the point that fits this problem, editable by you.
  const work = lines.filter((l) => l.entry);
  const suggest = (line) => (line ? proofSentence(line.text.replace(/^[^|]*\|\s*/, ""), p.projects.find((x) => x.id === line.entry)?.name) : "");
  const cited = (problem?.lines || []).map((id) => work.find((l) => l.id === id)).filter(Boolean);
  const best = closestProof([...cited, ...work], `${o.observation} ${problem?.problem || ""} ${problem?.solution || ""}`);
  const proofLine = o.proofLine ?? suggest(best);
  const facts = research?.facts.map((f) => f.quote) || [];
  const checks = email ? checkEmail(email, {
    company: o.company, facts: [...facts, problem?.quote, problem?.problem], observation: o.observation, greeting, proofLine,
    sources: [profileText(p), ...facts, proofLine, problem?.quote, problem?.solution, ...(problem?.steps || []), problem?.deliverable].join(" "),
  }) : [];
  const failed = checks.filter((c) => !c.pass);
  const tracked = tracker.some((j) => j.company === o.company && j.role.startsWith("Outreach"));
  const waiting = wait ? `Free AI limit: continuing in ${wait}s` : "";

  async function runResearch() {
    setBusy("research"); setError("");
    try {
      const found = await researchCompany({ website: o.website, about: o.about, notes: o.notes, observation: o.observation, lines: lines.map(({ id, text }) => ({ id, text })) }, setWait);
      patch({ research: found, picked: 0, proofLine: null, email: null });
    } catch (e) { setError(e.message); }
    setBusy(""); setWait(0);
  }

  async function write(instruction = "") {
    setBusy("write"); setError("");
    try {
      const result = await writeEmail({
        company: o.company, role: o.role, goal: GOALS[o.goal], problem, facts, proofLine, greeting, person: first || "", instruction,
        observation: o.observation, profile: profileText({ ...p, projects: p.projects.slice(0, 4), certifications: [] }),
      }, setWait);
      patch({ email: result });
      setAsk("");
    } catch (e) { setError(e.message); }
    setBusy(""); setWait(0);
  }

  const track = () => {
    const due = new Date(Date.now() + 5 * 86_400_000).toLocaleDateString("en-CA");
    addJob({ company: o.company, role: `Outreach to ${o.person || o.role}`, url: o.website, status: "Applied", followUp: due, notes: `Subject: ${email.subject}` });
  };

  if (!hasContent(profile)) {
    return (
      <div className="stack">
        <PageHead title="Founder email">A researched email to one person at one company.</PageHead>
        <div className="paper stack">
          <h2>Add your experience first</h2>
          <Link to="/profile" className="btn btn-primary self-start">Open My profile</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="stack">
      <PageHead title="Founder email">Research one company, pick one problem you can help with, and send one short email.</PageHead>

      <details className="paper small">
        <summary className="font-semibold">The rules every email is checked against</summary>
        <ul className="bullets mt-2">{RULES.map((r) => <li key={r}>{r}</li>)}</ul>
      </details>

      <section className="paper stack">
        <h2>1. Who are you writing to?</h2>
        <div className="pair">
          <Field label="Company name" value={o.company} onChange={(e) => patch({ company: e.target.value })} />
          <Field label="Their website" value={o.website} placeholder="company.com" onChange={(e) => patch({ website: e.target.value })} />
          <Field label="Person's name" value={o.person} onChange={(e) => patch({ person: e.target.value })} />
          <Field label="Their role">
            <select className="input" value={o.role} onChange={(e) => patch({ role: e.target.value })}>
              {["Founder", "Co-founder", "CTO", "Hiring manager", "Head of product", "Recruiter"].map((r) => <option key={r}>{r}</option>)}
            </select>
          </Field>
          <Field label="What you want from this email">
            <select className="input" value={o.goal} onChange={(e) => patch({ goal: e.target.value })}>
              {Object.entries(GOALS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </Field>
        </div>
        {o.company && (
          <a className="btn btn-sm self-start" target="_blank" rel="noopener" href={`https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`${o.company} founder`)}`}>
            Find the founder on LinkedIn <ExternalLink size={14} aria-hidden="true" />
          </a>
        )}
        <Field rows={4} label="What you saw when you tried their product (the strongest part of any email)" value={o.observation} onChange={(e) => patch({ observation: e.target.value })}
          placeholder="I uploaded a 40 page PDF and asked for the deadline. It gave 3 March; page 12 says 13 March." />
        <div className="stack" style={{ gap: "0.5rem" }}>
          <Field rows={6} label="About the company (optional): paste research from ChatGPT, Claude or your own reading" value={o.about || ""} onChange={(e) => patch({ about: e.target.value })} />
          <div className="actions">
            <CopyButton text={researchPrompt(o.company, o.website)} label="Copy research prompt" />
            <span className="small muted">Open the links it gives you. AI research can be wrong, and the app cannot check it for you.</span>
          </div>
        </div>
        <Field rows={3} label="Anything else you know: a founder's post, news, a job ad (optional)" value={o.notes} onChange={(e) => patch({ notes: e.target.value })} />
        <RunButton onClick={runResearch} loading={busy === "research"} disabled={!o.company.trim() || !(o.website.trim() || o.about?.trim() || o.notes.trim())} busyLabel={waiting || "Reading their site…"} icon={Search}>
          Research this company
        </RunButton>
      </section>

      <ErrorNote message={error} />
      {busy === "research" && <Working label={waiting || "Reading their pages and looking for a problem you can solve"} />}

      {research && busy !== "research" && (
        <section className="paper stack">
          <h2>2. What was found</h2>
          {research.siteError && <p className="notice notice-warn">{research.siteError}</p>}
          {research.pages.length > 0 && <p className="small muted">Read: {research.pages.join(", ")}</p>}
          {research.summary && <p>{research.summary}</p>}
          {research.facts.length > 0 && (
            <details className="small">
              <summary className="muted">{research.facts.length} facts, each with the words it came from</summary>
              <ul className="bullets mt-2">{research.facts.map((f, i) => <li key={i}>{f.fact} <span className="muted">“{f.quote}” ({f.url})</span>{f.url === "your research" && <span className="tag tag-warn ml-1">Check this</span>}</li>)}</ul>
            </details>
          )}
          {research.problems.length === 0 ? (
            <p className="notice notice-warn">No problem could be backed by their pages and your experience. Try their product and write what you saw, or paste more about them, then research again.</p>
          ) : (
            <>
              <h3>Pick one problem</h3>
              <ul className="list">
                {research.problems.map((x, i) => (
                  <li key={x.problem}>
                    <label className="flex items-start gap-3">
                      <input type="radio" name="problem" className="mt-1.5" checked={o.picked === i} onChange={() => patch({ picked: i, proofLine: null, email: null })} />
                      <span className="min-w-0">
                        <span className={`tag ${x.seen ? "tag-good" : "tag-warn"}`}>{x.seen ? "You saw it" : "A guess to check"}</span> <strong>{x.problem}</strong>
                        <span className="block small">{x.why}</span>
                        <span className="block small"><strong>Your fix:</strong> {x.solution}</span>
                        <span className="block small muted">{x.steps.join(" → ")}{x.deliverable && ` · They get: ${x.deliverable}`}</span>
                        <span className="block small muted">Based on: “{x.quote}” ({x.url})</span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
              <Field label="Your proof: one true sentence about your work, used word for word">
                <select className="input" value="" aria-label="Start from one of your points" onChange={(e) => patch({ proofLine: suggest(work.find((l) => l.id === e.target.value)) })}>
                  <option value="">Start from one of your points…</option>
                  {work.map((l) => <option key={l.id} value={l.id}>{l.text.slice(0, 90)}</option>)}
                </select>
                <textarea className="input" rows={2} aria-label="Your proof sentence" value={proofLine} onChange={(e) => patch({ proofLine: e.target.value })} />
              </Field>
              <RunButton onClick={() => write()} loading={busy === "write"} busyLabel={waiting || "Writing and checking…"} icon={PenLine}>Write the email</RunButton>
            </>
          )}
        </section>
      )}

      {email && (
        <>
          <section className="paper stack">
            <h2>3. Your email</h2>
            <ul className="list">
              {checks.map((c) => (
                <li key={c.name} className="flex items-start gap-3 small">
                  <span className={`tag ${c.pass ? "tag-good" : "tag-bad"}`}>{c.pass ? "Pass" : "Fix"}</span>
                  <span>{c.name}{!c.pass && `: ${c.fix}`}</span>
                </li>
              ))}
            </ul>
            {problem?.url === "your research" && <p className="notice notice-warn">This email rests on your pasted research. Open its source and confirm it before you send.</p>}
            {email.flags.length > 0 && <p className="notice notice-warn">Check these are true before sending: {email.flags.join("; ")}</p>}
            {email.unchecked && <p className="notice notice-warn">The fact check did not run. Read every line.</p>}
            <Field label="Subject" value={email.subject} onChange={(e) => patch({ email: { ...email, subject: e.target.value } })} />
            <p className="small muted">{greeting}</p>
            <Field rows={9} label={`Message (${wordCount(email.body)} words)`} value={email.body} onChange={(e) => patch({ email: { ...email, body: e.target.value } })} />
            <p className="small muted" style={{ whiteSpace: "pre-line" }}>{signature}</p>
            <Field rows={2} label="Ask for a change" value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="Shorter, and lead with what I saw" />
            <div className="actions">
              <RunButton variant="secondary" onClick={() => write(ask)} loading={busy === "write"} disabled={ask.trim().length < 4} busyLabel={waiting || "Writing…"} icon={PenLine}>Rewrite</RunButton>
              <CopyButton text={`Subject: ${email.subject}\n\n${full}`} />
              <a className="btn btn-primary" href={`mailto:?subject=${encodeURIComponent(email.subject)}&body=${encodeURIComponent(full)}`}><Send size={16} aria-hidden="true" />Open in email app</a>
              <button type="button" className="btn" disabled={tracked} onClick={track}>{tracked ? "In your tracker" : "I sent it: remind me in 5 days"}</button>
            </div>
            {failed.length > 0 && <p className="small muted">{failed.length} rule(s) still failing. Fix them before you send.</p>}
          </section>

          <section className="paper stack">
            <h2>Follow-ups</h2>
            {email.followUps.map((f, i) => (
              <div key={i} className="stack" style={{ gap: "0.5rem" }}>
                <h3>{i === email.followUps.length - 1 ? "Day 12: close politely" : "Day 5: add something useful"}</h3>
                <p>{f}</p>
                <CopyButton text={`${greeting}\n\n${f}\n\n${p.basics.name}`} />
              </div>
            ))}
            {email.note && (
              <div className="stack" style={{ gap: "0.5rem" }}>
                <h3>LinkedIn connection note ({email.note.length} characters)</h3>
                <p>{email.note}</p>
                <CopyButton text={email.note} />
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
