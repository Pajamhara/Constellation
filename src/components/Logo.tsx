/** Logo de Constellation (même dessin que dans la barre latérale). */
export function Logo({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" className="shrink-0">
      <rect x=".75" y=".75" width="98.5" height="98.5" rx="22" fill="#14202e" stroke="#7fb0e0" strokeOpacity=".3" strokeWidth="1.5" />
      <path d="M24 68 40 40 58 56 76 28M58 56 72 76" fill="none" stroke="#7fb0e0" strokeOpacity=".7" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <g fill="#7fb0e0"><circle cx="24" cy="68" r="5" /><circle cx="40" cy="40" r="5" /><circle cx="58" cy="56" r="5" /><circle cx="72" cy="76" r="5" /><circle cx="76" cy="28" r="7" /></g>
    </svg>
  );
}
