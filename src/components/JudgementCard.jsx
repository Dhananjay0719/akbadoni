import { ArrowRight, Download } from './Icons';
import Stamp from './Stamp';
import { Chip } from './ui';
import { useLang } from '../lib/i18n';
import { formatDate } from '../lib/format';
import { TLink } from '../lib/nav';
import { useTilt } from '../lib/tilt';

/** A judgement as a sheet of stamp paper. */
export default function JudgementCard({ j, headingLevel = 3 }) {
  const { c, lang } = useLang();
  const tilt = useTilt(4);
  const H = `h${headingLevel}`;
  const href = `/judgements/${j.slug}`;
  return (
    <article ref={tilt} className="sheet group">
      <span className="sheet-under" aria-hidden="true" />
      <div className="sheet-page paper">
        <span className="guilloche-band sheet-band" aria-hidden="true" />
        <span className="sheet-glare" aria-hidden="true" />
        <div className="flex flex-1 flex-col p-6 sm:p-7">
          <div className="sheet-head">
            <p className="text-[0.88rem] leading-snug tracking-[0.02em] text-stone-500">{j.caseNumber}</p>
            <H className="mt-3 text-[1.6rem] leading-[1.18] text-ink-900 !text-wrap">
              <TLink to={href} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">{j.title}</TLink>
            </H>
            <p className="mt-3 font-text text-[1.02rem] leading-snug text-stone-600">{j.court}</p>
          </div>
          <dl className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[0.88rem]">
            {j.judgementDate && (
              <div>
                <dt className="sr-only">{c.judgements.date}</dt>
                <dd><time dateTime={j.judgementDate}>{formatDate(j.judgementDate, false, lang)}</time></dd>
              </div>
            )}
            {j.legalArea && (
              <div>
                <dt className="sr-only">{c.judgements.area}</dt>
                <dd><Chip>{j.legalAreaLabel}</Chip></dd>
              </div>
            )}
          </dl>
          {j.summary && <p className="mt-4 line-clamp-3 font-text text-[1.04rem] leading-relaxed text-stone-600">{j.summary}</p>}
          {j.outcome && <p className="sheet-outcome">{j.outcome}</p>}
          <div className="relative z-10 mt-auto flex flex-wrap items-center gap-x-6 gap-y-3 pt-7">
            <TLink to={href} className="link-arrow text-ink-900 hover:text-gold-700">{c.judgements.view} <ArrowRight /></TLink>
            {j.document && (
              <a href={`${j.document}?download=1`} className="link-arrow text-stone-500 hover:text-gold-700" aria-label={c.judgements.pdfAria(j.title)}>
                <Download /> {c.judgements.pdf}
              </a>
            )}
          </div>
        </div>
        <Stamp date={j.judgementDate} />
      </div>
    </article>
  );
}
