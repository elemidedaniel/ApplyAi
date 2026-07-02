import { NavLink } from "react-router-dom";
import {
  LayoutDashboard, FileText, Target, Mail, MessageSquare,
  Link2, DollarSign, LayoutGrid, TrendingUp, Zap
} from "lucide-react";

const NAV = [
  { label:"Dashboard",      to:"/",            icon:LayoutDashboard },
  { label:"Resume Analyzer",to:"/resume",       icon:FileText        },
  { label:"Match Score",    to:"/match",        icon:Target          },
  { label:"Cover Letter",   to:"/cover-letter", icon:Mail            },
  { label:"Interview Prep", to:"/interview",    icon:MessageSquare   },
  { label:"LinkedIn",       to:"/linkedin",     icon:Link2           },
  { label:"Salary Estimate",to:"/salary",       icon:DollarSign      },
  { label:"Skill Gap",      to:"/skill-gap",    icon:TrendingUp      },
  { label:"Job Tracker",    to:"/tracker",      icon:LayoutGrid      },
];

const S = {
  logo: {
    display:"flex", alignItems:"center", gap:10,
    padding:"18px 16px 16px",
    borderBottom:"1px solid #1E2538",
    flexShrink:0,
  },
  logoIcon: {
    width:32, height:32, borderRadius:8, flexShrink:0,
    background:"#7C3AED",
    display:"flex", alignItems:"center", justifyContent:"center",
  },
  logoText: {
    fontSize:15, fontWeight:700, color:"#F1F4FD",
    letterSpacing:-0.3, fontFamily:"Inter,sans-serif",
  },
  nav: {
    flex:1, overflowY:"auto",
    padding:"10px 8px",
    display:"flex", flexDirection:"column", gap:2,
  },
  foot: {
    padding:"12px 14px",
    borderTop:"1px solid #1E2538", flexShrink:0,
  },
};

export default function Sidebar() {
  return (
    <aside id="app-sidebar">
      {/* Logo */}
      <div style={S.logo}>
        <div style={S.logoIcon}>
          <Zap size={15} color="#fff" />
        </div>
        <span style={S.logoText}>
          Apply<span style={{ color:"#8B5CF6" }}>AI</span>
        </span>
      </div>

      {/* Nav links */}
      <nav style={S.nav}>
        {NAV.map(({ label, to, icon:Icon }) => (
          <NavLink key={to} to={to} end={to==="/"}
            style={({ isActive }) => ({
              display:"flex", alignItems:"center", gap:10,
              padding:"9px 12px", borderRadius:10, textDecoration:"none",
              fontSize:13, fontWeight: isActive ? 600 : 400,
              color:      isActive ? "#8B5CF6" : "#8892AA",
              background: isActive ? "rgba(124,58,237,0.1)" : "transparent",
              border:     isActive ? "1px solid rgba(124,58,237,0.2)" : "1px solid transparent",
              transition:"all 0.12s ease",
              fontFamily:"Inter,sans-serif",
            })}>
            <Icon size={15} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div style={S.foot}>
        <p style={{ fontSize:10, color:"#4A5468", lineHeight:1.7, fontFamily:"Inter,sans-serif" }}>
          Powered by Google Gemini.<br />Your data stays on your device.
        </p>
      </div>
    </aside>
  );
}