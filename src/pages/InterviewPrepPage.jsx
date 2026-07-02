import { useState } from "react";
import { MessageSquare, ChevronDown, ChevronUp, AlertCircle, Zap, Brain, Users, Lightbulb, HelpCircle } from "lucide-react";
import { useStore } from "../store/useAppStore.jsx";
import { getInterviewQuestions } from "../lib/gemini.js";

const C = {
  surface:"#0F1320", surface2:"#161C2E", surface3:"#1E2538",
  border:"#1E2538", border2:"#2A3148",
  t1:"#F1F4FD", t2:"#8892AA", t3:"#4A5468",
  violet:"#7C3AED", violetL:"#8B5CF6",
  green:"#10B981", amber:"#F59E0B", rose:"#F43F5E", sky:"#38BDF8",
};

const card = { borderRadius:14, background:C.surface, border:`1px solid ${C.border}`, padding:"20px 24px", marginBottom:16 };

const CATEGORIES = [
  { key:"behavioral",    label:"Behavioral",    icon:Users,       color:C.violetL, bg:"rgba(139,92,246,0.1)", desc:"STAR-method questions about past experience" },
  { key:"technical",     label:"Technical",     icon:Brain,       color:C.sky,     bg:"rgba(56,189,248,0.1)",  desc:"Role-specific skills and knowledge"          },
  { key:"situational",   label:"Situational",   icon:Lightbulb,   color:C.amber,   bg:"rgba(245,158,11,0.1)", desc:"Hypothetical scenarios and judgment calls"   },
  { key:"theyWillAsk",   label:"They Will Ask", icon:HelpCircle,  color:C.green,   bg:"rgba(16,185,129,0.1)", desc:"High-probability questions for this role"    },
];

function QuestionCard({ question, tip, index, color }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ borderRadius:12, background:C.surface2, border:`1px solid ${C.border2}`, overflow:"hidden", marginBottom:8 }}>
      <button onClick={() => setOpen(v => !v)}
        style={{ width:"100%", display:"flex", alignItems:"flex-start", justifyContent:"space-between", gap:12, padding:"14px 16px", background:"none", border:"none", cursor:"pointer", textAlign:"left" }}>
        <div style={{ display:"flex", gap:12, alignItems:"flex-start", flex:1 }}>
          <span style={{ fontSize:11, fontWeight:700, color, fontFamily:"JetBrains Mono,monospace", minWidth:20, marginTop:2 }}>Q{index+1}</span>
          <p style={{ fontSize:13, fontWeight:500, color:C.t1, fontFamily:"Inter,sans-serif", lineHeight:1.6 }}>{question}</p>
        </div>
        {open ? <ChevronUp size={15} color={C.t3} style={{ flexShrink:0, marginTop:2 }}/> : <ChevronDown size={15} color={C.t3} style={{ flexShrink:0, marginTop:2 }}/>}
      </button>
      {open && (
        <div style={{ padding:"0 16px 14px 16px", borderTop:`1px solid ${C.border}` }}>
          <p style={{ fontSize:11, fontWeight:600, color, fontFamily:"Inter,sans-serif", marginTop:12, marginBottom:6, textTransform:"uppercase", letterSpacing:"0.08em" }}>
            💡 How to Answer
          </p>
          <p style={{ fontSize:12, color:C.t2, fontFamily:"Inter,sans-serif", lineHeight:1.7 }}>{tip}</p>
        </div>
      )}
    </div>
  );
}

