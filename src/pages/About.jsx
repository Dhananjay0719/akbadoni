import GalleryGrid from '../components/Gallery';
import Guilloche from '../components/Guilloche';
import { ArrowRight } from '../components/Icons';
import JudgementCard from '../components/JudgementCard';
import Split from '../components/Split';
import { ChamberFrame } from '../home/HeroFrame';
import { PageHeader, Reveal } from '../components/ui';
import { useLang } from '../lib/i18n';
import { roman } from '../lib/format';
import { usePageMeta } from '../lib/hooks';
import { gsap, useMotion } from '../lib/motion';
import { TLink } from '../lib/nav';
import { useSite } from '../lib/site';

function Block({ id, no, title, children }) {
  return (
    <section aria-labelledby={id} className="profile-block">
      <span className="hairline reveal-line-host" aria-hidden="true" />
      <div className="grid gap-x-10 gap-y-6 md:grid-cols-12">
        <div className="md:col-span-4 lg:col-span-12 xl:col-span-4">
          <Reveal as="span" className="font-display text-[1.1rem] text-gold-600" aria-hidden="true">§ {no}</Reveal>
          <Split as="h2" id={id} className="mt-2 text-[2rem] leading-[1.15]">{title}</Split>
        </div>
        <div className="md:col-span-8 lg:col-span-12 xl:col-span-8">{children}</div>
      </div>
    </section>
  );
}

function List({ items }) {
  return (
    <ul className="space-y-3.5">
      {items.map((x, i) => (
        <Reveal as="li" key={x} delay={i * 70} className="flex gap-4 font-text text-[1.14rem] leading-[1.6] text-stone-600">
          <span className="mt-[0.85rem] h-px w-5 shrink-0 bg-gold-500" aria-hidden="true" />
          <span>{x}</span>
        </Reveal>
      ))}
    </ul>
  );
}

