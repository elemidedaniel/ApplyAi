export default function LoadingDots({ label = "Analyzing with AI…" }) {
  return (
    <div className="flex flex-col items-center gap-4 py-16">
      <div className="flex items-center gap-1.5">
        {[0, 0.15, 0.3].map((d, i) => (
          <span key={i} style={{ animationDelay: `${d}s` }}
            className="h-2 w-2 rounded-full bg-violet-light pulse-slow" />
        ))}
      </div>
      <p className="text-sm text-text-2">{label}</p>
    </div>
  );
}