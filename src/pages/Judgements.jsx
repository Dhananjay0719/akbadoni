import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigationType, useSearchParams } from 'react-router-dom';
import { Search } from '../components/Icons';
import JudgementCard from '../components/JudgementCard';
import { EmptyState, PageHeader, Reveal } from '../components/ui';
import { useLang } from '../lib/i18n';
import { yearOf } from '../lib/format';
import { usePageMeta } from '../lib/hooks';
import { useSite } from '../lib/site';

const EMPTY = { q: '', area: '', year: '', sort: 'newest' };
const fromAddress = (p) => ({ q: p.get('q') || '', area: p.get('area') || '', year: p.get('year') || '', sort: p.get('sort') === 'oldest' ? 'oldest' : 'newest' });
const toAddress = (f) => new URLSearchParams(Object.entries(f).filter(([k, v]) => v && v !== EMPTY[k]));

/**
 * What is being looked for. The form keeps its own copy, so typing never waits for the address;
 * the address follows a moment later, and is followed back when a link or Back changes it.
 */
function useFilters() {
  const location = useLocation();
  const how = useNavigationType();
  const [params, setParams] = useSearchParams();
  const [f, setF] = useState(() => fromAddress(params));

  useEffect(() => {
    const ours = how === 'REPLACE' && location.state?.fromForm;
    if (!ours) setF(fromAddress(new URLSearchParams(location.search)));
  }, [location, how]);

  useEffect(() => {
    const next = toAddress(f);
    if (next.toString() === toAddress(fromAddress(params)).toString()) return undefined;
    const id = setTimeout(() => setParams(next, { replace: true, preventScrollReset: true, state: { fromForm: true } }), 220);
    return () => clearTimeout(id);
    // Only a change made in the form is written to the address.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f]);

  return [f, setF];
}

export default function Judgements() {
  const { data } = useSite();
  const { c } = useLang();
  const t = c.judgements;
  const all = data.judgements;
  const [filters, setFilters] = useFilters();
  const { q, area, year, sort } = filters;

  usePageMeta(t.meta(data.settings.name));

  const areas = useMemo(() => {
    const m = new Map(all.filter((j) => j.legalArea).map((j) => [j.legalArea, j.legalAreaLabel]));
    return [...m].sort((a, b) => a[1].localeCompare(b[1]));
  }, [all]);
  const years = useMemo(() => [...new Set(all.map((j) => yearOf(j.judgementDate)).filter(Boolean))].sort().reverse(), [all]);

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = all.filter((j) => {
      if (area && j.legalArea !== area) return false;
      if (year && yearOf(j.judgementDate) !== year) return false;
      if (!needle) return true;
      return [j.title, j.caseNumber, j.court, j.policeStation, j.sections, j.legalArea, j.legalAreaLabel, j.summary, j.firNumber, j.search].join(' ').toLowerCase().includes(needle);
    });
    return sort === 'oldest' ? [...list].reverse() : list;
  }, [all, q, area, year, sort]);

  const set = (k, v) => setFilters((f) => ({ ...f, [k]: v }));
  const filtered = q || area || year;
  const [pre, num, post] = t.showing(results.length, all.length);

  return (
    <>
      <PageHeader eyebrow={t.eyebrow} title={t.title} intro={t.intro(all.length, data.settings.name)} crumbs={[[t.crumb]]} vignette="papers" />

      <section className="paper py-14 sm:py-20">
        <div className="wrap">
          <form role="search" className="register-search" onSubmit={(e) => e.preventDefault()}>
            <div className="md:col-span-5">
              <label htmlFor="jq" className="field-label">{t.search}</label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-600" />
                <input id="jq" type="search" className="field pl-10" placeholder={t.placeholder} value={q} onChange={(e) => set('q', e.target.value)} />
              </div>
            </div>
            <div className="md:col-span-3">
              <label htmlFor="ja" className="field-label">{t.area}</label>
              <select id="ja" className="field" value={area} onChange={(e) => set('area', e.target.value)}>
                <option value="">{t.allAreas}</option>
                {areas.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
              </select>
            </div>
            <div className="md:col-span-2">
              <label htmlFor="jy" className="field-label">{t.year}</label>
              <select id="jy" className="field" value={year} onChange={(e) => set('year', e.target.value)}>
                <option value="">{t.allYears}</option>
                {years.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <div className="md:col-span-2">
              <label htmlFor="js" className="field-label">{t.sort}</label>
              <select id="js" className="field" value={sort} onChange={(e) => set('sort', e.target.value)}>
                <option value="newest">{t.newest}</option>
                <option value="oldest">{t.oldest}</option>
              </select>
            </div>
          </form>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3" aria-live="polite">
            <p className="font-text text-[1.06rem] text-stone-600">{pre} <strong className="font-display text-[1.4rem] font-medium text-ink-900">{num}</strong> {post}</p>
            {filtered && <button type="button" className="text-[0.95rem] text-gold-700 underline underline-offset-4 hover:text-ink-900" onClick={() => setFilters(EMPTY)}>{t.clear}</button>}
          </div>

          {results.length ? (
            <ul className="mt-8 grid gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
              {results.map((j, i) => (
                <Reveal as="li" key={j.id} delay={(i % 3) * 90} style={{ '--stamp-delay': `${(i % 3) * 0.14}s` }}><JudgementCard j={j} headingLevel={2} /></Reveal>
              ))}
            </ul>
          ) : (
            <div className="mt-6"><EmptyState title={t.none}>{t.noneHint}</EmptyState></div>
          )}

          <p className="mt-16 max-w-3xl text-[0.92rem] leading-relaxed text-stone-500">{t.note}</p>
        </div>
      </section>
    </>
  );
}
