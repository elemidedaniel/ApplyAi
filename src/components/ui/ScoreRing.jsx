export default function ScoreRing({ score, size = 120, label = "Match Score" }) {
  const r = (size / 2) - 10;
  const circ = 2 * Math.PI * r;
  const pct  = Math.min(Math.max(score ?? 0, 0), 100);
  const dash = (pct / 100) * circ;

  const color = pct >= 75 ? "#10B981" : pct >= 50 ? "#F59E0B" : "#F43F5E";
  const glow  = pct >= 75 ? "glow-green" : "";

  return (
    <div className="flex flex-col items-center gap-2">
      <div className={`relative rounded-full ${glow}`} style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" style={{ position:"absolute", inset:0 }}>
          {/* Track */}
          <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#1E2538" strokeWidth={8} />
          {/* Progress */}
          <circle cx={size/2} cy={size/2} r={r} fill="none"
            stroke={color} strokeWidth={8}
            strokeDasharray={`${dash} ${circ}`}
            strokeLinecap="round"
            style={{ transition: "stroke-dasharray 1s ease" }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="mono text-2xl font-bold" style={{ color }}>{pct}</span>
          <span className="text-[10px] text-text-3">/ 100</span>
        </div>
      </div>
      <p className="text-xs font-medium text-text-2">{label}</p>
    </div>
  );
}