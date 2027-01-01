import { Link } from "react-router-dom";
import { ChevronRight, Check } from "lucide-react";
import { useStore } from "../store/useAppStore.jsx";
import { ResumeInput, JobInput } from "../components/Documents.jsx";
import { PAGES } from "../components/pages.js";
import { PageHead } from "../components/ui.jsx";
import { STATUS_TAG } from "./TrackerStatus.js";

const TOOLS = ["/profile", "/jobs", "/resume", "/match", "/skill-gap", "/cover-letter", "/linkedin", "/interview", "/salary"];

function isDone(value) {
  if (Array.isArray(value)) return value.length > 0;
  return Boolean(value);
}

export default function DashboardPage() {
  const { resumeText, jobDescription, results, tracker, cv } = useStore();
  const ready = Boolean(resumeText && jobDescription);
  const score = results.matchScore?.score;

  return (
    <div className="stack" style={{ gap: "1.5rem" }}>
      <PageHead title={ready ? "Your application is ready to work on" : "Start with your resume and the job"}>
        {ready
          ? "Pick a tool below. Each one reads these two documents."
          : "Add both once. Every tool compares one against the other."}
      </PageHead>

      <div className="pair">
        <ResumeInput />
        <JobInput />
      </div>

      <div className="split">
        <section className="paper" aria-labelledby="tools-title">
          <div className="paper-head">
            <h2 id="tools-title">Tools</h2>
            {score != null && <Link to="/match" className="tag tag-pen">Match score {score} of 100</Link>}
          </div>
          <ul className="list">
            {TOOLS.map((path) => {
              const { label, does, icon: Icon, result } = PAGES[path];
              return (
                <li key={path} style={{ padding: 0 }}>
                  <Link to={path} className="row-link">
                    <Icon size={19} aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <strong className="block">{label}</strong>
                      <span className="small muted block">{does}</span>
                    </span>
                    {(isDone(results[result]) || (path === "/resume" && cv)) && <span className="tag tag-good"><Check size={12} aria-hidden="true" />Done</span>}
                    <ChevronRight size={17} aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="paper" aria-labelledby="jobs-title">
          <div className="paper-head">
            <h2 id="jobs-title">Recent applications</h2>
            <Link to="/tracker" className="small font-semibold">{tracker.length ? `See all ${tracker.length}` : "Add one"}</Link>
          </div>
          {tracker.length === 0 ? (
            <p className="muted small">Keep a list of where you applied and what happens next.</p>
          ) : (
            <ul className="list">
              {tracker.slice(0, 4).map((job) => (
                <li key={job.id} className="flex items-center justify-between gap-3">
                  <span className="min-w-0">
                    <strong className="block truncate">{job.role || "Untitled role"}</strong>
                    <span className="small muted block truncate">{job.company || "Unknown company"}</span>
                  </span>
                  <span className={`tag ${STATUS_TAG[job.status] ?? ""}`}>{job.status}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
