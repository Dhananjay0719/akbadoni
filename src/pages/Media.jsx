import { useMemo, useState } from 'react';
import FilterChips from '../components/FilterChips';
import { EmptyState, PageHeader, Reveal } from '../components/ui';
import VideoCard from '../components/VideoCard';
import { useLang } from '../lib/i18n';
import { usePageMeta } from '../lib/hooks';
import { useSite } from '../lib/site';

export default function Media() {
  const { data } = useSite();
  const { c } = useLang();
  const t = c.media;
  const [cat, setCat] = useState('');
  usePageMeta(t.meta(data.settings.name));
  const cats = useMemo(() => [...new Map(data.media.filter((m) => m.category).map((m) => [m.category, m.categoryLabel]))], [data.media]);
  const list = data.media.filter((m) => !cat || m.category === cat);
  const [lead, ...rest] = [...list.filter((m) => m.featured), ...list.filter((m) => !m.featured)];

  return (
    <>
      <PageHeader eyebrow={t.eyebrow} title={t.title} intro={t.intro} crumbs={[[t.crumb]]} vignette="mic" />
      <section className="bg-ink-950 py-16 text-ivory-50 sm:py-24">
        <div className="wrap">
          {cats.length > 1 && <FilterChips tone="dark" options={cats} value={cat} onChange={setCat} label={t.filter} all={t.all} />}
          {lead ? (
            <>
              <Reveal><VideoCard m={lead} large /></Reveal>
              {rest.length > 0 && (
                <ul className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {rest.map((m, i) => <Reveal as="li" key={m.id} delay={(i % 3) * 90}><VideoCard m={m} /></Reveal>)}
                </ul>
              )}
            </>
          ) : (
            <div className="text-ink-900"><EmptyState title={t.empty} /></div>
          )}
        </div>
      </section>
    </>
  );
}
