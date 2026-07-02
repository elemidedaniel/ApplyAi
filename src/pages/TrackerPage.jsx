import { useState } from "react";
import {
  LayoutGrid, Plus, Trash2, ExternalLink, Edit3,
  Check, X, Calendar, Building2, Briefcase, Link,
  ChevronDown, BarChart2
} from "lucide-react";
import { useStore } from "../store/useAppStore.jsx";

const C = {
  surface:"#0F1320", surface2:"#161C2E", surface3:"#1E2538",
  border:"#1E2538", border2:"#2A3148",
  t1:"#F1F4FD", t2:"#8892AA", t3:"#4A5468",
  violet:"#7C3AED", violetL:"#8B5CF6",
  green:"#10B981", amber:"#F59E0B", rose:"#F43F5E", sky:"#38BDF8",
};

const card = { borderRadius:14, background:C.surface, border:`1px solid ${C.border}`, padding:"20px 24px", marginBottom:16 };

const STATUSES = ["Saved", "Applied", "Interview", "Offer", "Rejected"];

const STATUS_STYLE = {
  Saved:     { color:C.t2,     bg:"rgba(74,84,104,0.2)",   border:"rgba(74,84,104,0.3)"    },
  Applied:   { color:C.sky,    bg:"rgba(56,189,248,0.1)",  border:"rgba(56,189,248,0.25)"  },
  Interview: { color:C.amber,  bg:"rgba(245,158,11,0.1)",  border:"rgba(245,158,11,0.25)"  },
  Offer:     { color:C.green,  bg:"rgba(16,185,129,0.1)",  border:"rgba(16,185,129,0.25)"  },
  Rejected:  { color:C.rose,   bg:"rgba(244,63,94,0.1)",   border:"rgba(244,63,94,0.25)"   },
};

const EMPTY_FORM = { company:"", role:"", url:"", status:"Saved", notes:"" };

function StatusBadge({ status }) {
  const s = STATUS_STYLE[status] || STATUS_STYLE.Saved;
  return (
    <span style={{ padding:"3px 10px", borderRadius:99, fontSize:11, fontWeight:600, color:s.color, background:s.bg, border:`1px solid ${s.border}`, fontFamily:"Inter,sans-serif", whiteSpace:"nowrap" }}>
      {status}
    </span>
  );
}

function Input({ label, value, onChange, placeholder, type="text" }) {
  return (
    <div style={{ marginBottom:14 }}>
      {label && <p style={{ fontSize:11, fontWeight:600, color:C.t3, fontFamily:"Inter,sans-serif", marginBottom:6, textTransform:"uppercase", letterSpacing:"0.06em" }}>{label}</p>}
      <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        style={{ width:"100%", padding:"10px 14px", borderRadius:10, background:C.surface2, border:`1px solid ${C.border2}`, color:C.t1, fontSize:13, fontFamily:"Inter,sans-serif", outline:"none" }}/>
    </div>
  );
}

