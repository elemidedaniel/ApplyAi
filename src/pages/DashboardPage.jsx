import { Link } from "react-router-dom";
import {
  FileText, Target, Mail, MessageSquare, Link2,
  DollarSign, LayoutGrid, TrendingUp, ArrowRight,
  Upload, CheckCircle2, AlertCircle, Sparkles
} from "lucide-react";
import { useStore } from "../store/useAppStore.jsx";
import ScoreRing from "../components/ui/ScoreRing.jsx";

const HEX = {
  surface:  "#0F1320",
  surface2: "#161C2E",
  border:   "#1E2538",
  t1:       "#F1F4FD",
  t2:       "#8892AA",
  t3:       "#4A5468",
  violet:   "#7C3AED",
  violetL:  "#8B5CF6",
  green:    "#10B981",
  amber:    "#F59E0B",
  rose:     "#F43F5E",
  sky:      "#38BDF8",
};

const TOOLS = [
  { label:"Resume Analyzer",  to:"/resume",       icon:FileText,     color:HEX.violetL, bg:"rgba(139,92,246,0.1)", desc:"Tailor your resume to any JD" },
  { label:"Match Score",      to:"/match",         icon:Target,       color:HEX.sky,     bg:"rgba(56,189,248,0.1)", desc:"See how well you fit the role" },
  { label:"Cover Letter",     to:"/cover-letter",  icon:Mail,         color:HEX.green,   bg:"rgba(16,185,129,0.1)", desc:"Generate a cover letter" },
  { label:"Interview Prep",   to:"/interview",     icon:MessageSquare,color:HEX.amber,   bg:"rgba(245,158,11,0.1)", desc:"Practice likely questions" },
  { label:"LinkedIn",         to:"/linkedin",      icon:Link2,        color:HEX.sky,     bg:"rgba(56,189,248,0.1)", desc:"Rewrite your LinkedIn profile" },
  { label:"Salary Estimate",  to:"/salary",        icon:DollarSign,   color:HEX.green,   bg:"rgba(16,185,129,0.1)", desc:"Know your market value" },
  { label:"Skill Gap",        to:"/skill-gap",     icon:TrendingUp,   color:HEX.violetL, bg:"rgba(139,92,246,0.1)", desc:"Close gaps with a roadmap" },
  { label:"Job Tracker",      to:"/tracker",       icon:LayoutGrid,   color:HEX.amber,   bg:"rgba(245,158,11,0.1)", desc:"Track all your applications" },
];

const ff = "Inter,sans-serif";

