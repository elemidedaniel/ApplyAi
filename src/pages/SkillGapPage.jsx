import { useState } from "react";
import { TrendingUp, AlertCircle, Zap, CheckCircle2, XCircle, BookOpen, Clock, ArrowRight } from "lucide-react";
import { useStore } from "../store/useAppStore.jsx";
import { getSkillGap } from "../lib/gemini.js";

const C = {
  surface:"#0F1320", surface2:"#161C2E", surface3:"#1E2538",
  border:"#1E2538", border2:"#2A3148",
  t1:"#F1F4FD", t2:"#8892AA", t3:"#4A5468",
  violet:"#7C3AED", violetL:"#8B5CF6",
  green:"#10B981", amber:"#F59E0B", rose:"#F43F5E", sky:"#38BDF8",
};

const card = { borderRadius:14, background:C.surface, border:`1px solid ${C.border}`, padding:"20px 24px", marginBottom:16 };

const PRIORITY_COLOR = {
  High:   { color:C.rose,  bg:"rgba(244,63,94,0.1)",  border:"rgba(244,63,94,0.25)"  },
  Medium: { color:C.amber, bg:"rgba(245,158,11,0.1)", border:"rgba(245,158,11,0.25)" },
  Low:    { color:C.sky,   bg:"rgba(56,189,248,0.1)", border:"rgba(56,189,248,0.25)" },
};

