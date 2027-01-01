import { useState } from "react";
import { Link } from "react-router-dom";
import { Target } from "lucide-react";
import { useStore } from "../store/useAppStore.jsx";
import { PageHead, RunButton, ErrorNote, Working } from "../components/ui.jsx";
import { JobInput } from "../components/Documents.jsx";
import Fit from "../components/Fit.jsx";
import { analyse, analysisKey, remember } from "../lib/tailor.js";
import { hasContent } from "../lib/profile.js";

export default function MatchPage() {
  const { profile, jobDescription, analyses, set, setResult } = useStore();
  const [loading, setLoading] = useState(false);
  const [wait, setWait] = useState(0);
  const [error, setError] = useState("");
  const usable = hasContent(profile);
  const ready = jobDescription.trim().length > 80;
  const analysis = usable && ready ? analyses[analysisKey(profile, jobDescription)] : null;

  async function run() {
    setLoading(true); setError("");
    try {
      const found = await analyse(profile, jobDescription, analyses, setWait);
      set({ analyses: remember(analyses, found) });
      setResult("matchScore", { score: found.score });
    } catch (e) { setError(e.message); }
    setLoading(false); setWait(0);
  }

  return (
    <div className="stack">
      <PageHead title="Match score">How your saved profile covers this job, with the evidence for each point.</PageHead>
      {!usable && <p className="notice notice-warn">Add your experience in <Link to="/profile">My profile</Link> first.</p>}
      <JobInput />
      {!analysis && (
        <div className="actions">
          <RunButton onClick={run} loading={loading} disabled={!usable || !ready} busyLabel="Reading…" icon={Target}>Score this job</RunButton>
        </div>
      )}
      <ErrorNote message={error} />
      {loading && <Working label={wait ? `Free AI limit: continuing in ${wait}s` : "Reading your profile against the job post"} />}
      {analysis && (
        <>
          <Fit analysis={analysis} jd={jobDescription} />
          <Link to="/resume" className="btn btn-primary self-start">Write a CV for this job</Link>
        </>
      )}
    </div>
  );
}
