/** Plain SVG book and gavel, shown while the 3D loads or when WebGL is missing. */
export function Fallback() {
  return (
    <svg className="fallback" viewBox="0 0 240 260" aria-hidden="true" focusable="false">
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {/* book */}
        <rect x="58" y="24" width="124" height="164" rx="4" stroke="var(--muted)" strokeWidth="2" />
        <path d="M182 28v156M174 28v156" stroke="var(--muted)" strokeWidth="1.5" />
        <path d="M82 66h70M92 78h50" stroke="var(--accent)" strokeWidth="2" />
        <circle cx="117" cy="122" r="16" stroke="var(--accent)" strokeWidth="1.5" />
        {/* gavel */}
        <g transform="rotate(-18 120 214)">
          <rect x="44" y="196" width="58" height="34" rx="6" stroke="var(--muted)" strokeWidth="2" />
          <path d="M58 196v34M88 196v34" stroke="var(--accent)" strokeWidth="2" />
          <path d="M102 213h104" stroke="var(--muted)" strokeWidth="5" />
          <circle cx="210" cy="213" r="5" fill="var(--accent)" />
        </g>
      </g>
    </svg>
  )
}
