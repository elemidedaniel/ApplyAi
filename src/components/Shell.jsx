import { useEffect, useRef } from "react";
import { NavLink, Link, useLocation } from "react-router-dom";
import { Home, FileText, Briefcase, Kanban, Menu, X } from "lucide-react";
import { NAV_GROUPS, PAGES } from "./pages.js";

const TABS = ["/", "/jobs", "/resume", "/tracker"];
const TAB_ICONS = { "/": Home, "/jobs": Briefcase, "/resume": FileText, "/tracker": Kanban };
const TAB_LABELS = { "/": "Home", "/jobs": "Jobs", "/resume": "CV", "/tracker": "Tracker" };

function Brand() {
  return <Link to="/" className="brand">Apply<mark>AI</mark></Link>;
}

function NavList({ onPick }) {
  return NAV_GROUPS.map((group) => (
    <div className="nav-group" key={group.title}>
      <p className="nav-title">{group.title}</p>
      {group.paths.map((path) => {
        const { label, icon: Icon } = PAGES[path];
        return (
          <NavLink key={path} to={path} end className="nav-link" onClick={onPick}>
            <Icon size={17} aria-hidden="true" /> {label}
          </NavLink>
        );
      })}
    </div>
  ));
}

export default function Shell({ children }) {
  const { pathname } = useLocation();
  const sheet = useRef(null);
  const close = () => sheet.current?.close();

  // Each page starts at the top, with a title that names it.
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = pathname === "/" ? "ApplyAI: your job application copilot" : `${PAGES[pathname]?.label ?? "Page"} · ApplyAI`;
  }, [pathname]);

  const inMore = !TABS.includes(pathname);

  return (
    <div className="shell">
      <a className="skip" href="#main">Skip to content</a>

      <aside className="side">
        <div className="px-3 pb-6"><Brand /></div>
        <nav aria-label="Main"><NavList /></nav>
        <p className="muted mt-auto px-3 pt-6 text-xs">
          Saved in this browser. When you run a tool, your experience and the job post are sent to Groq to write the result.
        </p>
      </aside>

      <header className="topbar">
        <Brand />
        <span className="small muted font-semibold">{pathname !== "/" && PAGES[pathname]?.label}</span>
      </header>

      <main id="main" className="content">{children}</main>

      <nav className="tabbar" aria-label="Main">
        {TABS.map((path) => {
          const Icon = TAB_ICONS[path];
          return (
            <NavLink key={path} to={path} end className="tab">
              <Icon size={20} aria-hidden="true" /> {TAB_LABELS[path]}
            </NavLink>
          );
        })}
        <button type="button" className="tab" data-active={inMore} aria-haspopup="dialog" onClick={() => sheet.current?.showModal()}>
          <Menu size={20} aria-hidden="true" /> More
        </button>
      </nav>

      {/* A native dialog: focus is trapped and Escape closes it. */}
      <dialog ref={sheet} className="sheet" aria-label="All pages" onClick={(e) => e.target === sheet.current && close()}>
        <div className="flex justify-end">
          <button type="button" className="btn btn-icon" aria-label="Close menu" onClick={close}><X size={20} /></button>
        </div>
        <nav aria-label="All pages"><NavList onPick={close} /></nav>
        <p className="muted px-3 pt-4 text-xs">
          Saved in this browser. When you run a tool, your experience and the job post are sent to Groq to write the result.
        </p>
      </dialog>
    </div>
  );
}