export default function TrackerPage() {
  const { tracker, addJob, updateJob, deleteJob } = useStore();
  const [showForm,   setShowForm]   = useState(false);
  const [form,       setForm]       = useState(EMPTY_FORM);
  const [editId,     setEditId]     = useState(null);
  const [filter,     setFilter]     = useState("All");
  const [expandedId, setExpandedId] = useState(null);

  function setField(k, v) { setForm(f => ({ ...f, [k]: v })); }

  function handleSubmit() {
    if (!form.company.trim() && !form.role.trim()) return;
    if (editId) {
      updateJob(editId, form);
      setEditId(null);
    } else {
      addJob(form);
    }
    setForm(EMPTY_FORM);
    setShowForm(false);
  }

  function handleEdit(job) {
    setForm({ company:job.company||"", role:job.role||"", url:job.url||"", status:job.status||"Saved", notes:job.notes||"" });
    setEditId(job.id);
    setShowForm(true);
    window.scrollTo({ top:0, behavior:"smooth" });
  }

  function handleCancel() {
    setForm(EMPTY_FORM);
    setEditId(null);
    setShowForm(false);
  }

  const filtered = filter === "All" ? tracker : tracker.filter(j => j.status === filter);

  // Stats
  const counts = STATUSES.reduce((acc, s) => {
    acc[s] = tracker.filter(j => j.status === s).length;
    return acc;
  }, {});

  return (
    <div style={{ maxWidth:960 }}>

      {/* ── Header ── */}
      <div style={{ ...card, display:"flex", alignItems:"center", justifyContent:"space-between", flexWrap:"wrap", gap:16 }}>
        <div>
          <p style={{ fontSize:14, fontWeight:600, color:C.t1, fontFamily:"Inter,sans-serif", marginBottom:4 }}>Job Application Tracker</p>
          <p style={{ fontSize:12, color:C.t3, fontFamily:"Inter,sans-serif" }}>
            {tracker.length === 0 ? "Track every application in one place" : `${tracker.length} application${tracker.length !== 1 ? "s" : ""} tracked`}
          </p>
        </div>
        <button onClick={() => { setShowForm(v => !v); setEditId(null); setForm(EMPTY_FORM); }}
          style={{ display:"inline-flex", alignItems:"center", gap:8, padding:"11px 20px", borderRadius:10, border:"none", background:C.violet, color:C.t1, cursor:"pointer", fontSize:13, fontWeight:600, fontFamily:"Inter,sans-serif" }}>
          {showForm && !editId ? <X size={14}/> : <Plus size={14}/>}
          {showForm && !editId ? "Cancel" : "Add Application"}
        </button>
      </div>

      {/* ── Add / Edit form ── */}
      {showForm && (
        <div style={{ ...card, border:"1px solid rgba(139,92,246,0.3)", background:"#0F1320" }}>
          <p style={{ fontSize:13, fontWeight:600, color:C.t1, fontFamily:"Inter,sans-serif", marginBottom:18 }}>
            {editId ? "Edit Application" : "New Application"}
          </p>

          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(240px, 1fr))", gap:"0 20px" }}>
            <Input label="Company" value={form.company} onChange={v => setField("company",v)} placeholder="Google, Meta, Acme…"/>
            <Input label="Role / Job Title" value={form.role} onChange={v => setField("role",v)} placeholder="Senior Frontend Engineer"/>
            <Input label="Job URL (optional)" value={form.url} onChange={v => setField("url",v)} placeholder="https://…"/>

            <div style={{ marginBottom:14 }}>
              <p style={{ fontSize:11, fontWeight:600, color:C.t3, fontFamily:"Inter,sans-serif", marginBottom:6, textTransform:"uppercase", letterSpacing:"0.06em" }}>Status</p>
              <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                {STATUSES.map(s => {
                  const active = form.status === s;
                  const st = STATUS_STYLE[s];
                  return (
                    <button key={s} onClick={() => setField("status", s)}
                      style={{ padding:"5px 14px", borderRadius:99, fontSize:12, fontWeight:600, cursor:"pointer", fontFamily:"Inter,sans-serif", transition:"all 0.12s", color: active ? st.color : C.t3, background: active ? st.bg : "transparent", border: active ? `1px solid ${st.border}` : `1px solid ${C.border2}` }}>
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div style={{ marginBottom:18 }}>
            <p style={{ fontSize:11, fontWeight:600, color:C.t3, fontFamily:"Inter,sans-serif", marginBottom:6, textTransform:"uppercase", letterSpacing:"0.06em" }}>Notes (optional)</p>
            <textarea value={form.notes} onChange={e => setField("notes", e.target.value)}
              rows={3} placeholder="Recruiter name, interview date, salary discussed…"
              style={{ width:"100%", padding:"10px 14px", borderRadius:10, background:C.surface2, border:`1px solid ${C.border2}`, color:C.t1, fontSize:13, fontFamily:"Inter,sans-serif", outline:"none", resize:"vertical" }}/>
          </div>

          <div style={{ display:"flex", gap:10 }}>
            <button onClick={handleSubmit}
              style={{ display:"inline-flex", alignItems:"center", gap:7, padding:"10px 22px", borderRadius:10, border:"none", background:C.violet, color:C.t1, cursor:"pointer", fontSize:13, fontWeight:600, fontFamily:"Inter,sans-serif" }}>
              <Check size={14}/> {editId ? "Save Changes" : "Add Application"}
            </button>
            <button onClick={handleCancel}
              style={{ padding:"10px 18px", borderRadius:10, background:"transparent", border:`1px solid ${C.border2}`, color:C.t2, cursor:"pointer", fontSize:13, fontFamily:"Inter,sans-serif" }}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* ── Stats strip ── */}
      {tracker.length > 0 && (
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(120px, 1fr))", gap:10, marginBottom:16 }}>
          {STATUSES.map(s => {
            const st = STATUS_STYLE[s];
            return (
              <div key={s} style={{ padding:"12px 14px", borderRadius:12, background:C.surface, border:`1px solid ${C.border}`, textAlign:"center" }}>
                <p style={{ fontSize:22, fontWeight:800, color:st.color, fontFamily:"JetBrains Mono,monospace", lineHeight:1, marginBottom:4 }}>{counts[s]}</p>
                <p style={{ fontSize:11, color:C.t3, fontFamily:"Inter,sans-serif" }}>{s}</p>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Filter tabs ── */}
      {tracker.length > 0 && (
        <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginBottom:16 }}>
          {["All", ...STATUSES].map(f => {
            const active = filter === f;
            const st = STATUS_STYLE[f] || {};
            return (
              <button key={f} onClick={() => setFilter(f)}
                style={{ padding:"6px 14px", borderRadius:99, fontSize:12, fontWeight:600, cursor:"pointer", fontFamily:"Inter,sans-serif", transition:"all 0.12s", color: active ? (st.color||C.t1) : C.t3, background: active ? (st.bg||"rgba(139,92,246,0.1)") : "transparent", border: active ? `1px solid ${st.border||"rgba(139,92,246,0.3)"}` : `1px solid ${C.border2}` }}>
                {f} {f !== "All" && `(${counts[f]})`}
              </button>
            );
          })}
        </div>
      )}

      {/* ── Jobs list ── */}
      {filtered.length === 0 ? (
        <div style={{ ...card, display:"flex", flexDirection:"column", alignItems:"center", gap:12, padding:"60px 24px", textAlign:"center" }}>
          <LayoutGrid size={28} color={C.t3}/>
          <p style={{ fontSize:14, fontWeight:600, color:C.t1, fontFamily:"Inter,sans-serif" }}>
            {tracker.length === 0 ? "No applications yet" : `No ${filter} applications`}
          </p>
          <p style={{ fontSize:12, color:C.t3, fontFamily:"Inter,sans-serif" }}>
            {tracker.length === 0 ? "Hit 'Add Application' to start tracking your job search." : "Try a different filter above."}
          </p>
        </div>
      ) : (
        <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
          {filtered.map((job) => {
            const st = STATUS_STYLE[job.status] || STATUS_STYLE.Saved;
            const isExpanded = expandedId === job.id;
            return (
              <div key={job.id} style={{ borderRadius:14, background:C.surface, border:`1px solid ${C.border}`, overflow:"hidden" }}>

                {/* Main row */}
                <div style={{ display:"flex", alignItems:"center", gap:16, padding:"14px 20px", flexWrap:"wrap" }}>
                  {/* Company initial */}
                  <div style={{
                    width:38, height:38, borderRadius:10, flexShrink:0,
                    background:st.bg, border:`1px solid ${st.border}`,
                    display:"flex", alignItems:"center", justifyContent:"center",
                    fontSize:14, fontWeight:700, color:st.color, fontFamily:"Inter,sans-serif",
                  }}>
                    {(job.company||"?")[0].toUpperCase()}
                  </div>

                  {/* Info */}
                  <div style={{ flex:1, minWidth:0 }}>
                    <p style={{ fontSize:14, fontWeight:600, color:C.t1, fontFamily:"Inter,sans-serif", marginBottom:2, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
                      {job.role || "Untitled Role"}
                    </p>
                    <p style={{ fontSize:12, color:C.t3, fontFamily:"Inter,sans-serif", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
                      {job.company || "Unknown company"} · {new Date(job.date).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})}
                    </p>
                  </div>

                  {/* Status select */}
                  <div style={{ position:"relative", flexShrink:0 }}>
                    <select value={job.status} onChange={e => updateJob(job.id, { status:e.target.value })}
                      style={{ appearance:"none", padding:"5px 28px 5px 12px", borderRadius:99, fontSize:11, fontWeight:600, cursor:"pointer", fontFamily:"Inter,sans-serif", color:st.color, background:st.bg, border:`1px solid ${st.border}`, outline:"none" }}>
                      {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <ChevronDown size={11} color={st.color} style={{ position:"absolute", right:8, top:"50%", transform:"translateY(-50%)", pointerEvents:"none" }}/>
                  </div>

                  {/* Actions */}
                  <div style={{ display:"flex", gap:4, flexShrink:0 }}>
                    {job.url && (
                      <a href={job.url} target="_blank" rel="noreferrer"
                        style={{ width:32, height:32, borderRadius:8, display:"flex", alignItems:"center", justifyContent:"center", background:C.surface2, border:`1px solid ${C.border2}`, color:C.t3, textDecoration:"none" }}>
                        <ExternalLink size={13}/>
                      </a>
                    )}
                    <button onClick={() => setExpandedId(isExpanded ? null : job.id)}
                      style={{ width:32, height:32, borderRadius:8, display:"flex", alignItems:"center", justifyContent:"center", background:C.surface2, border:`1px solid ${C.border2}`, color:C.t3, cursor:"pointer" }}>
                      <ChevronDown size={13} style={{ transform: isExpanded ? "rotate(180deg)" : "none", transition:"transform 0.2s" }}/>
                    </button>
                    <button onClick={() => handleEdit(job)}
                      style={{ width:32, height:32, borderRadius:8, display:"flex", alignItems:"center", justifyContent:"center", background:C.surface2, border:`1px solid ${C.border2}`, color:C.t3, cursor:"pointer" }}>
                      <Edit3 size={13}/>
                    </button>
                    <button onClick={() => deleteJob(job.id)}
                      style={{ width:32, height:32, borderRadius:8, display:"flex", alignItems:"center", justifyContent:"center", background:"rgba(244,63,94,0.05)", border:"1px solid rgba(244,63,94,0.15)", color:C.rose, cursor:"pointer" }}>
                      <Trash2 size={13}/>
                    </button>
                  </div>
                </div>

                {/* Expanded notes */}
                {isExpanded && (
                  <div style={{ padding:"14px 20px", borderTop:`1px solid ${C.border}`, background:C.surface2 }}>
                    <p style={{ fontSize:11, fontWeight:600, color:C.t3, fontFamily:"Inter,sans-serif", marginBottom:6, textTransform:"uppercase", letterSpacing:"0.06em" }}>Notes</p>
                    {job.notes ? (
                      <p style={{ fontSize:12, color:C.t2, fontFamily:"Inter,sans-serif", lineHeight:1.7 }}>{job.notes}</p>
                    ) : (
                      <p style={{ fontSize:12, color:C.t3, fontFamily:"Inter,sans-serif", fontStyle:"italic" }}>No notes added — click edit to add some.</p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}