export default function SkillGapPage() {
  const { resumeText, jobDescription, results, setResult } = useStore();
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");

  const hasResume = !!resumeText;
  const hasJD     = !!jobDescription;
  const result    = results.skillGap;

  async function handleRun() {
    setLoading(true); setError("");
    try { setResult("skillGap", await getSkillGap({ resumeText, jobDescription })); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  return (
    <div style={{ maxWidth:900 }}>

      {(!hasResume || !hasJD) && (
        <div style={{ ...card, background:"rgba(245,158,11,0.05)", border:"1px solid rgba(245,158,11,0.2)", display:"flex", gap:12, alignItems:"flex-start" }}>
          <AlertCircle size={18} color={C.amber} style={{ flexShrink:0, marginTop:2 }}/>
          <p style={{ fontSize:13, color:C.t2, fontFamily:"Inter,sans-serif" }}>
            Upload your resume and paste a job description in{" "}
            <a href="/resume" style={{ color:C.violetL }}>Resume Analyzer</a> first.
          </p>
        </div>
      )}

      {/* ── Header + run ── */}
      <div style={{ ...card, display:"flex", alignItems:"center", justifyContent:"space-between", flexWrap:"wrap", gap:16 }}>
        <div>
          <p style={{ fontSize:14, fontWeight:600, color:C.t1, fontFamily:"Inter,sans-serif", marginBottom:4 }}>Skill Gap Analyzer</p>
          <p style={{ fontSize:12, color:C.t3, fontFamily:"Inter,sans-serif" }}>
            Compares your skills against the job requirements and builds a personalised learning roadmap
          </p>
        </div>
        <button onClick={handleRun} disabled={!hasResume || !hasJD || loading}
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
            : <Zap size={14}/>}
          {loading ? "Analyzing…" : result ? "Re-analyze" : "Analyze Skill Gap"}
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
          <p style={{ fontSize:13, color:C.t2, fontFamily:"Inter,sans-serif" }}>Building your skill gap roadmap…</p>
        </div>
      )}

      {result && !loading && (
        <>
          {/* ── Summary ── */}
          {result.summary && (
            <div style={{ ...card, background:"rgba(139,92,246,0.06)", border:"1px solid rgba(139,92,246,0.2)" }}>
              <p style={{ fontSize:13, color:C.t2, fontFamily:"Inter,sans-serif", lineHeight:1.8 }}>{result.summary}</p>
            </div>
          )}

          {/* ── Have + Missing skills ── */}
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(300px, 1fr))", gap:14, marginBottom:16 }}>

            {/* Skills you have */}
            <div style={card}>
              <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:14 }}>
                <CheckCircle2 size={16} color={C.green}/>
                <p style={{ fontSize:13, fontWeight:600, color:C.green, fontFamily:"Inter,sans-serif" }}>Skills You Have ({result.have?.length || 0})</p>
              </div>
              {result.have?.length > 0 ? (
                <div style={{ display:"flex", flexWrap:"wrap", gap:7 }}>
                  {result.have.map((skill, i) => (
                    <span key={i} style={{ padding:"4px 11px", borderRadius:99, fontSize:12, fontWeight:500, color:C.green, background:"rgba(16,185,129,0.08)", border:"1px solid rgba(16,185,129,0.2)", fontFamily:"Inter,sans-serif" }}>
                      {skill}
                    </span>
                  ))}
                </div>
              ) : <p style={{ fontSize:12, color:C.t3, fontFamily:"Inter,sans-serif" }}>No matching skills detected</p>}
            </div>

            {/* Skills missing */}
            <div style={card}>
              <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:14 }}>
                <XCircle size={16} color={C.rose}/>
                <p style={{ fontSize:13, fontWeight:600, color:C.rose, fontFamily:"Inter,sans-serif" }}>Skills to Acquire ({result.missing?.length || 0})</p>
              </div>
              {result.missing?.length > 0 ? (
                <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                  {result.missing.map((item, i) => {
                    const pc = PRIORITY_COLOR[item.priority] || PRIORITY_COLOR["Medium"];
                    return (
                      <div key={i} style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between", gap:10, padding:"10px 12px", borderRadius:9, background:C.surface2, border:`1px solid ${C.border2}` }}>
                        <div style={{ flex:1, minWidth:0 }}>
                          <p style={{ fontSize:12, fontWeight:600, color:C.t1, fontFamily:"Inter,sans-serif", marginBottom:2 }}>{item.skill}</p>
                          <p style={{ fontSize:11, color:C.t3, fontFamily:"Inter,sans-serif", lineHeight:1.5 }}>{item.reason}</p>
                        </div>
                        <span style={{ padding:"2px 8px", borderRadius:99, fontSize:10, fontWeight:700, color:pc.color, background:pc.bg, border:`1px solid ${pc.border}`, fontFamily:"Inter,sans-serif", whiteSpace:"nowrap", flexShrink:0 }}>
                          {item.priority}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : <p style={{ fontSize:12, color:C.t3, fontFamily:"Inter,sans-serif" }}>No critical skill gaps — great fit!</p>}
            </div>
          </div>

          {/* ── Roadmap ── */}
          {result.roadmap?.length > 0 && (
            <div style={card}>
              <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:18 }}>
                <BookOpen size={16} color={C.sky}/>
                <p style={{ fontSize:13, fontWeight:600, color:C.t1, fontFamily:"Inter,sans-serif" }}>Learning Roadmap</p>
              </div>
              <div style={{ position:"relative" }}>
                {/* Vertical line */}
                <div style={{ position:"absolute", left:16, top:20, bottom:20, width:1, background:C.border2 }}/>
                <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
                  {result.roadmap.map((step, i) => (
                    <div key={i} style={{ display:"flex", gap:16, alignItems:"flex-start", position:"relative" }}>
                      {/* Step number bubble */}
                      <div style={{
                        width:32, height:32, borderRadius:"50%", flexShrink:0,
                        background:C.violet, display:"flex", alignItems:"center", justifyContent:"center",
                        fontSize:12, fontWeight:700, color:"#fff", fontFamily:"JetBrains Mono,monospace",
                        zIndex:1,
                      }}>
                        {i+1}
                      </div>
                      <div style={{ flex:1, padding:"10px 14px", borderRadius:10, background:C.surface2, border:`1px solid ${C.border2}`, marginTop:2 }}>
                        <div style={{ display:"flex", flexWrap:"wrap", alignItems:"center", justifyContent:"space-between", gap:8, marginBottom:6 }}>
                          <p style={{ fontSize:13, fontWeight:600, color:C.t1, fontFamily:"Inter,sans-serif" }}>{step.skill}</p>
                          <span style={{ display:"inline-flex", alignItems:"center", gap:4, fontSize:11, color:C.amber, fontFamily:"Inter,sans-serif" }}>
                            <Clock size={11}/> {step.timeEstimate}
                          </span>
                        </div>
                        <p style={{ fontSize:12, color:C.t2, fontFamily:"Inter,sans-serif", lineHeight:1.6, marginBottom:6 }}>{step.action}</p>
                        <div style={{ display:"inline-flex", alignItems:"center", gap:5, padding:"3px 10px", borderRadius:99, background:"rgba(56,189,248,0.08)", border:"1px solid rgba(56,189,248,0.15)" }}>
                          <BookOpen size={11} color={C.sky}/>
                          <span style={{ fontSize:11, color:C.sky, fontFamily:"Inter,sans-serif" }}>{step.resource}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ── Quick wins ── */}
          {result.quickWins?.length > 0 && (
            <div style={{ ...card, background:"rgba(16,185,129,0.04)", border:"1px solid rgba(16,185,129,0.2)" }}>
              <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:14 }}>
                <Zap size={15} color={C.green}/>
                <p style={{ fontSize:13, fontWeight:600, color:C.green, fontFamily:"Inter,sans-serif" }}>Quick Wins — Do These Today</p>
              </div>
              <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                {result.quickWins.map((win, i) => (
                  <div key={i} style={{ display:"flex", gap:10, alignItems:"flex-start" }}>
                    <ArrowRight size={13} color={C.green} style={{ marginTop:2, flexShrink:0 }}/>
                    <p style={{ fontSize:12, color:C.t2, fontFamily:"Inter,sans-serif", lineHeight:1.6 }}>{win}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}