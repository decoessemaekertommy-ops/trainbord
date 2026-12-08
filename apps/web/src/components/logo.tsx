// The Trainbord mark: a T whose crossbar is a barbell, drawn in a thin champagne line inside a hairline square,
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
          <path d="M6 7h12M6 4.5v5M18 4.5v5M3.5 5.75v2.5M20.5 5.75v2.5M12 7v13" />
        </svg>
      </span>
      {word && <span className="font-display text-[22px] font-normal tracking-[-0.01em]">Trainbord</span>}
    </span>
  );
}
