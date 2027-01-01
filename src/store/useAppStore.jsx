import { useState, useEffect, createContext, useContext } from "react";
import { EMPTY_PROFILE, asText, hasContent } from "../lib/profile.js";

const DEFAULT = {
  resumeText: "", resumeFile: "", jobDescription: "",
  results: {
    matchScore: null, tailoredResume: "", coverLetter: "",
    keywords: null, interviewQuestions: [], linkedInHeadline: "",
    linkedInSummary: "", salaryEstimate: null, skillGap: null,
    followUpEmail: "", redFlags: null, tone: null,
  },
  tracker: [],
  profile: EMPTY_PROFILE,
  cv: null,
  jobs: null,
  startups: null,
  startupAreas: "AI, developer tools, testing, small business, fintech",
  analyses: {},
  cvColour: "",
  outreach: {},
};

const Ctx = createContext(null);

function load() {
  try {
    const r = localStorage.getItem("applyai");
    if (!r) return DEFAULT;
    const saved = JSON.parse(r);
    // Fields added in newer versions get their defaults.
    return { ...DEFAULT, ...saved, profile: { ...EMPTY_PROFILE, ...saved.profile } };
  }
  catch { return DEFAULT; }
}

export function StoreProvider({ children }) {
  const [s, setS] = useState(load);
  useEffect(() => { try { localStorage.setItem("applyai", JSON.stringify(s)); } catch {} }, [s]);

  const set = (patch) => setS((p) => ({ ...p, ...patch }));
  const setResult = (key, val) => setS((p) => ({ ...p, results: { ...p.results, [key]: val } }));
  const setProfile = (fn) => setS((p) => ({ ...p, profile: typeof fn === "function" ? fn(p.profile) : fn }));
  // Every tool reads your saved profile; a pasted resume is only the fallback.
  const resumeText = hasContent(s.profile) ? asText(s.profile) : s.resumeText;
  const addJob = (job) => setS((p) => ({ ...p, tracker: [{ id: Date.now().toString(), date: new Date().toISOString(), status: "Saved", ...job }, ...p.tracker] }));
  const updateJob = (id, patch) => setS((p) => ({ ...p, tracker: p.tracker.map((j) => j.id === id ? { ...j, ...patch } : j) }));
  const deleteJob = (id) => setS((p) => ({ ...p, tracker: p.tracker.filter((j) => j.id !== id) }));
  const clearResults = () => setS((p) => ({ ...p, results: DEFAULT.results }));

  return <Ctx.Provider value={{ ...s, resumeText, setProfile, set, setResult, addJob, updateJob, deleteJob, clearResults }}>{children}</Ctx.Provider>;
}

export const useStore = () => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStore must be inside StoreProvider");
  return ctx;
};