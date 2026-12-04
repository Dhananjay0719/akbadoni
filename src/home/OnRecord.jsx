import JudgementCard from '../components/JudgementCard';
import { ArrowRight } from '../components/Icons';
import { Reveal, SectionHeading } from '../components/ui';
import { useLang } from '../lib/i18n';
import { gsap, useMotion } from '../lib/motion';
import { TLink } from '../lib/nav';

/** Judgements dealt on to the table like papers from a file. */
export default function OnRecord({ judgements, no }) {
  const { c } = useLang();
  const ref = useMotion(({ q, reduced }) => {
    if (reduced) return undefined;
    q('.deal').forEach((el, i) => {
      gsap.fromTo(
        el,
        { y: 90, x: (i % 3) * -36, rotate: -5 + (i % 3) * 4.5 },
        { y: 0, x: 0, rotate: 0, duration: 1.35, delay: (i % 3) * 0.1, scrollTrigger: { trigger: el, start: 'top 94%', once: true } },
      );
    });
    return undefined;
  });
  if (!judgements.length) return null;
  const featured = judgements.filter((j) => j.featured);
  const list = (featured.length >= 3 ? featured : judgements).slice(0, 6);
  return (
    <section ref={ref} className="record paper-deep" aria-labelledby="record-title">
      <div className="wrap">
        <SectionHeading no={no} id="record-title" eyebrow={c.home.judgementsEyebrow} title={c.home.judgementsTitle} intro={c.home.judgementsIntro} />
        <div className="mt-16 grid gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
          {list.map((j, i) => (
            <div key={j.id} className="deal" style={{ '--stamp-delay': `${(i % 3) * 0.16}s` }}>
              <Reveal className="h-full" delay={(i % 3) * 100}><JudgementCard j={j} /></Reveal>
            </div>
          ))}
        </div>
        <Reveal className="mt-16 text-center">
          <TLink to="/judgements" className="btn-ink">{c.home.judgementsAll(judgements.length)} <ArrowRight /></TLink>
        </Reveal>
      </div>
    </section>
  );
}
