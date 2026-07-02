import { useState } from "react";
import { Target, AlertCircle, CheckCircle2, Zap, Shield, TrendingUp, BookOpen } from "lucide-react";
import { useStore } from "../store/useAppStore.jsx";
import { getMatchScore } from "../lib/gemini.js";
import ScoreRing from "../components/ui/ScoreRing.jsx";

const C = {
  surface:"#0F1320", surface2:"#161C2E", surface3:"#1E2538",
  border:"#1E2538", border2:"#2A3148",
  t1:"#F1F4FD", t2:"#8892AA", t3:"#4A5468",
  violet:"#7C3AED", violetL:"#8B5CF6",
  green:"#10B981", amber:"#F59E0B", rose:"#F43F5E", sky:"#38BDF8",
};

const card = {
  borderRadius:14, background:C.surface,
  border:`1px solid ${C.border}`, padding:"20px 24px", marginBottom:16,
};

function Spinner({ label }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:12, padding:"48px 24px", ...card }}>
      <div style={{ display:"flex", gap:6 }}>
        {[0,0.15,0.3].map((d,i) => (
          <span key={i} style={{ width:8, height:8, borderRadius:"50%", background:C.violetL, animation:`pulse-slow 2s ${d}s ease-in-out infinite` }}/>
        ))}
      </div>
      <p style={{ fontSize:13, color:C.t2, fontFamily:"Inter,sans-serif" }}>{label}</p>
    </div>
  );
}

