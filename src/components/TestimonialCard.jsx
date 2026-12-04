import { Quote, Star } from './Icons';
import { useLang } from '../lib/i18n';
import { formatDate } from '../lib/format';

export default function TestimonialCard({ t }) {
  const { c, lang } = useLang();
  return (
    <figure className="relative flex h-full flex-col overflow-hidden border border-ink-900/10 bg-ivory-50 p-8 shadow-card sm:p-9">
      <span className="guilloche-band absolute inset-x-0 top-0 !h-6 text-gold-600/40" aria-hidden="true" />
      <Quote className="mt-4 h-9 w-9 text-gold-500" />
      {t.rating > 0 && (
        <p className="mt-4 flex gap-1 text-gold-600" aria-label={c.testimonials.rated(t.rating)}>
          {Array.from({ length: 5 }, (_, i) => <Star key={i} filled={i < t.rating} />)}
        </p>
      )}
      <blockquote className="mt-5 flex-1 whitespace-pre-line font-display text-[1.36rem] leading-snug text-ink-800">{t.text}</blockquote>
      <figcaption className="mt-7 flex items-center gap-4 border-t border-ink-900/10 pt-5">
        {t.photo && <img src={t.photo} alt="" loading="lazy" className="h-12 w-12 rounded-full object-cover" width="48" height="48" />}
        <div>
          <p className="font-medium text-ink-900">{t.name}</p>
          {(t.designation || t.date) && (
            <p className="text-[0.92rem] text-stone-500">
              {t.designation}
              {t.designation && t.date ? ' · ' : ''}
              {t.date && formatDate(t.date, true, lang)}
            </p>
          )}
        </div>
      </figcaption>
    </figure>
  );
}
