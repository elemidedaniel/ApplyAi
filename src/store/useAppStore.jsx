import { useState, useEffect, createContext, useContext } from "react";

const DEFAULT = {
  resumeText: "", resumeFile: "", jobDescription: "",
  results: {
    matchScore: null, tailoredResume: "", coverLetter: "",
    keywords: null, interviewQuestions: [], linkedInHeadline: "",
    linkedInSummary: "", salaryEstimate: null, skillGap: null,
    followUpEmail: "", redFlags: null, tone: null,
  },
  tracker: [],
};

const Ctx = createContext(null);

function load() {
  try { const r = localStorage.getItem("applyai"); return r ? { ...DEFAULT, ...JSON.parse(r) } : DEFAULT; }
  catch { return DEFAULT; }
}

export function StoreProvider({ children }) {
  const [s, setS] = useState(load);
  useEffect(() => { try { localStorage.setItem("applyai", JSON.stringify(s)); } catch {} }, [s]);

  const set = (patch) => setS((p) => ({ ...p, ...patch }));
  const setResult = (key, val) => setS((p) => ({ ...p, results: { ...p.results, [key]: val } }));
  const addJob = (job) => setS((p) => ({ ...p, tracker: [{ id: Date.now().toString(), date: new Date().toISOString(), status: "Saved", ...job }, ...p.tracker] }));
  const updateJob = (id, patch) => setS((p) => ({ ...p, tracker: p.tracker.map((j) => j.id === id ? { ...j, ...patch } : j) }));
  const deleteJob = (id) => setS((p) => ({ ...p, tracker: p.tracker.filter((j) => j.id !== id) }));
  const clearResults = () => setS((p) => ({ ...p, results: DEFAULT.results }));

  return <Ctx.Provider value={{ ...s, set, setResult, addJob, updateJob, deleteJob, clearResults }}>{children}</Ctx.Provider>;
}

export const useStore = () => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStore must be inside StoreProvider");
  return ctx;
};