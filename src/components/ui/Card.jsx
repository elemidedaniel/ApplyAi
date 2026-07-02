export default function Card({ children, className = "", glow = false }) {
  return (
    <div className={`rounded-2xl border border-border bg-surface p-6 ${glow ? "glow-violet" : ""} ${className}`}>
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, icon: Icon, action }) {
  return (
    <div className="mb-5 flex items-start justify-between gap-4">
      <div className="flex items-center gap-3">
        {Icon && (
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet/10 text-violet-light">
            <Icon size={18} />
          </span>
        )}
        <div>
          <h2 className="text-base font-semibold text-text-1">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-text-3">{subtitle}</p>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}