// Line icons for the practice areas, 64 × 64. Chosen by the area's id, then by words in its title.
const A = {
  gavel: ['M12 54h26M16 48h18v6', 'M28 14l18 18-8 8-18-18zM25 11l4-4 22 22-4 4M17 19l4-4M17 19l22 22', 'M36 32l20 20c2 2 1 5-2 5l-2-1-20-20'],
  family: ['M8 30 32 10l24 20', 'M14 27v27h36V27', 'M32 46c-7-5-11-9-11-13 0-6 8-7 11-1 3-6 11-5 11 1 0 4-4 8-11 13z', 'M46 22v-9h6v14'],
  land: ['M6 46 24 38l16 8 18-8V16l-18 8-16-8L6 24z', 'M24 16v22M40 24v22', 'M6 54l18-8 16 8 18-8', 'M32 6c5 0 8 4 8 8 0 6-8 12-8 12s-8-6-8-12c0-4 3-8 8-8z', 'M32 11a3 3 0 1 0 .1 0'],
  it: ['M18 18h28v28H18z', 'M26 26h12v12H26z', 'M24 18V9M32 18V9M40 18V9M24 55v-9M32 55v-9M40 55v-9', 'M18 24H9M18 32H9M18 40H9M55 24h-9M55 32h-9M55 40h-9', 'M30 32h4M32 30v4'],
  shield: ['M32 7l20 7v16c0 13-8 22-20 27-12-5-20-14-20-27V14z', 'M32 13l14 5v12c0 10-6 16-14 20-8-4-14-10-14-20V18z', 'M32 24a5 5 0 1 0 .1 0M23 42c1-7 5-9 9-9s8 2 9 9'],
  serious: ['M32 6v46', 'M26 18h12M24 12h16', 'M32 52l-5 6h10z', 'M14 30c0-9 6-15 13-17M50 30c0-9-6-15-13-17', 'M12 30h10M42 30h10M17 30v12c0 6 6 10 15 10M47 30v12c0 6-6 10-15 10'],
  appeal: ['M14 8h26l10 10v38H14z', 'M40 8v10h10', 'M32 48V26M24 34l8-8 8 8', 'M22 52h20'],
  bail: ['M20 26a12 12 0 1 1 .1 0', 'M20 14a5 5 0 1 0 .1 0', 'M28 23l27 27M47 42l-6 6M53 48l-6 6'],
  ndps: ['M14 30h36c0 12-6 20-18 20S14 42 14 30z', 'M22 50h20v5H22z', 'M34 30 48 8l5 3-12 19', 'M14 30c0-3 2-4 4-4h28c2 0 4 1 4 4'],
  economic: ['M8 22h48v32H8z', 'M22 22v-8h20v8', 'M8 36h48', 'M28 33h8v7h-8z', 'M8 28c8 4 12 6 20 7M56 28c-8 4-12 6-20 7'],
  civil: ['M10 12h24v34H10z', 'M16 20h12M16 27h12M16 34h8', 'M54 8 34 44l-2 10 8-6L58 12z', 'M50 15l4 3', 'M14 54h28'],
  aid: ['M32 24c-5-4-8-7-8-10 0-5 6-5 8-1 2-4 8-4 8 1 0 3-3 6-8 10z', 'M6 40l10-6c4-2 8 0 12 2h8c4 0 4 6 0 6h-9', 'M36 41l12-7c4-2 8 2 5 6L38 52c-3 2-6 2-9 1l-13-4-4 3', 'M6 38l8 16'],
  scale: ['M32 8v42M22 56h20M26 50h12v6', 'M10 18c8-5 16-1 22-2s14-3 22 2', 'M10 18 4 34M10 18l6 16M3 34h14c0 5-3 7-7 7s-7-2-7-7zM54 18l-6 16M54 18l6 16M47 34h14c0 5-3 7-7 7s-7-2-7-7z'],
};
const BY_ID = { 'criminal-trials': 'gavel', 'family-court': 'family', 'land-property': 'land', 'it-cyber': 'it', pocso: 'shield', 'serious-offences': 'serious', 'criminal-appeals': 'appeal', bail: 'bail', ndps: 'ndps', 'white-collar': 'economic', 'civil-other': 'civil', 'legal-aid': 'aid', matrimonial: 'family', writs: 'scale', 'gangster-act': 'scale' };
const BY_WORD = [[/family|matrimon|divorce/i, 'family'], [/land|property|revenue/i, 'land'], [/\bit\b|cyber|technology/i, 'it'], [/bail/i, 'bail'], [/appeal/i, 'appeal'], [/ndps|drug/i, 'ndps'], [/econom|fraud|tax|bank/i, 'economic'], [/civil|contract|consumer/i, 'civil'], [/aid/i, 'aid'], [/crim/i, 'gavel']];

export default function AreaIcon({ area, className = 'h-12 w-12' }) {
  const key = BY_ID[area.id] || BY_WORD.find(([re]) => re.test(`${area.id} ${area.title}`))?.[1] || 'scale';
  return (
    <svg viewBox="0 0 64 64" className={`area-icon ${className}`} aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
        {A[key].map((d, i) => <path key={i} d={d} pathLength="1" style={{ '--n': i }} />)}
      </g>
    </svg>
  );
}
