import { useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, Check, Copy } from "lucide-react";
import { useStore } from "../store/useAppStore.jsx";

export function PageHead({ title, children }) {
  return (
    <header className="page-head">
      <h1>{title}</h1>
      {children && <p>{children}</p>}
    </header>
  );
}

export function RunButton({ onClick, loading, disabled, busyLabel, icon: Icon, children, variant = "primary" }) {
  return (
    <button type="button" className={`btn ${variant === "primary" ? "btn-primary" : ""}`} onClick={onClick} disabled={disabled || loading} aria-busy={loading}>
      {loading ? <span className="spinner" aria-hidden="true" /> : Icon && <Icon size={17} aria-hidden="true" />}
      {loading ? busyLabel : children}
    </button>
  );
}

/** Tells the person which input is still missing, with one tap to add it. */
export function NeedsInputs() {
  const { resumeText, jobDescription } = useStore();
  if (resumeText && jobDescription) return null;
  const missing = !resumeText && !jobDescription ? "your resume and the job post" : !resumeText ? "your resume" : "the job post";
  return (
    <div className="notice notice-warn">
      <AlertCircle size={17} aria-hidden="true" />
      <p>Add {missing} to use this tool. <Link to="/" className="font-semibold text-current underline">Add it now</Link></p>
    </div>
  );
}

export function ErrorNote({ message }) {
  if (!message) return null;
  return (
    <div className="notice notice-bad" role="alert">
      <AlertCircle size={17} aria-hidden="true" />
      <p>{message}</p>
    </div>
  );
}

export function Working({ label }) {
  return (
    <div className="paper working" role="status">
      <p className="font-semibold">{label}</p>
      {[92, 100, 76, 88].map((w, i) => <i key={i} style={{ width: `${w}%` }} />)}
    </div>
  );
}

export function CopyButton({ text, label = "Copy" }) {
  const [state, setState] = useState("idle");
  async function copy() {
    try { await navigator.clipboard.writeText(text); setState("done"); }
    catch { setState("failed"); }
    setTimeout(() => setState("idle"), 2000);
  }
  return (
    <button type="button" className="btn btn-sm" onClick={copy}>
      {state === "done" ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
      <span aria-live="polite">{state === "done" ? "Copied" : state === "failed" ? "Copy failed" : label}</span>
    </button>
  );
}