export default function MatchPage() {
  const { resumeText, jobDescription, results, set, setResult } = useStore();
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");

  const hasResume = !!resumeText;
  const hasJD     = !!jobDescription;
  const result    = results.matchScore;

  async function handleRun() {
    setLoading(true); setError("");
    try { setResult("matchScore", await getMatchScore({ resumeText, jobDescription })); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  const scoreColor = result
    ? result.score >= 75 ? C.green : result.score >= 50 ? C.amber : C.rose
    : C.t3;

  return (
    <div style={{ maxWidth:900 }}>

      {/* ── Inputs needed notice ── */}
      {(!hasResume || !hasJD) && (
        <div style={{ ...card, background:"rgba(245,158,11,0.05)", border:"1px solid rgba(245,158,11,0.2)", display:"flex", gap:12, alignItems:"flex-start" }}>
          <AlertCircle size={18} color={C.amber} style={{ flexShrink:0, marginTop:2 }}/>
          <div>
            <p style={{ fontSize:13, fontWeight:600, color:C.amber, fontFamily:"Inter,sans-serif", marginBottom:4 }}>
              {!hasResume && !hasJD ? "Resume and job description required" : !hasResume ? "Resume required" : "Job description required"}
            </p>
            <p style={{ fontSize:12, color:C.t2, fontFamily:"Inter,sans-serif" }}>
              Go to <a href="/resume" style={{ color:C.violetL }}>Resume Analyzer</a> to upload your resume and paste a job description first.
            </p>
          </div>
        </div>
      )}

      {/* ── Run button ── */}
      <div style={{ ...card, display:"flex", alignItems:"center", justifyContent:"space-between", flexWrap:"wrap", gap:16 }}>
        <div>
          <p style={{ fontSize:14, fontWeight:600, color:C.t1, fontFamily:"Inter,sans-serif", marginBottom:4 }}>
            AI Match Analysis
          </p>
          <p style={{ fontSize:12, color:C.t3, fontFamily:"Inter,sans-serif" }}>
            Scores your resume against the job description across 4 dimensions
          </p>
        </div>
        <button onClick={handleRun} disabled={!hasResume || !hasJD || loading}
          style={{
            display:"inline-flex", alignItems:"center", gap:8,
            padding:"11px 24px", borderRadius:10,
            background: (!hasResume || !hasJD) ? C.surface3 : C.violet,
            color: C.t1, border:"none", cursor: (!hasResume || !hasJD) ? "not-allowed" : "pointer",
            fontSize:13, fontWeight:600, fontFamily:"Inter,sans-serif",
            opacity: (!hasResume || !hasJD) ? 0.5 : 1,
          }}>
          {loading
            ? <span style={{ width:14, height:14, borderRadius:"50%", border:`2px solid ${C.t1}`, borderTopColor:"transparent", animation:"spin 0.8s linear infinite", display:"inline-block" }}/>
            : <Zap size={14}/>}
          {loading ? "Analyzing…" : result ? "Re-analyze" : "Run Match Analysis"}
        </button>
      </div>

      {error && (
        <div style={{ ...card, background:"rgba(244,63,94,0.06)", border:"1px solid rgba(244,63,94,0.2)", color:C.rose, fontSize:13, fontFamily:"Inter,sans-serif" }}>
          {error}
        </div>
      )}

      {loading && <Spinner label="Analyzing your resume against the job description…"/>}

      {result && !loading && (
        <>
          {/* ── Score hero ── */}
          <div style={{
            ...card,
            background:"#0F1320",
            border:`1px solid ${scoreColor}40`,
            display:"flex", flexWrap:"wrap", gap:32, alignItems:"center",
          }}>
            <ScoreRing score={result.score} size={130} label="Overall Match" />
            <div style={{ flex:1, minWidth:200 }}>
              <p style={{ fontSize:18, fontWeight:700, color:C.t1, fontFamily:"Inter,sans-serif", marginBottom:8 }}>
                {result.score >= 75 ? "Strong Match" : result.score >= 50 ? "Moderate Match" : "Weak Match"}
              </p>
              <p style={{ fontSize:13, color:C.t2, fontFamily:"Inter,sans-serif", lineHeight:1.7, marginBottom:16 }}>
                {result.verdict}
              </p>
              {/* Tone badge */}
              {result.tone && (
                <div style={{ display:"inline-flex", alignItems:"center", gap:8, padding:"6px 14px", borderRadius:99, background:"rgba(139,92,246,0.1)", border:"1px solid rgba(139,92,246,0.2)" }}>
                  <Shield size={12} color={C.violetL}/>
                  <span style={{ fontSize:11, fontWeight:600, color:C.violetL, fontFamily:"Inter,sans-serif", textTransform:"capitalize" }}>
                    {result.tone.culture} culture
                  </span>
                  {result.tone.description && (
                    <span style={{ fontSize:11, color:C.t3, fontFamily:"Inter,sans-serif" }}>— {result.tone.description}</span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* ── Breakdown grid ── */}
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(200px, 1fr))", gap:12, marginBottom:16 }}>
            {result.breakdown && Object.entries(result.breakdown).map(([key, val]) => {
              const sc = val.score ?? 0;
              const col = sc >= 75 ? C.green : sc >= 50 ? C.amber : C.rose;
              return (
                <div key={key} style={{ borderRadius:12, background:C.surface, border:`1px solid ${C.border}`, padding:"16px 18px" }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
                    <p style={{ fontSize:12, fontWeight:600, color:C.t2, fontFamily:"Inter,sans-serif", textTransform:"capitalize" }}>{key}</p>
                    <span style={{ fontSize:14, fontWeight:700, color:col, fontFamily:"JetBrains Mono,monospace" }}>{sc}</span>
                  </div>
                  {/* Progress bar */}
                  <div style={{ height:4, borderRadius:99, background:C.surface3, overflow:"hidden", marginBottom:8 }}>
                    <div style={{ height:"100%", width:`${sc}%`, background:col, borderRadius:99, transition:"width 0.8s ease" }}/>
                  </div>
                  <p style={{ fontSize:11, color:C.t3, fontFamily:"Inter,sans-serif", lineHeight:1.5 }}>{val.comment}</p>
                </div>
              );
            })}
          </div>

          {/* ── Strengths + Gaps ── */}
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(280px, 1fr))", gap:14, marginBottom:16 }}>
            <div style={{ ...card, marginBottom:0 }}>
              <p style={{ fontSize:13, fontWeight:600, color:C.green, marginBottom:14, fontFamily:"Inter,sans-serif", display:"flex", alignItems:"center", gap:7 }}>
                <CheckCircle2 size={15}/> Your Strengths
              </p>
              <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                {result.strengths?.map((s,i) => (
                  <div key={i} style={{ display:"flex", gap:10, alignItems:"flex-start" }}>
                    <div style={{ width:6, height:6, borderRadius:"50%", background:C.green, marginTop:5, flexShrink:0 }}/>
                    <p style={{ fontSize:12, color:C.t2, fontFamily:"Inter,sans-serif", lineHeight:1.6 }}>{s}</p>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ ...card, marginBottom:0 }}>
              <p style={{ fontSize:13, fontWeight:600, color:C.amber, marginBottom:14, fontFamily:"Inter,sans-serif", display:"flex", alignItems:"center", gap:7 }}>
                <AlertCircle size={15}/> Gaps to Address
              </p>
              <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                {result.gaps?.map((g,i) => (
                  <div key={i} style={{ display:"flex", gap:10, alignItems:"flex-start" }}>
                    <div style={{ width:6, height:6, borderRadius:"50%", background:C.amber, marginTop:5, flexShrink:0 }}/>
                    <p style={{ fontSize:12, color:C.t2, fontFamily:"Inter,sans-serif", lineHeight:1.6 }}>{g}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ── Red flags ── */}
          {result.redFlags?.length > 0 && (
            <div style={{ ...card, background:"rgba(244,63,94,0.04)", border:"1px solid rgba(244,63,94,0.15)" }}>
              <p style={{ fontSize:13, fontWeight:600, color:C.rose, marginBottom:12, fontFamily:"Inter,sans-serif", display:"flex", alignItems:"center", gap:7 }}>
                <AlertCircle size={15}/> Red Flags Detected
              </p>
              <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                {result.redFlags.map((f,i) => (
                  <p key={i} style={{ fontSize:12, color:C.t2, fontFamily:"Inter,sans-serif", lineHeight:1.6, display:"flex", gap:10, alignItems:"flex-start" }}>
                    <span style={{ color:C.rose, flexShrink:0 }}>⚠</span>{f}
                  </p>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}