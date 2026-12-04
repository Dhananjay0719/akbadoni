// Shown only when there is published content for them.
import { ArrowRight } from '../components/Icons';
import TestimonialCard from '../components/TestimonialCard';
import { Reveal, SectionHeading } from '../components/ui';
import VideoCard from '../components/VideoCard';
import { useLang } from '../lib/i18n';
import { TLink } from '../lib/nav';

export function MediaPreview({ media, no }) {
  const { c } = useLang();
  if (!media.length) return null;
  const list = [...media.filter((m) => m.featured), ...media.filter((m) => !m.featured)].slice(0, 3);
  return (
    <section className="relative bg-ink-950 py-24 text-ivory-50 sm:py-32" aria-labelledby="media-title">
      <div className="wrap">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <SectionHeading no={no} id="media-title" tone="dark" eyebrow={c.home.mediaEyebrow} title={c.home.mediaTitle} />
          <Reveal><TLink to="/media" className="link-arrow text-gold-300 hover:text-gold-200">{c.home.mediaAll} <ArrowRight /></TLink></Reveal>
        </div>
        <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {list.map((m, i) => <Reveal key={m.id} delay={i * 90} className="h-full"><VideoCard m={m} /></Reveal>)}
        </div>
      </div>
    </section>
  );
}

export function TestimonialsPreview({ testimonials, no }) {
  const { c } = useLang();
  if (!testimonials.length) return null;
  return (
    <section className="paper py-24 sm:py-32" aria-labelledby="testimonials-title">
      <div className="wrap">
        <SectionHeading no={no} id="testimonials-title" eyebrow={c.home.testimonialsEyebrow} title={c.home.testimonialsTitle} />
        <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {testimonials.slice(0, 3).map((t, i) => <Reveal key={t.id} delay={i * 90} className="h-full"><TestimonialCard t={t} /></Reveal>)}
        </div>
        {testimonials.length > 3 && <Reveal className="mt-12 text-center"><TLink to="/testimonials" className="btn-outline-dark">{c.home.testimonialsAll}</TLink></Reveal>}
      </div>
    </section>
  );
}
