// The stopwatch mark from the original Trainbord app.
export function Logo({ size = 32, word = true }: { size?: number; word?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className="grid place-items-center rounded-[28%] bg-ember"
        style={{ width: size, height: size }}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" width={size * 0.6} height={size * 0.6} fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="13.5" r="7.5" />
          <path d="M12 13.5V9.5M10 2.5h4M18.5 6.5l1.5-1.5" />
        </svg>
      </span>
      {word && <span className="font-display text-[22px] font-extrabold tracking-tight">Trainbord</span>}
    </span>
  );
}
