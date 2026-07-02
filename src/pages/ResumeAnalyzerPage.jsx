import { useState, useRef } from "react";
import {
  Upload, FileText, X, Clipboard,
  ChevronDown, ChevronUp, Wand2,
  CheckCircle2, Copy, Check, AlertCircle
} from "lucide-react";
import { useStore } from "../store/useAppStore.jsx";
import { extractResumeText, validateResumeText } from "../lib/parsePDF.js";
import { getTailoredResume, getKeywords } from "../lib/gemini.js";

const C = {
  surface:  "#0F1320", surface2: "#161C2E", surface3: "#1E2538",
  border:   "#1E2538", border2:  "#2A3148",
  t1: "#F1F4FD", t2: "#8892AA", t3: "#4A5468",
  violet: "#7C3AED", violetL: "#8B5CF6",
  green: "#10B981", amber: "#F59E0B", rose: "#F43F5E",
};

function Inp({ style, ...props }) {
  return (
    <input {...props} style={{
      width:"100%", padding:"11px 16px", borderRadius:10,
      background:C.surface2, border:`1px solid ${C.border2}`,
      color:C.t1, fontSize:13, fontFamily:"Inter,sans-serif",
      outline:"none", ...style,
    }}/>
  );
}

function Textarea({ style, ...props }) {
  return (
    <textarea {...props} style={{
      width:"100%", padding:"12px 16px", borderRadius:10,
      background:C.surface2, border:`1px solid ${C.border2}`,
      color:C.t1, fontSize:13, fontFamily:"Inter,sans-serif",
      outline:"none", resize:"vertical", ...style,
    }}/>
  );
}

function Btn({ children, onClick, loading, disabled, variant="primary", icon:Icon }) {
  const bg = variant === "primary" ? C.violet : "transparent";
  const border = variant === "ghost" ? `1px solid ${C.border2}` : "none";
  const color = C.t1;
  return (
    <button onClick={onClick} disabled={disabled||loading}
      style={{
        display:"inline-flex", alignItems:"center", gap:8,
        padding:"10px 20px", borderRadius:10, cursor:"pointer",
        background:bg, border, color, fontSize:13, fontWeight:600,
        fontFamily:"Inter,sans-serif", opacity: (disabled||loading) ? 0.45 : 1,
        transition:"opacity 0.15s",
      }}>
      {loading
        ? <span style={{ width:14, height:14, borderRadius:"50%", border:`2px solid ${C.t1}`, borderTopColor:"transparent", animation:"spin 0.8s linear infinite", display:"inline-block" }}/>
        : Icon && <Icon size={14}/>}
      {children}
    </button>
  );
}

