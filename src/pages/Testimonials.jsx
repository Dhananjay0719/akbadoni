import TestimonialCard from '../components/TestimonialCard';
import { EmptyState, PageHeader, Reveal } from '../components/ui';
import { useLang } from '../lib/i18n';
import { usePageMeta } from '../lib/hooks';
import { useSite } from '../lib/site';

export default function Testimonials() {
  const { data } = useSite();
  const { c } = useLang();
  const t = c.testimonials;
  usePageMeta(t.meta(data.settings.name));
  return (
    <>
      <PageHeader eyebrow={t.eyebrow} title={t.title} crumbs={[[t.crumb]]} vignette="quote" />
      <section className="paper py-16 sm:py-24">
        <div className="wrap">
          {data.testimonials.length ? (
            <ul className="columns-1 gap-6 md:columns-2 lg:columns-3 [&>li]:mb-6 [&>li]:break-inside-avoid">
              {data.testimonials.map((x) => <Reveal as="li" key={x.id}><TestimonialCard t={x} /></Reveal>)}
            </ul>
          ) : (
            <EmptyState title={t.empty} />
          )}
          <p className="mt-10 max-w-3xl text-[0.92rem] leading-relaxed text-stone-500">{t.note}</p>
        </div>
      </section>
    </>
  );
}
