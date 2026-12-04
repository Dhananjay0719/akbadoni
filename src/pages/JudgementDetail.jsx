import { useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Download, External } from '../components/Icons';
import JudgementCard from '../components/JudgementCard';
import Split from '../components/Split';
import Stamp from '../components/Stamp';
import { Chip, PageHeader, Reveal } from '../components/ui';
import { useLang } from '../lib/i18n';
import { formatDate } from '../lib/format';
import { usePageMeta } from '../lib/hooks';
import { TLink } from '../lib/nav';
import { useSite } from '../lib/site';
import NotFound from './NotFound';

function Row({ label, children }) {
  if (!children) return null;
  return (
    <div className="particulars-row">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export default function JudgementDetail() {
  const { slug } = useParams();
  const { data } = useSite();
  const { c, lang } = useLang();
  const t = c.detail;
  const list = data.judgements;
  const i = list.findIndex((x) => x.slug === slug);
  const j = list[i];
  usePageMeta(j ? `${j.title} — ${t.metaSuffix}` : undefined, j?.summary?.slice(0, 155));
  if (!j) return <NotFound />;

  const prev = list[i + 1];
  const next = list[i - 1];
  const related = list.filter((x) => x.id !== j.id && x.legalArea === j.legalArea).slice(0, 3);

  return (
    <div key={slug}>
      <PageHeader eyebrow={j.legalAreaLabel || t.fallbackEyebrow} title={j.title} crumbs={[[c.judgements.crumb, '/judgements'], [j.caseNumber || j.title]]} vignette="papers">
        <Reveal as="p" delay={260} className="mt-7 font-text text-[1.14rem] leading-relaxed text-ivory-100/75">
          {j.court}
          {j.judgementDate && <> · <time dateTime={j.judgementDate}>{formatDate(j.judgementDate, false, lang)}</time></>}
        </Reveal>
        {j.outcome && <Reveal as="p" delay={340} className="outcome-ribbon">{j.outcome}</Reveal>}
      </PageHeader>

      <section className="paper-deep overflow-clip py-14 sm:py-20">
        <div className="wrap grid gap-10 lg:grid-cols-12 lg:gap-12">
          <Reveal as="article" className="court-paper paper lg:col-span-8">
            <span className="guilloche-band court-paper-band" aria-hidden="true" />
            <Stamp date={j.judgementDate} className="court-paper-stamp" />
            <div className="px-6 pb-10 pt-9 sm:px-12 sm:pb-14 sm:pt-12">
              {j.summary && (
                <>
                  <span className="court-paper-gap" aria-hidden="true" />
                  <Split as="h2" className="text-[2rem] sm:text-[2.4rem]">{t.summary}</Split>
                  <p className="body-text mt-5 max-w-[42rem] text-stone-600 text-pretty">{j.summary}</p>
                </>
              )}
              <Split as="h2" className="mt-12 text-[2rem] sm:text-[2.4rem]">{t.particulars}</Split>
              <dl className="mt-5">
                <Row label={t.court}>{j.court}</Row>
                <Row label={t.officer}>{j.presidingOfficer}</Row>
                <Row label={t.caseNumber}>{j.caseNumber}</Row>
                <Row label={t.fir}>{j.firNumber}</Row>
                <Row label={t.ps}>{j.policeStation}</Row>
                <Row label={t.provisions}>{j.sections}</Row>
                <Row label={t.date}>{j.judgementDate && <time dateTime={j.judgementDate}>{formatDate(j.judgementDate, false, lang)}</time>}</Row>
                <Row label={t.outcome}>{j.outcome}</Row>
                <Row label={t.area}>{j.legalArea && <Chip>{j.legalAreaLabel}</Chip>}</Row>
                <Row label={t.counsel}>{j.counsel}</Row>
                <Row label={t.language}>{j.language}</Row>
              </dl>
              {j.document && (
                <div className="hidden md:block">
                  <Split as="h2" className="mt-12 text-[2rem] sm:text-[2.4rem]">{t.original}</Split>
                  <div className="mt-6 border border-ink-900/12 bg-white p-2 shadow-card">
                    <iframe src={`${j.document}#view=FitH`} title={t.iframe(j.title)} className="h-[80vh] w-full" loading="lazy" />
                  </div>
                </div>
              )}
            </div>
          </Reveal>

          <aside className="lg:col-span-4">
            <Reveal delay={120} className="doc-card lg:sticky lg:top-28">
              <h2 className="text-[1.7rem]">{t.document}</h2>
              {j.document ? (
                <>
                  <p className="mt-3 font-text text-[1.06rem] leading-relaxed text-ivory-100/75">{t.docLine(j.language, j.pages)}</p>
                  <div className="mt-7 flex flex-col gap-3">
                    <a href={j.document} target="_blank" rel="noopener" className="btn-gold w-full"><External /> {t.viewPdf}<span className="sr-only"> ({c.common.newTab})</span></a>
                    <a href={`${j.document}?download=1`} className="btn-outline-light w-full"><Download /> {t.downloadPdf}</a>
                  </div>
                </>
              ) : (
                <p className="mt-3 font-text text-[1.06rem] text-ivory-100/75">{t.unpublished}</p>
              )}
              <p className="mt-7 border-t border-ivory-100/15 pt-5 text-[0.9rem] leading-relaxed text-ivory-100/60">{t.precis}</p>
            </Reveal>
          </aside>
        </div>

        <div className="wrap mt-16">
          <nav aria-label={t.more} className="case-nav" data-noread="">
            {prev ? (
              <TLink to={`/judgements/${prev.slug}`} className="group">
                <span className="link-arrow text-gold-700"><ArrowLeft className="h-4 w-4 transition-transform duration-500 group-hover:-translate-x-1" /> {t.earlier}</span>
                <span className="mt-2 block font-display text-[1.5rem] leading-snug text-ink-900">{prev.title}</span>
              </TLink>
            ) : <span />}
            {next && (
              <TLink to={`/judgements/${next.slug}`} className="group sm:text-right">
                <span className="link-arrow text-gold-700">{t.later} <ArrowRight /></span>
                <span className="mt-2 block font-display text-[1.5rem] leading-snug text-ink-900">{next.title}</span>
              </TLink>
            )}
          </nav>

          {related.length > 0 && (
            <div className="mt-20">
              <Split as="h2" className="text-[2.2rem] sm:text-[3rem]">{t.related}</Split>
              <div className="mt-10 grid gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
                {related.map((r, k) => <Reveal key={r.id} delay={k * 110} className="h-full" style={{ '--stamp-delay': `${k * 0.16}s` }}><JudgementCard j={r} /></Reveal>)}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
