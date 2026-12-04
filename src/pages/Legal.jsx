import { PageHeader, Reveal } from '../components/ui';
import { useLang } from '../lib/i18n';
import { usePageMeta } from '../lib/hooks';
import { useSite } from '../lib/site';
import { features } from '../lib/features';

function Prose({ body, on }) {
  return (
    <section className="paper py-16 sm:py-24">
      <div className="wrap">
        <div className="max-w-[44rem]">
          {/* an entry may name a feature (third item): it is shown only while that feature is on */}
          {body.filter(([, , feature]) => !feature || on[feature]).map(([tag, content], i) => {
            if (tag === 'h2') return <Reveal as="h2" key={i} className="mt-14 text-[2rem] text-ink-900">{content}</Reveal>;
            if (tag === 'ul') {
              return (
                <ul key={i} className="mt-6 space-y-3.5">
                  {content.map((x) => (
                    <Reveal as="li" key={x} className="body-text flex gap-4 text-stone-600"><span className="mt-[0.95rem] h-px w-5 shrink-0 bg-gold-500" aria-hidden="true" /><span>{x}</span></Reveal>
                  ))}
                </ul>
              );
            }
            return <Reveal as="p" key={i} className={`body-text text-stone-600 text-pretty ${i ? 'mt-5' : ''}`}>{content}</Reveal>;
          })}
        </div>
      </div>
    </section>
  );
}

function LegalPage({ page }) {
  const { data } = useSite();
  const { c } = useLang();
  const t = c.legal[page];
  const name = data.settings.name;
  usePageMeta(`${t.title} — ${name}, ${c.common.advocate}`);
  return (
    <>
      <PageHeader eyebrow={c.legal.eyebrow} title={t.title} crumbs={[[t.crumb || t.title]]} vignette="scales" />
      <Prose body={t.body(name)} on={{ ...features, enquiryMail: Boolean(data.enquiryMail) }} />
    </>
  );
}

export const Disclaimer = () => <LegalPage page="disclaimer" />;
export const Privacy = () => <LegalPage page="privacy" />;
