import { theme, blocks } from "../lib/cv.js";

export default function CVPreview({ cv, template, colour }) {
  const t = theme(template, colour);
  const align = t.center ? "center" : "left";
  const style = {
    name: { fontSize: 24, fontWeight: 700, color: t.accent, textAlign: align },
    headline: { textAlign: align },
    contact: { fontSize: 11, color: "#555", textAlign: align, overflowWrap: "anywhere" },
    section: { fontWeight: 700, color: t.accent, borderBottom: `1px solid ${t.accent}`, textTransform: "uppercase", margin: "8px 0 2px" },
    role: { fontWeight: 700, marginTop: 4 },
    meta: { fontSize: 11, color: "#555", overflowWrap: "anywhere" },
    bullet: { display: "list-item", marginLeft: 16 },
    skill: { marginTop: 0 },
    text: {},
  };
  return (
    <div style={{ background: "#fff", color: "#222", borderRadius: 6, padding: "clamp(16px, 5vw, 44px)", fontFamily: t.css, fontSize: t.size + 2, lineHeight: 1.32 }}>
      {blocks(cv, template).map((b, i) => (
        <div key={i} style={style[b.kind]}>{b.kind === "skill" && <strong>{b.label}: </strong>}{b.text}</div>
      ))}
    </div>
  );
}
