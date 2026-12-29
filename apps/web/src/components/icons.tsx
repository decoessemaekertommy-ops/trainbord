// The app's small line icons: one size (16 px by default), one 1.5 stroke, in the colour of the text they sit with.
// Used in place of typed signs like ✕ ✓ ★, which render differently on every device.
type P = { size?: number; className?: string };
const base = (size: number) => ({ width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true });

export const XIcon = ({ size = 16, className }: P) => <svg {...base(size)} className={className}><path d="M6 6l12 12M18 6 6 18" /></svg>;
export const BellIcon = ({ size = 16, className }: P) => <svg {...base(size)} className={className}><path d="M6 10a6 6 0 1 1 12 0c0 5 2 6.5 2 6.5H4S6 15 6 10ZM10 19.5a2.2 2.2 0 0 0 4 0" /></svg>;
export const TrashIcon = ({ size = 16, className }: P) => <svg {...base(size)} className={className}><path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.8 12.5h9.4L17.5 7M10.2 10.5V16M13.8 10.5V16" /></svg>;
export const CheckIcon = ({ size = 16, className }: P) => <svg {...base(size)} className={className}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>;
export const CopyIcon = ({ size = 16, className }: P) => <svg {...base(size)} className={className}><rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2" /><path d="M15.5 5.5A1.5 1.5 0 0 0 14 4H5.5A1.5 1.5 0 0 0 4 5.5V14a1.5 1.5 0 0 0 1.5 1.5" /></svg>;
export const PlayIcon = ({ size = 16, className }: P) => <svg {...base(size)} fill="currentColor" className={className}><path d="M7.5 5v14l11-7-11-7Z" /></svg>;
export const PauseIcon = ({ size = 16, className }: P) => <svg {...base(size)} strokeWidth={3} className={className}><path d="M8.5 6v12M15.5 6v12" /></svg>;
export const StarIcon = ({ size = 16, className, filled = false }: P & { filled?: boolean }) => (
  <svg {...base(size)} className={className} fill={filled ? 'currentColor' : 'none'}>
    <path d="m12 3.5 2.6 5.3 5.9.9-4.25 4.1 1 5.8L12 16.9l-5.25 2.7 1-5.8L3.5 9.7l5.9-.9L12 3.5Z" />
  </svg>
);
