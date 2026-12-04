/** Classical column with scales — the practice's emblem. Drawn from paths so it can be animated. */
export default function Emblem({ className = 'h-10 w-10', title, strokeWidth = 1.5 }) {
  return (
    <svg viewBox="0 0 48 48" className={className} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} focusable="false">
      {title && <title>{title}</title>}
      <g fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <path d="M8 12h32" />
        <path d="M17 13h14v3H17z" />
        <path d="M19 16h10v20H19z" />
        <path d="M21.5 18v16" />
        <path d="M24 18v16" />
        <path d="M26.5 18v16" />
        <path d="M16 36h16v3H16z" />
        <path d="M14 39h20v3H14z" />
        <path d="M10 12 6.5 22M10 12l3.5 10M5 22q5 5 10 0" />
        <path d="M38 12l-3.5 10M38 12l3.5 10M33 22q5 5 10 0" />
      </g>
    </svg>
  );
}
