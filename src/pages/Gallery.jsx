import { useMemo, useState } from 'react';
import FilterChips from '../components/FilterChips';
import GalleryGrid from '../components/Gallery';
import { EmptyState, PageHeader } from '../components/ui';
import { useLang } from '../lib/i18n';
import { usePageMeta } from '../lib/hooks';
import { useSite } from '../lib/site';

export default function GalleryPage() {
  const { data } = useSite();
  const { c } = useLang();
  const t = c.gallery;
  const [cat, setCat] = useState('');
  usePageMeta(t.meta(data.settings.name));
  const cats = useMemo(() => [...new Map(data.gallery.filter((g) => g.category).map((g) => [g.category, g.categoryLabel]))], [data.gallery]);
  const list = data.gallery.filter((g) => !cat || g.category === cat);

  return (
    <>
      <PageHeader eyebrow={t.eyebrow} title={t.title} intro={t.intro} crumbs={[[t.crumb]]} vignette="frames" />
      <section className="paper py-14 sm:py-20">
        <div className="wrap">
          {cats.length > 1 && <FilterChips options={cats} value={cat} onChange={setCat} label={t.filter} all={t.all} />}
          {list.length ? <GalleryGrid key={cat} items={list} /> : <EmptyState title={t.empty} />}
        </div>
      </section>
    </>
  );
}
