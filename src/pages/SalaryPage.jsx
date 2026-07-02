import { useState } from "react";
import { DollarSign, AlertCircle, Zap, TrendingUp, MessageSquare } from "lucide-react";
import { useStore } from "../store/useAppStore.jsx";
import { getSalaryEstimate } from "../lib/gemini.js";

const C = {
  surface:"#0F1320", surface2:"#161C2E", surface3:"#1E2538",
  border:"#1E2538", border2:"#2A3148",
  t1:"#F1F4FD", t2:"#8892AA", t3:"#4A5468",
  violet:"#7C3AED", violetL:"#8B5CF6",
  green:"#10B981", amber:"#F59E0B", rose:"#F43F5E", sky:"#38BDF8",
};

const card = { borderRadius:14, background:C.surface, border:`1px solid ${C.border}`, padding:"20px 24px", marginBottom:16 };

function fmt(n) {
  if (!n) return "—";
  return new Intl.NumberFormat("en-US", { style:"currency", currency:"USD", maximumFractionDigits:0 }).format(n);
}

export default function SalaryPage() {
  const { resumeText, jobDescription, results, setResult } = useStore();
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");

  const hasResume = !!resumeText;
  const hasJD     = !!jobDescription;
  const result    = results.salaryEstimate;

  async function handleRun() {
    setLoading(true); setError("");
    try { setResult("salaryEstimate", await getSalaryEstimate({ resumeText, jobDescription })); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  const demandColor = result?.marketDemand === "High" ? C.green : result?.marketDemand === "Medium" ? C.amber : C.rose;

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

      {/* ── Header + run ── */}
      <div style={{ ...card, display:"flex", alignItems:"center", justifyContent:"space-between", flexWrap:"wrap", gap:16 }}>
        <div>
          <p style={{ fontSize:14, fontWeight:600, color:C.t1, fontFamily:"Inter,sans-serif", marginBottom:4 }}>Salary Estimator</p>
          <p style={{ fontSize:12, color:C.t3, fontFamily:"Inter,sans-serif" }}>
            Estimates your market rate based on your experience level and the job's requirements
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
          {loading ? "Estimating…" : result ? "Re-estimate" : "Estimate My Salary"}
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
          <p style={{ fontSize:13, color:C.t2, fontFamily:"Inter,sans-serif" }}>Estimating your market value…</p>
        </div>
      )}

      {result && !loading && (
        <>
          {/* ── Salary range hero ── */}
          <div style={{
            ...card,
            background:"linear-gradient(135deg, #0F1320 0%, #161C2E 100%)",
            border:"1px solid rgba(16,185,129,0.25)",
          }}>
            {/* Level + demand badges */}
            <div style={{ display:"flex", flexWrap:"wrap", gap:8, marginBottom:20 }}>
              <span style={{ padding:"4px 12px", borderRadius:99, fontSize:11, fontWeight:600, background:"rgba(139,92,246,0.1)", color:C.violetL, border:"1px solid rgba(139,92,246,0.2)", fontFamily:"Inter,sans-serif" }}>
                {result.level}
              </span>
              <span style={{ padding:"4px 12px", borderRadius:99, fontSize:11, fontWeight:600, background:`${demandColor}18`, color:demandColor, border:`1px solid ${demandColor}30`, fontFamily:"Inter,sans-serif" }}>
                {result.marketDemand} market demand
              </span>
            </div>

            {/* Three salary figures */}
            <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:12, marginBottom:20 }}>
              {[
                { label:"Floor",  value:result.low,  color:C.rose,  sub:"Lower end"   },
                { label:"Target", value:result.mid,  color:C.green, sub:"Aim for this" },
                { label:"Ceiling",value:result.high, color:C.amber, sub:"Senior range" },
              ].map(({ label, value, color, sub }) => (
                <div key={label} style={{ textAlign:"center", padding:"16px 10px", borderRadius:12, background:C.surface3, border:`1px solid ${C.border2}` }}>
                  <p style={{ fontSize:11, color:C.t3, fontFamily:"Inter,sans-serif", marginBottom:6, textTransform:"uppercase", letterSpacing:"0.06em" }}>{label}</p>
                  <p style={{ fontSize:22, fontWeight:800, color, fontFamily:"JetBrains Mono,monospace", lineHeight:1, marginBottom:4 }}>{fmt(value)}</p>
                  <p style={{ fontSize:10, color:C.t3, fontFamily:"Inter,sans-serif" }}>{sub}</p>
                </div>
              ))}
            </div>

            {/* Salary range bar */}
            <div style={{ marginBottom:16 }}>
              <div style={{ height:8, borderRadius:99, background:C.surface3, overflow:"hidden", position:"relative" }}>
                <div style={{
                  position:"absolute", top:0, bottom:0,
                  left:"10%", right:"10%",
                  background:`linear-gradient(90deg, ${C.rose}, ${C.green}, ${C.amber})`,
                  borderRadius:99,
                }}/>
              </div>
              <div style={{ display:"flex", justifyContent:"space-between", marginTop:6 }}>
                <span style={{ fontSize:11, color:C.t3, fontFamily:"JetBrains Mono,monospace" }}>{fmt(result.low)}</span>
                <span style={{ fontSize:11, color:C.t3, fontFamily:"JetBrains Mono,monospace" }}>{fmt(result.high)}</span>
              </div>
            </div>

            {/* Hourly */}
            {result.hourly && (
              <div style={{ display:"flex", gap:16, flexWrap:"wrap" }}>
                {["low","mid","high"].map((k) => (
                  <span key={k} style={{ fontSize:12, color:C.t2, fontFamily:"Inter,sans-serif" }}>
                    <span style={{ color:C.t3 }}>{k.charAt(0).toUpperCase()+k.slice(1)}: </span>
                    <span style={{ fontFamily:"JetBrains Mono,monospace", color:C.t1 }}>${result.hourly[k]}/hr</span>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* ── Reasoning ── */}
          <div style={card}>
            <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:12 }}>
              <TrendingUp size={16} color={C.sky}/>
              <p style={{ fontSize:13, fontWeight:600, color:C.t1, fontFamily:"Inter,sans-serif" }}>How this was calculated</p>
            </div>
            <p style={{ fontSize:13, color:C.t2, fontFamily:"Inter,sans-serif", lineHeight:1.8 }}>{result.reasoning}</p>
          </div>

          {/* ── Negotiation tips ── */}
          {result.negotiationTips?.length > 0 && (
            <div style={card}>
              <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:14 }}>
                <MessageSquare size={16} color={C.green}/>
                <p style={{ fontSize:13, fontWeight:600, color:C.t1, fontFamily:"Inter,sans-serif" }}>Negotiation Tips</p>
              </div>
              <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                {result.negotiationTips.map((tip, i) => (
                  <div key={i} style={{ display:"flex", gap:12, alignItems:"flex-start", padding:"12px 14px", borderRadius:10, background:C.surface2, border:`1px solid ${C.border2}` }}>
                    <span style={{ fontSize:13, fontWeight:700, color:C.green, fontFamily:"JetBrains Mono,monospace", flexShrink:0 }}>{i+1}</span>
                    <p style={{ fontSize:12, color:C.t2, fontFamily:"Inter,sans-serif", lineHeight:1.7 }}>{tip}</p>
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