export default function About() {
  const { data } = useSite();
  const { c } = useLang();
  const s = data.settings;
  const a = c.about;
  usePageMeta(a.meta(s.name));
  const featured = data.judgements.filter((j) => j.featured);
  const notable = (featured.length ? featured : data.judgements).slice(0, 3);
  const photos = [...data.gallery.filter((g) => g.featured), ...data.gallery.filter((g) => !g.featured)].slice(0, 4);

  const ref = useMotion(({ q, reduced }) => {
    if (reduced) return undefined;
    const p = q('.profile-portrait');
    const enter = { trigger: p, start: 'top 82%', once: true };
    // the photograph rises into place as its gilt moulding is drawn and the keystone set
    gsap.fromTo(q('.profile-frame'), { yPercent: 6, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.6, scrollTrigger: enter });
    gsap.fromTo(q('.profile-frame .hf-draw'), { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.9, ease: 'power2.inOut', stagger: 0.06, delay: 0.25, scrollTrigger: enter });
    gsap.fromTo(q('.profile-frame .hf-key'), { scale: 0, opacity: 0, transformOrigin: '50% 50%' }, { scale: 1, opacity: 1, duration: 0.9, ease: 'back.out(2)', delay: 0.2, scrollTrigger: enter });
    gsap.to(q('.profile-ring'), { rotate: 60, ease: 'none', scrollTrigger: { trigger: p, start: 'top bottom', end: 'bottom top', scrub: 1 } });
    return undefined;
  });

  let n = 0;
  const no = () => {
    n += 1;
    return n;
  };
  const stats = (s.highlights || []).filter((h) => h.value).slice(0, 3);

  return (
    <>
      <PageHeader eyebrow={a.eyebrow} title={s.name} intro={a.intro(s.designation, s.experienceYears, s.location)} crumbs={[[a.crumb]]} vignette="column" />

      <section ref={ref} className="paper overflow-clip py-20 sm:py-28">
        <div className="wrap grid gap-16 lg:grid-cols-12">
          <aside className="lg:col-span-4">
            <figure className="profile-portrait lg:sticky lg:top-28">
              <div className="profile-ring" aria-hidden="true"><Guilloche preset="outer" tone="gold" width={0.6} opacity={0.65} className="w-full" /></div>
              <div className="profile-frame">
                <ChamberFrame alt={c.hero.chamber(s.name)} still sizes="(min-width: 1024px) 24rem, 82vw" />
              </div>
              <figcaption className="profile-plate">
                <span className="block font-name text-[1.45rem] leading-tight">{s.name}</span>
                {s.roles?.[0] && <span className="mt-1 block text-[0.86rem] leading-snug">{s.roles[0]}</span>}
              </figcaption>
            </figure>
          </aside>

          <div className="lg:col-span-8">
            <Block id="overview" no={no()} title={a.overview}>
              {(s.bio || []).map((p, i) => <Reveal as="p" key={i} className={`body-text text-stone-600 text-pretty ${i ? 'mt-6' : ''}`}>{p}</Reveal>)}
            </Block>

            {(stats.length > 0 || s.roles?.length > 0) && (
              <Block id="experience" no={no()} title={a.experience}>
                {stats.length > 0 && (
                  <dl className="profile-stats">
                    {stats.map((h, i) => (
                      <Reveal key={i} delay={i * 90} className="flex flex-col-reverse justify-end">
                        <dt className="mt-2 text-[0.95rem] leading-snug text-stone-600">{h.label}</dt>
                        <dd className={`foil foil-dark font-display font-medium leading-[1.15] ${h.value.length > 5 ? 'text-[1.9rem]' : 'text-[3.4rem]'}`}>{h.value}</dd>
                      </Reveal>
                    ))}
                  </dl>
                )}
                {s.roles?.length > 0 && (
                  <Reveal className="certificate">
                    <span className="certificate-band guilloche-band" aria-hidden="true" />
                    <div className="px-6 py-7 text-center sm:px-10">
                      <h3 className="caps font-sans text-[0.76rem] font-medium !tracking-[0.2em] text-gold-700">{a.office}</h3>
                      {s.roles.map((r) => <p key={r} className="mt-3 font-display text-[1.6rem] leading-snug text-ink-900 text-balance sm:text-[1.95rem]">{r}</p>)}
                    </div>
                    <span className="certificate-band guilloche-band" aria-hidden="true" />
                  </Reveal>
                )}
              </Block>
            )}

            {s.practiceAreas?.length > 0 && (
              <Block id="practice" no={no()} title={a.practice}>
                <ol className="profile-areas">
                  {s.practiceAreas.map((p, i) => (
                    <Reveal as="li" key={p.id} delay={(i % 2) * 70}>
                      <TLink to={`/practice-areas#${p.id}`}>
                        <span className="w-10 shrink-0 font-display text-[1rem] text-gold-600" aria-hidden="true">{roman(i)}</span>
                        <span className="font-display text-[1.32rem] leading-snug">{p.title}</span>
                        <ArrowRight className="ml-auto h-4 w-4 shrink-0" />
                      </TLink>
                    </Reveal>
                  ))}
                </ol>
                <Reveal className="mt-7"><TLink to="/practice-areas" className="link-arrow text-ink-900 hover:text-gold-700">{a.practiceMore} <ArrowRight /></TLink></Reveal>
              </Block>
            )}

            {s.courts?.length > 0 && <Block id="courts" no={no()} title={a.courts}><List items={s.courts} /></Block>}
            {s.enrolment && <Block id="enrolment" no={no()} title={a.enrolment}><p className="body-text text-stone-600">{s.enrolment}</p></Block>}
            {s.education?.length > 0 && <Block id="education" no={no()} title={a.education}><List items={s.education} /></Block>}
            {s.associations?.length > 0 && <Block id="associations" no={no()} title={a.associations}><List items={s.associations} /></Block>}
            {s.publications?.length > 0 && <Block id="publications" no={no()} title={a.publications}><List items={s.publications} /></Block>}
          </div>
        </div>
      </section>

      {notable.length > 0 && (
        <section className="paper-deep overflow-clip py-20 sm:py-28" aria-labelledby="notable">
          <div className="wrap">
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
              <Split as="h2" id="notable" className="text-[2.4rem] sm:text-[3.2rem]">{a.notable}</Split>
              <TLink to="/judgements" className="link-arrow shrink-0 text-ink-900 hover:text-gold-700">{a.allJudgements} <ArrowRight /></TLink>
            </div>
            <div className="mt-12 grid gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
              {notable.map((j, i) => <Reveal key={j.id} delay={i * 110} className="h-full" style={{ '--stamp-delay': `${i * 0.16}s` }}><JudgementCard j={j} /></Reveal>)}
            </div>
          </div>
        </section>
      )}

      {photos.length > 0 && (
        <section className="dark-texture grain relative py-20 text-ivory-50 sm:py-28" aria-labelledby="journey">
          <div className="wrap relative z-10">
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
              <Split as="h2" id="journey" className="text-[2.4rem] sm:text-[3.2rem]">{a.gallery}</Split>
              <TLink to="/gallery" className="link-arrow shrink-0 text-gold-300 hover:text-gold-200">{a.viewGallery} <ArrowRight /></TLink>
            </div>
            <div className="mt-12"><GalleryGrid items={photos} tone="dark" row={14} /></div>
          </div>
        </section>
      )}
    </>
  );
}