export default function InterviewPage() {
  const { resumeText, jobDescription, results, setResult } = useStore();
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState("");
  const [activeTab, setActiveTab] = useState("behavioral");

  const hasResume = !!resumeText;
  const hasJD     = !!jobDescription;
  const result    = results.interviewQuestions;
  const hasResult = result && typeof result === "object" && !Array.isArray(result);

  async function handleGenerate() {
    setLoading(true); setError("");
    try { setResult("interviewQuestions", await getInterviewQuestions({ resumeText, jobDescription })); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  const activeCategory = CATEGORIES.find(c => c.key === activeTab);
  const questions = hasResult ? (result[activeTab] || []) : [];
  const totalCount = hasResult ? CATEGORIES.reduce((sum, cat) => sum + (result[cat.key]?.length || 0), 0) : 0;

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

      {/* ── Header + generate ── */}
      <div style={{ ...card, display:"flex", alignItems:"center", justifyContent:"space-between", flexWrap:"wrap", gap:16 }}>
        <div>
          <p style={{ fontSize:14, fontWeight:600, color:C.t1, fontFamily:"Inter,sans-serif", marginBottom:4 }}>AI Interview Preparation</p>
          <p style={{ fontSize:12, color:C.t3, fontFamily:"Inter,sans-serif" }}>
            {hasResult ? `${totalCount} questions across 4 categories — click any to reveal the answering tip` : "Generates questions tailored to your exact resume and the job description"}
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
            : <Zap size={14}/>}
          {loading ? "Generating…" : hasResult ? "Regenerate" : "Generate Questions"}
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
          <p style={{ fontSize:13, color:C.t2, fontFamily:"Inter,sans-serif" }}>Generating personalised interview questions…</p>
        </div>
      )}

      {hasResult && !loading && (
        <>
          {/* ── Category tabs ── */}
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(170px, 1fr))", gap:10, marginBottom:16 }}>
            {CATEGORIES.map(({ key, label, icon:Icon, color, bg, desc }) => {
              const active = activeTab === key;
              const count  = result[key]?.length || 0;
              return (
                <button key={key} onClick={() => setActiveTab(key)}
                  style={{
                    padding:"12px 14px", borderRadius:12, textAlign:"left", cursor:"pointer",
                    background: active ? bg : C.surface,
                    border: active ? `1px solid ${color}50` : `1px solid ${C.border}`,
                    transition:"all 0.15s",
                  }}>
                  <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:6 }}>
                    <Icon size={15} color={active ? color : C.t3}/>
                    <span style={{ fontSize:11, fontWeight:700, color: active ? color : C.t3, fontFamily:"JetBrains Mono,monospace" }}>{count}</span>
                  </div>
                  <p style={{ fontSize:12, fontWeight:600, color: active ? color : C.t2, fontFamily:"Inter,sans-serif" }}>{label}</p>
                </button>
              );
            })}
          </div>

          {/* ── Questions list ── */}
          <div style={card}>
            <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:16 }}>
              {activeCategory && (
                <>
                  <div style={{ width:32, height:32, borderRadius:9, background:activeCategory.bg, display:"flex", alignItems:"center", justifyContent:"center" }}>
                    <activeCategory.icon size={15} color={activeCategory.color}/>
                  </div>
                  <div>
                    <p style={{ fontSize:13, fontWeight:600, color:C.t1, fontFamily:"Inter,sans-serif" }}>{activeCategory.label} Questions</p>
                    <p style={{ fontSize:11, color:C.t3, fontFamily:"Inter,sans-serif" }}>{activeCategory.desc}</p>
                  </div>
                </>
              )}
            </div>

            {questions.length > 0
              ? questions.map((q, i) => (
                  <QuestionCard key={i} index={i} question={q.question} tip={q.tip} color={activeCategory?.color || C.violetL}/>
                ))
              : <p style={{ fontSize:13, color:C.t3, fontFamily:"Inter,sans-serif" }}>No questions in this category.</p>
            }
          </div>

          {/* ── STAR method reminder ── */}
          <div style={{ ...card, background:C.surface2, border:`1px solid ${C.border2}` }}>
            <p style={{ fontSize:12, fontWeight:600, color:C.t3, fontFamily:"Inter,sans-serif", marginBottom:12, textTransform:"uppercase", letterSpacing:"0.08em" }}>
              The STAR Method — use it for every behavioral answer
            </p>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(160px, 1fr))", gap:10 }}>
              {[
                { letter:"S", word:"Situation", desc:"Set the scene briefly" },
                { letter:"T", word:"Task",      desc:"Your specific role"    },
                { letter:"A", word:"Action",    desc:"Exactly what you did"  },
                { letter:"R", word:"Result",    desc:"Measurable outcome"    },
              ].map(({ letter, word, desc }) => (
                <div key={letter} style={{ padding:"10px 14px", borderRadius:10, background:C.surface, border:`1px solid ${C.border}` }}>
                  <span style={{ fontSize:18, fontWeight:800, color:C.violetL, fontFamily:"JetBrains Mono,monospace" }}>{letter}</span>
                  <p style={{ fontSize:12, fontWeight:600, color:C.t1, fontFamily:"Inter,sans-serif", marginTop:2 }}>{word}</p>
                  <p style={{ fontSize:11, color:C.t3, fontFamily:"Inter,sans-serif" }}>{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}