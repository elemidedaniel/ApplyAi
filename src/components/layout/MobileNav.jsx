import { NavLink } from "react-router-dom";
import { X, Zap, LayoutDashboard, FileText, Target, Mail, MessageSquare, Link2, DollarSign, LayoutGrid, TrendingUp } from "lucide-react";

const NAV = [
  { label:"Dashboard",       to:"/",             icon:LayoutDashboard },
  { label:"Resume Analyzer", to:"/resume",        icon:FileText        },
  { label:"Match Score",     to:"/match",         icon:Target          },
  { label:"Cover Letter",    to:"/cover-letter",  icon:Mail            },
  { label:"Interview Prep",  to:"/interview",     icon:MessageSquare   },
  { label:"LinkedIn",        to:"/linkedin",      icon:Link2           },
  { label:"Salary Estimate", to:"/salary",        icon:DollarSign      },
  { label:"Skill Gap",       to:"/skill-gap",     icon:TrendingUp      },
  { label:"Job Tracker",     to:"/tracker",       icon:LayoutGrid      },
];

export default function MobileNav({ onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative flex w-64 flex-col bg-surface border-r border-border">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet text-white">
              <Zap size={15} />
            </div>
            <span className="font-bold text-text-1">Apply<span className="text-violet-light">AI</span></span>
          </div>
          <button onClick={onClose} className="text-text-2 hover:text-text-1"><X size={18} /></button>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 py-4 flex flex-col gap-0.5">
          {NAV.map(({ label, to, icon: Icon }) => (
            <NavLink key={to} to={to} end={to==="/"} onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors ${
                  isActive ? "bg-violet/10 text-violet-light" : "text-text-2 hover:bg-surface-3 hover:text-text-1"
                }`
              }>
              <Icon size={16} />{label}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}