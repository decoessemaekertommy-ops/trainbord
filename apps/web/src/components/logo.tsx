// The Trainbord mark: the stopwatch from the original app, drawn in a thin champagne line inside a hairline square,
// with the name set in the serif. Reads on light and dark grounds alike.
export function Logo({ size = 32, word = true }: { size?: number; word?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className="grid place-items-center rounded-[28%] border border-gold/60"
        style={{ width: size, height: size }}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" width={size * 0.58} height={size * 0.58} fill="none" stroke="var(--gold)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="13.5" r="7.5" />
          <path d="M12 13.5V9.5M10 2.5h4M18.5 6.5l1.5-1.5" />
        </svg>
      </span>
      {word && <span className="font-display text-[22px] font-normal tracking-[-0.01em]">Trainbord</span>}
    </span>
  );
}
