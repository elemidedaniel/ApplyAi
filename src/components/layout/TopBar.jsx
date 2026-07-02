import { useState } from "react";
import { useLocation } from "react-router-dom";
import { Menu, Zap } from "lucide-react";
import MobileNav from "./MobileNav.jsx";

const TITLES = {
  "/":             "Dashboard",
  "/resume":       "Resume Analyzer",
  "/match":        "Match Score",
  "/cover-letter": "Cover Letter",
  "/interview":    "Interview Prep",
  "/linkedin":     "LinkedIn",
  "/salary":       "Salary Estimate",
  "/skill-gap":    "Skill Gap",
  "/tracker":      "Job Tracker",
};

const SUBS = {
  "/":             "Your job search overview",
  "/resume":       "Tailor your resume to any role",
  "/match":        "See how well you fit the job",
  "/cover-letter": "Generate a compelling cover letter",
  "/interview":    "Practice likely interview questions",
  "/linkedin":     "Rewrite your LinkedIn profile",
  "/salary":       "Know your market value",
  "/skill-gap":    "Identify and close skill gaps",
  "/tracker":      "Manage your applications",
};

export default function TopBar() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  return (
    <>
      <header id="app-topbar">
        {/* Mobile: hamburger + logo */}
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <button onClick={() => setOpen(true)}
            style={{ background:"none", border:"none", cursor:"pointer", color:"#8892AA", display:"flex", padding:4 }}
            className="mobile-only">
            <Menu size={20} />
          </button>

          {/* Mobile logo */}
          <div style={{ display:"flex", alignItems:"center", gap:8 }} className="mobile-only">
            <div style={{ width:28, height:28, borderRadius:7, background:"#7C3AED", display:"flex", alignItems:"center", justifyContent:"center" }}>
              <Zap size={13} color="#fff" />
            </div>
            <span style={{ fontSize:14, fontWeight:700, color:"#F1F4FD", fontFamily:"Inter,sans-serif" }}>
              Apply<span style={{ color:"#8B5CF6" }}>AI</span>
            </span>
          </div>

          {/* Desktop: page title */}
          <div className="desktop-only">
            <p style={{ fontSize:15, fontWeight:600, color:"#F1F4FD", fontFamily:"Inter,sans-serif", lineHeight:1.2 }}>
              {TITLES[pathname] || "ApplyAI"}
            </p>
            <p style={{ fontSize:11, color:"#4A5468", fontFamily:"Inter,sans-serif", marginTop:1 }}>
              {SUBS[pathname] || ""}
            </p>
          </div>
        </div>

        {/* Right: status badge */}
        <span style={{
          display:"inline-flex", alignItems:"center", gap:6,
          padding:"5px 12px", borderRadius:99,
          background:"rgba(16,185,129,0.1)",
          border:"1px solid rgba(16,185,129,0.2)",
          fontSize:11, fontWeight:600, color:"#10B981",
          fontFamily:"Inter,sans-serif",
        }}>
          <span style={{
            width:6, height:6, borderRadius:"50%", background:"#10B981",
            animation:"pulse-slow 2s ease-in-out infinite",
          }}/>
          Gemini Ready
        </span>
      </header>

      {open && <MobileNav onClose={() => setOpen(false)} />}

      <style>{`
        .mobile-only  { display:flex; }
        .desktop-only { display:none; }
        @media (min-width: 1024px) {
          .mobile-only  { display:none !important; }
          .desktop-only { display:block !important; }
        }
        @keyframes pulse-slow {
          0%,100% { opacity:1; }
          50%      { opacity:0.4; }
        }
      `}</style>
    </>
  );
}