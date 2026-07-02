const V = {
  violet: "bg-violet/10 text-violet-light border-violet/20",
  green:  "bg-green/10  text-green  border-green/20",
  amber:  "bg-amber/10  text-amber  border-amber/20",
  rose:   "bg-rose/10   text-rose   border-rose/20",
  sky:    "bg-sky/10    text-sky    border-sky/20",
  ghost:  "bg-surface-3 text-text-2 border-border-2",
};

export default function Badge({ children, variant = "ghost", icon: Icon }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${V[variant]}`}>
      {Icon && <Icon size={11} />}
      {children}
    </span>
  );
}