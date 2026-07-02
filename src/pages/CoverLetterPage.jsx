import { useState } from "react";
import { Mail, Copy, Check, AlertCircle, Wand2, RefreshCw } from "lucide-react";
import { useStore } from "../store/useAppStore.jsx";
import { getCoverLetter } from "../lib/gemini.js";

const C = {
  surface:"#0F1320", surface2:"#161C2E", surface3:"#1E2538",
  border:"#1E2538", border2:"#2A3148",
  t1:"#F1F4FD", t2:"#8892AA", t3:"#4A5468",
  violet:"#7C3AED", violetL:"#8B5CF6",
  green:"#10B981", amber:"#F59E0B", rose:"#F43F5E",
};

const card = {
  borderRadius:14, background:C.surface,
  border:`1px solid ${C.border}`, padding:"20px 24px", marginBottom:16,
};

const TONES = [
  { key:"professional", label:"Professional",  desc:"Formal, polished, corporate-ready"     },
  { key:"confident",    label:"Confident",     desc:"Direct, assertive, senior-level"        },
  { key:"enthusiastic", label:"Enthusiastic",  desc:"Warm, energetic, startup-friendly"      },
  { key:"concise",      label:"Concise",       desc:"Brief and punchy — respect their time"  },
];

export default function CoverLetterPage() {
  const { resumeText, jobDescription, results, setResult } = useStore();
  const [tone,    setTone]    = useState("professional");
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");
  const [copied,  setCopied]  = useState(false);

  const hasResume = !!resumeText;
  const hasJD     = !!jobDescription;
  const letter    = results.coverLetter;

  async function handleGenerate() {
    setLoading(true); setError("");
    try {
      setResult("coverLetter", await getCoverLetter({ resumeText, jobDescription, tone }));
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(letter);
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div style={{ maxWidth:860 }}>

      {/* ── Missing inputs ── */}
      {(!hasResume || !hasJD) && (
        <div style={{ ...card, background:"rgba(245,158,11,0.05)", border:"1px solid rgba(245,158,11,0.2)", display:"flex", gap:12, alignItems:"flex-start" }}>
          <AlertCircle size={18} color={C.amber} style={{ flexShrink:0, marginTop:2 }}/>
          <p style={{ fontSize:13, color:C.t2, fontFamily:"Inter,sans-serif" }}>
            Upload your resume and paste a job description in{" "}
            <a href="/resume" style={{ color:C.violetL }}>Resume Analyzer</a> first.
          </p>
        </div>
      )}

      {/* ── Tone selector ── */}
      <div style={card}>
        <p style={{ fontSize:13, fontWeight:600, color:C.t1, fontFamily:"Inter,sans-serif", marginBottom:14 }}>
          Choose a tone
        </p>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(180px, 1fr))", gap:10 }}>
          {TONES.map(({ key, label, desc }) => {
            const active = tone === key;
            return (
              <button key={key} onClick={() => setTone(key)}
                style={{
                  padding:"12px 16px", borderRadius:10, textAlign:"left",
                  background: active ? "rgba(139,92,246,0.1)" : C.surface2,
                  border: active ? "1px solid rgba(139,92,246,0.4)" : `1px solid ${C.border2}`,
                  cursor:"pointer", transition:"all 0.15s",
                }}>
                <p style={{ fontSize:13, fontWeight:600, color: active ? C.violetL : C.t1, fontFamily:"Inter,sans-serif", marginBottom:3 }}>{label}</p>
                <p style={{ fontSize:11, color:C.t3, fontFamily:"Inter,sans-serif", lineHeight:1.5 }}>{desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Generate button ── */}
      <div style={{ display:"flex", gap:10, flexWrap:"wrap", marginBottom:16 }}>
        <button onClick={handleGenerate} disabled={!hasResume || !hasJD || loading}
          style={{
            display:"inline-flex", alignItems:"center", gap:8,
            padding:"11px 24px", borderRadius:10, border:"none",
            background: (!hasResume || !hasJD) ? C.surface3 : C.violet,
            color:C.t1, cursor:(!hasResume||!hasJD)?"not-allowed":"pointer",
            fontSize:13, fontWeight:600, fontFamily:"Inter,sans-serif",
            opacity:(!hasResume||!hasJD)?0.5:1,
          }}>
          {loading
            ? <span style={{ width:14, height:14, borderRadius:"50%", border:`2px solid ${C.t1}`, borderTopColor:"transparent", animation:"spin 0.8s linear infinite", display:"inline-block" }}/>
            : <Wand2 size={14}/>}
          {loading ? "Writing…" : letter ? "Regenerate" : "Generate Cover Letter"}
        </button>

        {letter && (
          <button onClick={handleCopy}
            style={{
              display:"inline-flex", alignItems:"center", gap:8,
              padding:"11px 20px", borderRadius:10,
              background:C.surface2, border:`1px solid ${C.border2}`,
              color: copied ? C.green : C.t2,
              cursor:"pointer", fontSize:13, fontWeight:600, fontFamily:"Inter,sans-serif",
            }}>
            {copied ? <Check size={14}/> : <Copy size={14}/>}
            {copied ? "Copied!" : "Copy Letter"}
          </button>
        )}
      </div>

      {error && (
        <div style={{ ...card, background:"rgba(244,63,94,0.06)", border:"1px solid rgba(244,63,94,0.2)", color:C.rose, fontSize:13, fontFamily:"Inter,sans-serif" }}>
          {error}
        </div>
      )}

      {/* ── Loading ── */}
      {loading && (
        <div style={{ ...card, display:"flex", flexDirection:"column", alignItems:"center", gap:12, padding:"48px 24px" }}>
          <div style={{ display:"flex", gap:6 }}>
            {[0,0.15,0.3].map((d,i) => (
              <span key={i} style={{ width:8, height:8, borderRadius:"50%", background:C.violetL, animation:`pulse-slow 2s ${d}s ease-in-out infinite` }}/>
            ))}
          </div>
          <p style={{ fontSize:13, color:C.t2, fontFamily:"Inter,sans-serif" }}>Writing your cover letter…</p>
        </div>
      )}

      {/* ── Output ── */}
      {letter && !loading && (
        <div style={card}>
          {/* Header */}
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:20, flexWrap:"wrap", gap:12 }}>
            <div style={{ display:"flex", alignItems:"center", gap:12 }}>
              <div style={{ width:34, height:34, borderRadius:10, background:"rgba(16,185,129,0.1)", display:"flex", alignItems:"center", justifyContent:"center" }}>
                <Mail size={17} color={C.green}/>
              </div>
              <div>
                <p style={{ fontSize:14, fontWeight:600, color:C.t1, fontFamily:"Inter,sans-serif" }}>Cover Letter</p>
                <p style={{ fontSize:11, color:C.t3, fontFamily:"Inter,sans-serif", textTransform:"capitalize" }}>{tone} tone</p>
              </div>
            </div>
            <div style={{ display:"flex", gap:8 }}>
              <button onClick={handleGenerate}
                style={{ display:"inline-flex", alignItems:"center", gap:6, padding:"7px 14px", borderRadius:8, background:C.surface2, border:`1px solid ${C.border2}`, color:C.t2, cursor:"pointer", fontSize:12, fontFamily:"Inter,sans-serif" }}>
                <RefreshCw size={12}/> Regenerate
              </button>
              <button onClick={handleCopy}
                style={{ display:"inline-flex", alignItems:"center", gap:6, padding:"7px 14px", borderRadius:8, background:C.surface2, border:`1px solid ${C.border2}`, color: copied ? C.green : C.t2, cursor:"pointer", fontSize:12, fontFamily:"Inter,sans-serif" }}>
                {copied ? <Check size={12}/> : <Copy size={12}/>}
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
          </div>

          {/* Letter body — styled like a real document */}
          <div style={{
            background:C.surface2, borderRadius:12,
            padding:"32px 36px", border:`1px solid ${C.border2}`,
            maxHeight:560, overflowY:"auto",
          }}>
            {letter.split("\n\n").map((para, i) => (
              <p key={i} style={{
                fontSize:14, color:C.t1, fontFamily:"Inter,sans-serif",
                lineHeight:1.85, marginBottom: i < letter.split("\n\n").length-1 ? 20 : 0,
              }}>
                {para}
              </p>
            ))}
          </div>

          {/* Word count */}
          <p style={{ fontSize:11, color:C.t3, fontFamily:"Inter,sans-serif", marginTop:10, textAlign:"right" }}>
            {letter.split(/\s+/).filter(Boolean).length} words
          </p>
        </div>
      )}

      {/* ── Tips ── */}
      {!letter && !loading && (
        <div style={{ ...card, background:C.surface2, border:`1px solid ${C.border2}` }}>
          <p style={{ fontSize:12, fontWeight:600, color:C.t3, fontFamily:"Inter,sans-serif", marginBottom:12, textTransform:"uppercase", letterSpacing:"0.08em" }}>
            What makes a great cover letter
          </p>
          <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
            {[
              "Opens with a specific hook — not 'I am writing to apply'",
              "References 2–3 achievements that directly answer the job's needs",
              "Shows genuine knowledge of the company — not generic enthusiasm",
              "Closes with a confident, specific call to action",
              "Under 400 words — hiring managers read dozens per day",
            ].map((tip, i) => (
              <div key={i} style={{ display:"flex", gap:10, alignItems:"flex-start" }}>
                <div style={{ width:5, height:5, borderRadius:"50%", background:C.violetL, marginTop:5, flexShrink:0 }}/>
                <p style={{ fontSize:12, color:C.t2, fontFamily:"Inter,sans-serif", lineHeight:1.6 }}>{tip}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}