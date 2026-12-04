/** Category filter shared by the gallery and media pages. `options` is [value, label][]. */
export default function FilterChips({ options, value, onChange, label, all, tone = 'light' }) {
  return (
    <div className={`filter-chips ${tone === 'dark' ? 'is-dark' : ''}`} role="group" aria-label={label} data-noread="">
      {[['', all], ...options].map(([v, text]) => (
        <button key={v || 'all'} type="button" aria-pressed={value === v} onClick={() => onChange(v)}>{text}</button>
      ))}
    </div>
  );
}
