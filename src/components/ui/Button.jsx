const V = {
  primary: "bg-violet text-white hover:bg-violet-light shadow-lg shadow-violet/20",
  ghost:   "border border-border-2 text-text-2 hover:border-violet-light hover:text-text-1",
  danger:  "bg-rose/10 text-rose border border-rose/20 hover:bg-rose/20",
  success: "bg-green/10 text-green border border-green/20 hover:bg-green/20",
};
const S = {
  sm: "px-3.5 py-2 text-xs gap-1.5 rounded-lg",
  md: "px-5 py-2.5 text-sm gap-2 rounded-xl",
  lg: "px-7 py-3.5 text-sm gap-2 rounded-xl",
};

export default function Button({ children, onClick, variant="primary", size="md", icon:Icon, iconPos="left", loading=false, disabled=false, type="button", className="" }) {
  return (
    <button type={type} onClick={onClick} disabled={disabled||loading}
      className={`inline-flex items-center justify-center font-semibold transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-50 ${V[variant]} ${S[size]} ${className}`}>
      {loading && <span className="h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent spin" />}
      {!loading && Icon && iconPos==="left"  && <Icon size={14} />}
      {children}
      {!loading && Icon && iconPos==="right" && <Icon size={14} />}
    </button>
  );
}