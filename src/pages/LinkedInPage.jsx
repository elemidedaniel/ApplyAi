import { useState } from "react";
import { Link2, Copy, Check, AlertCircle, Wand2, RefreshCw, User, FileText, Tag } from "lucide-react";
import { useStore } from "../store/useAppStore.jsx";
import { getLinkedIn } from "../lib/gemini.js";

const C = {
  surface:"#0F1320", surface2:"#161C2E", surface3:"#1E2538",
  border:"#1E2538", border2:"#2A3148",
  t1:"#F1F4FD", t2:"#8892AA", t3:"#4A5468",
  violet:"#7C3AED", violetL:"#8B5CF6",
  green:"#10B981", amber:"#F59E0B", rose:"#F43F5E", sky:"#38BDF8",
};

const card = { borderRadius:14, background:C.surface, border:`1px solid ${C.border}`, padding:"20px 24px", marginBottom:16 };

function CopyBtn({ text, label="Copy" }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    await navigator.clipboard.writeText(text);
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  }
  return (
    <button onClick={copy}
      style={{ display:"inline-flex", alignItems:"center", gap:6, padding:"6px 12px", borderRadius:8, background:C.surface3, border:`1px solid ${C.border2}`, color: copied ? C.green : C.t2, cursor:"pointer", fontSize:12, fontFamily:"Inter,sans-serif" }}>
      {copied ? <Check size={12}/> : <Copy size={12}/>}
      {copied ? "Copied!" : label}
    </button>
  );
}