export default function DashboardPage() {
  const { resumeText, jobDescription, results, tracker } = useStore();

  const hasResume = !!resumeText;
  const hasJD     = !!jobDescription;
  const score     = results.matchScore?.score ?? null;

  const statusCounts = tracker.reduce((acc, j) => {
    acc[j.status] = (acc[j.status] || 0) + 1;
    return acc;
  }, {});

  const completedTools = [
    results.matchScore, results.tailoredResume, results.coverLetter,
    results.interviewQuestions?.length, results.linkedInHeadline,
    results.salaryEstimate, results.skillGap,
  ].filter(Boolean).length;

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:20 }}>

      {/* ── Banner ── */}
      <div style={{
        borderRadius:16, padding:"24px 28px",
        background:HEX.surface,
        border:"1px solid rgba(139,92,246,0.4)",
        position:"relative", overflow:"hidden",
      }}>
        <div style={{
          position:"absolute", top:-50, right:-50, width:180, height:180,
          borderRadius:"50%", background:"rgba(124,58,237,0.15)",
          filter:"blur(36px)", pointerEvents:"none",
        }} />
        <div style={{ position:"relative", display:"flex", flexWrap:"wrap", gap:16, alignItems:"flex-start", justifyContent:"space-between" }}>
          <div style={{ flex:"1 1 300px" }}>
            <div style={{ display:"flex", alignItems:"center", gap:7, marginBottom:8 }}>
              <Sparkles size={14} color={HEX.violetL} />
              <span style={{ fontSize:12, fontWeight:600, color:HEX.violetL, fontFamily:ff }}>Welcome to ApplyAI</span>
            </div>
            <h2 style={{ fontSize:22, fontWeight:700, color:HEX.t1, marginBottom:6, fontFamily:ff }}>
              {hasResume ? "Ready to apply smarter." : "Start by uploading your resume."}
            </h2>
            <p style={{ fontSize:13, color:HEX.t2, lineHeight:1.7, fontFamily:ff }}>
              {hasResume && hasJD
                ? "Both resume and JD loaded — all AI tools are unlocked."
                : hasResume
                ? "Resume loaded. Paste a job description to unlock all tools."
                : "Upload your resume once and power all 9 AI tools from one place."}
            </p>
          </div>
          {!hasResume && (
            <Link to="/resume" style={{
              display:"inline-flex", alignItems:"center", gap:8, flexShrink:0,
              padding:"11px 22px", borderRadius:10,
              background:HEX.violet, color:"#fff",
              fontSize:13, fontWeight:600, textDecoration:"none", fontFamily:ff,
            }}>
              <Upload size={14} /> Upload Resume
            </Link>
          )}
        </div>
        <div style={{ position:"relative", display:"flex", flexWrap:"wrap", gap:8, marginTop:16 }}>
          {[
            { ok:hasResume, label: hasResume ? "Resume loaded"    : "Resume not loaded" },
            { ok:hasJD,     label: hasJD     ? "JD loaded"        : "JD not loaded"     },
            { ok:true,      label: `${completedTools}/7 tools used`, violet:true },
          ].map(({ ok, label, violet }) => (
            <span key={label} style={{
              display:"inline-flex", alignItems:"center", gap:5,
              padding:"4px 12px", borderRadius:99, fontSize:11, fontWeight:600, fontFamily:ff,
              background: violet ? "rgba(139,92,246,0.12)" : ok ? "rgba(16,185,129,0.1)" : "rgba(74,84,104,0.15)",
              color:       violet ? HEX.violetL               : ok ? HEX.green             : HEX.t3,
              border:      violet ? "1px solid rgba(139,92,246,0.25)" : ok ? "1px solid rgba(16,185,129,0.25)" : `1px solid ${HEX.border}`,
            }}>
              {!violet && (ok ? <CheckCircle2 size={11}/> : <AlertCircle size={11}/>)}
              {label}
            </span>
          ))}
        </div>
      </div>

      {/* ── Stats — flex row ── */}
      <div style={{ display:"flex", gap:14, flexWrap:"wrap" }}>
        {[
          { label:"Match Score",  value: score !== null ? String(score) : "—", sub:"out of 100",
            color: score !== null ? (score>=75 ? HEX.green : score>=50 ? HEX.amber : HEX.rose) : HEX.t3 },
          { label:"Applications", value: String(tracker.length),                sub:"tracked",   color:HEX.violetL },
          { label:"Interviews",   value: String(statusCounts["Interview"]||0),  sub:"scheduled", color:HEX.sky     },
          { label:"Offers",       value: String(statusCounts["Offer"]||0),      sub:"received",  color:HEX.green   },
        ].map(({ label, value, sub, color }) => (
          <div key={label} style={{
            flex:"1 1 160px",
            borderRadius:14, padding:"18px 20px",
            background:HEX.surface, border:`1px solid ${HEX.border}`,
          }}>
            <p style={{ fontSize:11, color:HEX.t3, marginBottom:8, fontFamily:ff, textTransform:"uppercase", letterSpacing:"0.06em" }}>{label}</p>
            <p style={{ fontSize:36, fontWeight:700, color, lineHeight:1, fontFamily:"JetBrains Mono,monospace", marginBottom:4 }}>{value}</p>
            <p style={{ fontSize:11, color:HEX.t3, fontFamily:ff }}>{sub}</p>
          </div>
        ))}
      </div>

      {/* ── Score preview ── */}
      {score !== null && (
        <div style={{
          borderRadius:16, padding:"20px 24px",
          background:HEX.surface, border:`1px solid ${HEX.border}`,
          display:"flex", alignItems:"center", gap:24, flexWrap:"wrap",
        }}>
          <ScoreRing score={score} size={96} label="" />
          <div style={{ flex:1, minWidth:180 }}>
            <p style={{ fontSize:13, fontWeight:600, color:HEX.t1, marginBottom:10, fontFamily:ff }}>Latest Match Score</p>
            {results.matchScore?.strengths?.slice(0,2).map((s,i) => (
              <p key={i} style={{ display:"flex", gap:8, fontSize:12, color:HEX.t2, fontFamily:ff, marginBottom:6 }}>
                <CheckCircle2 size={13} color={HEX.green} style={{ flexShrink:0, marginTop:1 }}/>{s}
              </p>
            ))}
            {results.matchScore?.gaps?.slice(0,1).map((g,i) => (
              <p key={i} style={{ display:"flex", gap:8, fontSize:12, color:HEX.t2, fontFamily:ff }}>
                <AlertCircle size={13} color={HEX.amber} style={{ flexShrink:0, marginTop:1 }}/>{g}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* ── Recent applications ── */}
      {tracker.length > 0 && (
        <div style={{ borderRadius:16, padding:"20px 24px", background:HEX.surface, border:`1px solid ${HEX.border}` }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
            <p style={{ fontSize:13, fontWeight:600, color:HEX.t1, fontFamily:ff }}>Recent Applications</p>
            <Link to="/tracker" style={{ fontSize:12, color:HEX.violetL, textDecoration:"none", fontFamily:ff }}>View all →</Link>
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            {tracker.slice(0,4).map((job) => {
              const sc = { "Saved":{ bg:"rgba(74,84,104,0.2)",  c:HEX.t2     }, "Applied":{ bg:"rgba(56,189,248,0.1)",  c:HEX.sky   },
                           "Interview":{ bg:"rgba(245,158,11,0.1)", c:HEX.amber }, "Offer":{ bg:"rgba(16,185,129,0.1)", c:HEX.green },
                           "Rejected":{ bg:"rgba(244,63,94,0.1)",  c:HEX.rose } }[job.status] || { bg:"rgba(74,84,104,0.2)", c:HEX.t2 };
              return (
                <div key={job.id} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"10px 14px", borderRadius:10, background:HEX.surface2 }}>
                  <div>
                    <p style={{ fontSize:13, fontWeight:500, color:HEX.t1, fontFamily:ff }}>{job.role||"Untitled Role"}</p>
                    <p style={{ fontSize:11, color:HEX.t3, fontFamily:ff }}>{job.company||"—"}</p>
                  </div>
                  <span style={{ fontSize:11, fontWeight:600, padding:"3px 10px", borderRadius:99, background:sc.bg, color:sc.c, fontFamily:ff, marginLeft:12 }}>{job.status}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Tools — flex row wrapping into 4 columns ── */}
      <div>
        <p style={{ fontSize:11, fontWeight:600, letterSpacing:"0.1em", textTransform:"uppercase", color:HEX.t3, marginBottom:12, fontFamily:ff }}>All Tools</p>
        <div style={{ display:"flex", flexWrap:"wrap", gap:12 }}>
          {TOOLS.map(({ label, to, icon:Icon, color, bg, desc }) => (
            <Link key={to} to={to} style={{ textDecoration:"none", flex:"1 1 200px", maxWidth:"calc(25% - 9px)" }}>
              <div
                style={{
                  display:"flex", flexDirection:"column", gap:14,
                  padding:"18px", borderRadius:14, height:"100%",
                  background:HEX.surface, border:`1px solid ${HEX.border}`,
                  transition:"border-color 0.15s, background 0.15s", cursor:"pointer",
                  boxSizing:"border-box",
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor="rgba(139,92,246,0.45)"; e.currentTarget.style.background=HEX.surface2; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor=HEX.border; e.currentTarget.style.background=HEX.surface; }}
              >
                <div style={{ width:38, height:38, borderRadius:10, background:bg, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                  <Icon size={18} color={color} />
                </div>
                <div style={{ flex:1 }}>
                  <p style={{ fontSize:13, fontWeight:600, color:HEX.t1, marginBottom:4, fontFamily:ff }}>{label}</p>
                  <p style={{ fontSize:11, color:HEX.t3, lineHeight:1.6, fontFamily:ff }}>{desc}</p>
                </div>
                <ArrowRight size={13} color={HEX.t3} />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}