export default function ResumePage() {
  const { resumeText, resumeFile, jobDescription, results, set, setResult } = useStore();
  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState("");
  const [tailoring, setTailoring] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error,     setError]     = useState("");
  const [jdOpen,    setJdOpen]    = useState(true);
  const [copied,    setCopied]    = useState(false);
  const fileRef = useRef(null);

  async function handleFile(file) {
    if (!file) return;
    setUploading(true); setUploadErr("");
    try {
      const text = await extractResumeText(file);
      validateResumeText(text);
      set({ resumeText: text, resumeFile: file.name });
      setResult("tailoredResume", ""); setResult("keywords", null);
    } catch (e) { setUploadErr(e.message); }
    finally { setUploading(false); }
  }

  async function handleTailor() {
    setTailoring(true); setError("");
    try { setResult("tailoredResume", await getTailoredResume({ resumeText, jobDescription })); }
    catch (e) { setError(e.message); }
    finally { setTailoring(false); }
  }

  async function handleKeywords() {
    setAnalyzing(true); setError("");
    try { setResult("keywords", await getKeywords({ resumeText, jobDescription })); }
    catch (e) { setError(e.message); }
    finally { setAnalyzing(false); }
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(results.tailoredResume);
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  }

  const canRun = resumeText && jobDescription;

  const cardStyle = {
    borderRadius:14, background:C.surface,
    border:`1px solid ${C.border}`, padding:"20px 24px",
    marginBottom:16,
  };

  return (
    <div style={{ maxWidth:900 }}>

      {/* ── Resume upload ── */}
      <div style={cardStyle}>
        <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:16 }}>
          <div style={{ width:34, height:34, borderRadius:10, background:"rgba(139,92,246,0.1)", display:"flex", alignItems:"center", justifyContent:"center" }}>
            <FileText size={17} color={C.violetL}/>
          </div>
          <div>
            <p style={{ fontSize:14, fontWeight:600, color:C.t1, fontFamily:"Inter,sans-serif" }}>Your Resume</p>
            <p style={{ fontSize:11, color:C.t3, fontFamily:"Inter,sans-serif" }}>Upload once — used across all tools</p>
          </div>
        </div>

        {!resumeText ? (
          <>
            {/* Drop zone */}
            <div
              onDrop={(e) => { e.preventDefault(); handleFile(e.dataTransfer.files[0]); }}
              onDragOver={(e) => e.preventDefault()}
              onClick={() => fileRef.current?.click()}
              style={{
                display:"flex", flexDirection:"column", alignItems:"center", gap:12,
                padding:"40px 24px", borderRadius:12,
                border:`2px dashed ${C.border2}`, background:C.surface2,
                cursor:"pointer", marginBottom:16,
              }}>
              <div style={{ width:44, height:44, borderRadius:12, background:"rgba(139,92,246,0.1)", display:"flex", alignItems:"center", justifyContent:"center" }}>
                <Upload size={20} color={C.violetL}/>
              </div>
              <div style={{ textAlign:"center" }}>
                <p style={{ fontSize:14, fontWeight:600, color:C.t1, fontFamily:"Inter,sans-serif", marginBottom:4 }}>Drop your resume here</p>
                <p style={{ fontSize:12, color:C.t3, fontFamily:"Inter,sans-serif" }}>PDF, TXT, or DOCX · or click to browse</p>
              </div>
              {uploading && <p style={{ fontSize:12, color:C.violetL, fontFamily:"Inter,sans-serif" }}>Reading file…</p>}
              {uploadErr && <p style={{ fontSize:12, color:C.rose, fontFamily:"Inter,sans-serif" }}>{uploadErr}</p>}
            </div>

            {/* Paste fallback */}
            <div>
              <p style={{ fontSize:12, color:C.t3, marginBottom:8, display:"flex", alignItems:"center", gap:6, fontFamily:"Inter,sans-serif" }}>
                <Clipboard size={12}/> Or paste resume text directly:
              </p>
              <Textarea rows={6} placeholder="Paste your resume content here…"
                onChange={(e) => set({ resumeText: e.target.value, resumeFile: "Pasted text" })}/>
            </div>
          </>
        ) : (
          <div style={{
            display:"flex", alignItems:"center", justifyContent:"space-between", gap:16,
            padding:"12px 16px", borderRadius:12,
            background:"rgba(16,185,129,0.06)", border:"1px solid rgba(16,185,129,0.2)",
          }}>
            <div style={{ display:"flex", alignItems:"center", gap:12 }}>
              <CheckCircle2 size={18} color={C.green}/>
              <div>
                <p style={{ fontSize:13, fontWeight:600, color:C.t1, fontFamily:"Inter,sans-serif" }}>{resumeFile}</p>
                <p style={{ fontSize:11, color:C.t3, fontFamily:"Inter,sans-serif" }}>{resumeText.length.toLocaleString()} characters extracted</p>
              </div>
            </div>
            <button onClick={() => { set({ resumeText:"", resumeFile:"" }); setResult("tailoredResume",""); setResult("keywords",null); }}
              style={{ background:"none", border:"none", cursor:"pointer", color:C.t3, padding:4 }}>
              <X size={16}/>
            </button>
          </div>
        )}

        <input ref={fileRef} type="file" accept=".pdf,.txt,.docx" style={{ display:"none" }}
          onChange={(e) => handleFile(e.target.files[0])}/>
      </div>

      {/* ── Job Description ── */}
      <div style={cardStyle}>
        <button onClick={() => setJdOpen(v => !v)}
          style={{ width:"100%", background:"none", border:"none", cursor:"pointer", padding:0, display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <div style={{ display:"flex", alignItems:"center", gap:12 }}>
            <div style={{ width:34, height:34, borderRadius:10, background:"rgba(56,189,248,0.1)", display:"flex", alignItems:"center", justifyContent:"center" }}>
              <Clipboard size={17} color="#38BDF8"/>
            </div>
            <div style={{ textAlign:"left" }}>
              <p style={{ fontSize:14, fontWeight:600, color:C.t1, fontFamily:"Inter,sans-serif" }}>Job Description</p>
              <p style={{ fontSize:11, color:C.t3, fontFamily:"Inter,sans-serif" }}>Paste the full JD for best results</p>
            </div>
          </div>
          {jdOpen ? <ChevronUp size={16} color={C.t3}/> : <ChevronDown size={16} color={C.t3}/>}
        </button>

        {jdOpen && (
          <div style={{ marginTop:16 }}>
            {jobDescription && (
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
                <span style={{ fontSize:11, fontWeight:600, color:C.green, display:"flex", alignItems:"center", gap:5, fontFamily:"Inter,sans-serif" }}>
                  <CheckCircle2 size={11}/> JD loaded
                </span>
                <button onClick={() => set({ jobDescription:"" })}
                  style={{ fontSize:12, color:C.t3, background:"none", border:"none", cursor:"pointer", fontFamily:"Inter,sans-serif" }}>
                  Clear
                </button>
              </div>
            )}
            <Textarea rows={8} value={jobDescription}
              onChange={(e) => set({ jobDescription: e.target.value })}
              placeholder="Paste the full job description here — title, requirements, responsibilities…"/>
          </div>
        )}
      </div>

      {/* ── Action buttons ── */}
      {resumeText && (
        <div style={{ display:"flex", flexWrap:"wrap", gap:10, marginBottom:16 }}>
          <Btn onClick={handleTailor} loading={tailoring} disabled={!canRun} icon={Wand2}>
            Tailor My Resume
          </Btn>
          <Btn onClick={handleKeywords} loading={analyzing} disabled={!canRun} variant="ghost" icon={CheckCircle2}>
            Analyze Keywords
          </Btn>
          {!canRun && (
            <span style={{ display:"flex", alignItems:"center", gap:6, fontSize:12, color:C.amber, fontFamily:"Inter,sans-serif" }}>
              <AlertCircle size={13}/> Paste a job description to unlock AI tools
            </span>
          )}
        </div>
      )}

      {error && (
        <div style={{ padding:"12px 16px", borderRadius:10, background:"rgba(244,63,94,0.06)", border:"1px solid rgba(244,63,94,0.2)", fontSize:13, color:C.rose, marginBottom:16, fontFamily:"Inter,sans-serif" }}>
          {error}
        </div>
      )}

      {/* ── Tailored resume ── */}
      {tailoring && (
        <div style={{ ...cardStyle, display:"flex", flexDirection:"column", alignItems:"center", gap:12, padding:"48px 24px" }}>
          <div style={{ display:"flex", gap:6 }}>
            {[0,0.15,0.3].map((d,i) => (
              <span key={i} style={{ width:8, height:8, borderRadius:"50%", background:C.violetL, opacity:0.7, animation:`pulse-slow 2s ${d}s ease-in-out infinite` }}/>
            ))}
          </div>
          <p style={{ fontSize:13, color:C.t2, fontFamily:"Inter,sans-serif" }}>Tailoring your resume to the job description…</p>
        </div>
      )}

      {results.tailoredResume && !tailoring && (
        <div style={cardStyle}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
            <div style={{ display:"flex", alignItems:"center", gap:10 }}>
              <div style={{ width:34, height:34, borderRadius:10, background:"rgba(139,92,246,0.1)", display:"flex", alignItems:"center", justifyContent:"center" }}>
                <Wand2 size={17} color={C.violetL}/>
              </div>
              <div>
                <p style={{ fontSize:14, fontWeight:600, color:C.t1, fontFamily:"Inter,sans-serif" }}>Tailored Resume</p>
                <p style={{ fontSize:11, color:C.t3, fontFamily:"Inter,sans-serif" }}>Rewritten to match the job description</p>
              </div>
            </div>
            <button onClick={handleCopy}
              style={{ display:"flex", alignItems:"center", gap:6, padding:"7px 14px", borderRadius:8, background:C.surface2, border:`1px solid ${C.border2}`, cursor:"pointer", fontSize:12, color:C.t2, fontFamily:"Inter,sans-serif" }}>
              {copied ? <Check size={13} color={C.green}/> : <Copy size={13}/>}
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>
          <pre style={{ whiteSpace:"pre-wrap", fontSize:12, lineHeight:1.7, color:C.t2, background:C.surface2, borderRadius:10, padding:16, maxHeight:480, overflowY:"auto", fontFamily:"JetBrains Mono,monospace" }}>
            {results.tailoredResume}
          </pre>
        </div>
      )}

      {/* ── Keywords ── */}
      {analyzing && (
        <div style={{ ...cardStyle, display:"flex", flexDirection:"column", alignItems:"center", gap:12, padding:"48px 24px" }}>
          <div style={{ display:"flex", gap:6 }}>
            {[0,0.15,0.3].map((d,i) => (
              <span key={i} style={{ width:8, height:8, borderRadius:"50%", background:C.violetL, opacity:0.7, animation:`pulse-slow 2s ${d}s ease-in-out infinite` }}/>
            ))}
          </div>
          <p style={{ fontSize:13, color:C.t2, fontFamily:"Inter,sans-serif" }}>Analyzing ATS keywords…</p>
        </div>
      )}

      {results.keywords && !analyzing && (
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(260px, 1fr))", gap:14 }}>
          <div style={{ ...cardStyle, marginBottom:0 }}>
            <p style={{ fontSize:13, fontWeight:600, color:C.green, marginBottom:12, fontFamily:"Inter,sans-serif" }}>✅ Keywords Found</p>
            <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
              {results.keywords.present?.length
                ? results.keywords.present.map((k,i) => <KwBadge key={i} label={k} color={C.green} bg="rgba(16,185,129,0.08)" border="rgba(16,185,129,0.2)"/>)
                : <p style={{ fontSize:12, color:C.t3, fontFamily:"Inter,sans-serif" }}>No matching keywords found</p>}
            </div>
          </div>
          <div style={{ ...cardStyle, marginBottom:0 }}>
            <p style={{ fontSize:13, fontWeight:600, color:C.rose, marginBottom:12, fontFamily:"Inter,sans-serif" }}>❌ Missing Keywords</p>
            <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
              {results.keywords.missing?.length
                ? results.keywords.missing.map((k,i) => <KwBadge key={i} label={k} color={C.rose} bg="rgba(244,63,94,0.08)" border="rgba(244,63,94,0.2)"/>)
                : <p style={{ fontSize:12, color:C.t3, fontFamily:"Inter,sans-serif" }}>No missing keywords — great match!</p>}
            </div>
          </div>
          <div style={{ ...cardStyle, marginBottom:0 }}>
            <p style={{ fontSize:13, fontWeight:600, color:C.amber, marginBottom:12, fontFamily:"Inter,sans-serif" }}>💡 Suggestions</p>
            {results.keywords.suggestions?.length
              ? results.keywords.suggestions.map((s,i) => (
                  <p key={i} style={{ fontSize:12, color:C.t2, lineHeight:1.6, fontFamily:"Inter,sans-serif", paddingBottom:8, borderBottom: i < results.keywords.suggestions.length-1 ? `1px solid ${C.border}` : "none", marginBottom:8 }}>{s}</p>
                ))
              : <p style={{ fontSize:12, color:C.t3, fontFamily:"Inter,sans-serif" }}>No suggestions</p>}
          </div>
        </div>
      )}
    </div>
  );
}

function KwBadge({ label, color, bg, border }) {
  return (
    <span style={{ fontSize:11, fontWeight:600, padding:"3px 10px", borderRadius:99, color, background:bg, border:`1px solid ${border}`, fontFamily:"Inter,sans-serif" }}>
      {label}
    </span>
  );
}