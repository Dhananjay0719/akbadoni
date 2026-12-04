import { useLang } from '../lib/i18n';

// "हि" as an outline, so that English readers never download a Devanagari font for one label.
const HI = 'M1.5 -11.04L-0.2 -11.04L-0.2 -12.72L1.24 -12.72Q1.14 -12.88 1.04 -13.21Q0.94 -13.54 0.94 -14Q0.94 -14.66 1.23 -15.24Q1.52 -15.82 2.08 -16.25Q2.64 -16.68 3.46 -16.93Q4.28 -17.18 5.36 -17.18Q6.82 -17.18 8 -16.73Q9.18 -16.28 10.12 -15.61Q11.06 -14.94 11.76 -14.13Q12.46 -13.32 12.98 -12.6L13.14 -12.34L11.6 -11.5L11.38 -11.84Q10.9 -12.46 10.3 -13.1Q9.7 -13.74 8.98 -14.26Q8.26 -14.78 7.4 -15.1Q6.54 -15.42 5.54 -15.42Q4.3 -15.42 3.73 -14.88Q3.16 -14.34 3.16 -13.58Q3.16 -13.02 3.3 -12.72L5.36 -12.72L5.36 -11.04L3.66 -11.04L3.66 0L1.5 0ZM12.06 2.22Q10.68 2.14 9.57 1.78Q8.46 1.42 7.68 0.81Q6.9 0.2 6.48 -0.63Q6.06 -1.46 6.06 -2.48Q6.06 -3.3 6.36 -3.89Q6.66 -4.48 7.04 -4.82Q6.68 -5.2 6.32 -5.75Q5.96 -6.3 5.96 -7.08Q5.96 -7.64 6.17 -8.08Q6.38 -8.52 6.74 -8.82Q7.1 -9.12 7.58 -9.27Q8.06 -9.42 8.6 -9.42L11.16 -9.42L11.16 -11.04L4.96 -11.04L4.96 -12.72L15.48 -12.72L15.48 -11.04L13.3 -11.04L13.3 -7.74L9.42 -7.74Q8.88 -7.74 8.52 -7.54Q8.16 -7.34 8.16 -6.78Q8.16 -6.44 8.29 -6.17Q8.42 -5.9 8.58 -5.72Q9.44 -6.12 10.58 -6.12Q11.48 -6.12 12.19 -5.88Q12.9 -5.64 13.4 -5.21Q13.9 -4.78 14.17 -4.19Q14.44 -3.6 14.44 -2.88Q14.44 -2.22 14.17 -1.65Q13.9 -1.08 13.58 -0.8L11.88 -1.7Q12.1 -1.92 12.23 -2.2Q12.36 -2.48 12.36 -2.82Q12.36 -3.44 11.92 -3.91Q11.48 -4.38 10.48 -4.38Q9.48 -4.38 8.87 -3.84Q8.26 -3.3 8.26 -2.42Q8.26 -1.22 9.28 -0.46Q10.3 0.3 12.54 0.52Z';

/** English / Hindi switch for the whole interface. */
export default function LangToggle({ tone = 'dark', className = '' }) {
  const { lang, c, setLang, busy } = useLang();
  return (
    <div role="group" aria-label={c.lang.group} className={`lang-toggle lang-toggle-${tone} ${className}`} data-lang={lang} data-noread="">
      <span className="lang-thumb foil-fill" aria-hidden="true" />
      <button type="button" lang="en" aria-pressed={lang === 'en'} aria-label="English" title="English" disabled={busy} onClick={(e) => setLang('en', e.currentTarget)}>
        EN
      </button>
      <button type="button" lang="hi" aria-pressed={lang === 'hi'} aria-label="हिन्दी — Hindi" title="हिन्दी" disabled={busy} onClick={(e) => setLang('hi', e.currentTarget)}>
        <svg viewBox="-1 -18 18 21" className="h-[1.02rem] w-[1.02rem]" aria-hidden="true" focusable="false"><path d={HI} fill="currentColor" /></svg>
      </button>
    </div>
  );
}