export default function LinkedInPage() {
  const { resumeText, jobDescription, results, setResult } = useStore();
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");

  const hasResume = !!resumeText;
  const hasJD     = !!jobDescription;
  const result    = results.linkedInHeadline ? {
    headline: results.linkedInHeadline,
    summary:  results.linkedInSummary,
    skills:   results.linkedInSkills || [],
  } : null;

  async function handleGenerate() {
    setLoading(true); setError("");
    try {
      const data = await getLinkedIn({ resumeText, jobDescription });
      setResult("linkedInHeadline", data.headline);
      setResult("linkedInSummary",  data.summary);
      setResult("linkedInSkills",   data.skills);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  return (
    <div style={{ maxWidth:860 }}>

      {(!hasResume || !hasJD) && (
        <div style={{ ...card, background:"rgba(245,158,11,0.05)", border:"1px solid rgba(245,158,11,0.2)", display:"flex", gap:12, alignItems:"flex-start" }}>
          <AlertCircle size={18} color={C.amber} style={{ flexShrink:0, marginTop:2 }}/>
          <p style={{ fontSize:13, color:C.t2, fontFamily:"Inter,sans-serif" }}>
            Upload your resume and paste a job description in{" "}
            <a href="/resume" style={{ color:C.violetL }}>Resume Analyzer</a> first.
          </p>
        </div>
      )}

      {/* ── Header ── */}
      <div style={{ ...card, display:"flex", alignItems:"center", justifyContent:"space-between", flexWrap:"wrap", gap:16 }}>
        <div>
          <p style={{ fontSize:14, fontWeight:600, color:C.t1, fontFamily:"Inter,sans-serif", marginBottom:4 }}>LinkedIn Profile Rewriter</p>
          <p style={{ fontSize:12, color:C.t3, fontFamily:"Inter,sans-serif" }}>
            Rewrites your headline, About section, and top skills to attract recruiters hiring for this exact role
          </p>
        </div>
        <button onClick={handleGenerate} disabled={!hasResume || !hasJD || loading}
          style={{
            display:"inline-flex", alignItems:"center", gap:8,
            padding:"11px 24px", borderRadius:10, border:"none",
            background:(!hasResume||!hasJD) ? C.surface3 : C.violet,
            color:C.t1, cursor:(!hasResume||!hasJD)?"not-allowed":"pointer",
            fontSize:13, fontWeight:600, fontFamily:"Inter,sans-serif",
            opacity:(!hasResume||!hasJD)?0.5:1,
          }}>
          {loading
            ? <span style={{ width:14, height:14, borderRadius:"50%", border:`2px solid ${C.t1}`, borderTopColor:"transparent", animation:"spin 0.8s linear infinite", display:"inline-block" }}/>
            : <Wand2 size={14}/>}
          {loading ? "Rewriting…" : result ? "Regenerate" : "Rewrite LinkedIn Profile"}
        </button>
      </div>

      {error && (
        <div style={{ ...card, background:"rgba(244,63,94,0.06)", border:"1px solid rgba(244,63,94,0.2)", color:C.rose, fontSize:13, fontFamily:"Inter,sans-serif" }}>
          {error}
        </div>
      )}

      {loading && (
        <div style={{ ...card, display:"flex", flexDirection:"column", alignItems:"center", gap:12, padding:"48px 24px" }}>
          <div style={{ display:"flex", gap:6 }}>
            {[0,0.15,0.3].map((d,i) => (
              <span key={i} style={{ width:8, height:8, borderRadius:"50%", background:C.violetL, animation:`pulse-slow 2s ${d}s ease-in-out infinite` }}/>
            ))}
          </div>
          <p style={{ fontSize:13, color:C.t2, fontFamily:"Inter,sans-serif" }}>Rewriting your LinkedIn profile…</p>
        </div>
      )}

      {result && !loading && (
        <>
          {/* ── Headline ── */}
          <div style={card}>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:14 }}>
              <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                <div style={{ width:32, height:32, borderRadius:9, background:"rgba(139,92,246,0.1)", display:"flex", alignItems:"center", justifyContent:"center" }}>
                  <User size={15} color={C.violetL}/>
                </div>
                <div>
                  <p style={{ fontSize:13, fontWeight:600, color:C.t1, fontFamily:"Inter,sans-serif" }}>Headline</p>
                  <p style={{ fontSize:11, color:C.t3, fontFamily:"Inter,sans-serif" }}>Max 220 chars · appears under your name</p>
                </div>
              </div>
              <CopyBtn text={result.headline} label="Copy headline"/>
            </div>
            <div style={{ padding:"16px 20px", borderRadius:10, background:C.surface2, border:`1px solid ${C.border2}` }}>
              <p style={{ fontSize:15, fontWeight:600, color:C.t1, fontFamily:"Inter,sans-serif", lineHeight:1.5 }}>{result.headline}</p>
            </div>
            <div style={{ display:"flex", justifyContent:"flex-end", marginTop:8 }}>
              <span style={{ fontSize:11, color: result.headline?.length > 200 ? C.amber : C.t3, fontFamily:"JetBrains Mono,monospace" }}>
                {result.headline?.length || 0}/220 chars
              </span>
            </div>
          </div>

          {/* ── About/Summary ── */}
          <div style={card}>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:14 }}>
              <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                <div style={{ width:32, height:32, borderRadius:9, background:"rgba(56,189,248,0.1)", display:"flex", alignItems:"center", justifyContent:"center" }}>
                  <FileText size={15} color={C.sky}/>
                </div>
                <div>
                  <p style={{ fontSize:13, fontWeight:600, color:C.t1, fontFamily:"Inter,sans-serif" }}>About Section</p>
                  <p style={{ fontSize:11, color:C.t3, fontFamily:"Inter,sans-serif" }}>Paste this into your LinkedIn About field</p>
                </div>
              </div>
              <CopyBtn text={result.summary} label="Copy About"/>
            </div>
            <div style={{ padding:"20px 22px", borderRadius:10, background:C.surface2, border:`1px solid ${C.border2}`, maxHeight:320, overflowY:"auto" }}>
              {result.summary?.split("\n\n").map((para, i) => (
                <p key={i} style={{ fontSize:13, color:C.t1, fontFamily:"Inter,sans-serif", lineHeight:1.8, marginBottom: i < result.summary.split("\n\n").length-1 ? 16 : 0 }}>
                  {para}
                </p>
              ))}
            </div>
          </div>

          {/* ── Skills ── */}
          {result.skills?.length > 0 && (
            <div style={card}>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:14 }}>
                <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                  <div style={{ width:32, height:32, borderRadius:9, background:"rgba(16,185,129,0.1)", display:"flex", alignItems:"center", justifyContent:"center" }}>
                    <Tag size={15} color={C.green}/>
                  </div>
                  <div>
                    <p style={{ fontSize:13, fontWeight:600, color:C.t1, fontFamily:"Inter,sans-serif" }}>Top Skills to Add</p>
                    <p style={{ fontSize:11, color:C.t3, fontFamily:"Inter,sans-serif" }}>Add these to your LinkedIn Skills section</p>
                  </div>
                </div>
                <CopyBtn text={result.skills.join(", ")} label="Copy all"/>
              </div>
              <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
                {result.skills.map((skill, i) => (
                  <span key={i} style={{ padding:"5px 12px", borderRadius:99, fontSize:12, fontWeight:500, color:C.green, background:"rgba(16,185,129,0.08)", border:"1px solid rgba(16,185,129,0.2)", fontFamily:"Inter,sans-serif" }}>
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* ── Quick tips ── */}
          <div style={{ ...card, background:C.surface2, border:`1px solid ${C.border2}` }}>
            <p style={{ fontSize:12, fontWeight:600, color:C.t3, textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:12, fontFamily:"Inter,sans-serif" }}>
              After updating — do these too
            </p>
            {[
              "Turn on 'Open to Work' (visible only to recruiters) in your LinkedIn settings",
              "Request 2–3 recommendations from past colleagues or managers",
              "Add a featured section with your best project, article, or portfolio link",
              "Follow the companies you're applying to — recruiters notice this",
            ].map((tip, i) => (
              <div key={i} style={{ display:"flex", gap:10, alignItems:"flex-start", marginBottom: i < 3 ? 10 : 0 }}>
                <div style={{ width:5, height:5, borderRadius:"50%", background:C.sky, marginTop:5, flexShrink:0 }}/>
                <p style={{ fontSize:12, color:C.t2, fontFamily:"Inter,sans-serif", lineHeight:1.6 }}>{tip}</p>
              </div>
            ))}
          </div>
        </>
      )}

      {/* ── Empty state tips ── */}
      {!result && !loading && (
        <div style={{ ...card, background:C.surface2, border:`1px solid ${C.border2}` }}>
          <p style={{ fontSize:12, fontWeight:600, color:C.t3, textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:12, fontFamily:"Inter,sans-serif" }}>
            Why your LinkedIn headline matters
          </p>
          {[
            "Recruiters search LinkedIn using keywords — your headline is indexed first",
            "Most candidates use generic titles like 'Software Engineer at Company' — specific headlines stand out",
            "The About section is your elevator pitch — most people leave it blank or generic",
            "LinkedIn's algorithm surfaces profiles with more skills matching a job posting",
          ].map((tip, i) => (
            <div key={i} style={{ display:"flex", gap:10, alignItems:"flex-start", marginBottom: i < 3 ? 10 : 0 }}>
              <div style={{ width:5, height:5, borderRadius:"50%", background:C.violetL, marginTop:5, flexShrink:0 }}/>
              <p style={{ fontSize:12, color:C.t2, fontFamily:"Inter,sans-serif", lineHeight:1.6 }}>{tip}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}