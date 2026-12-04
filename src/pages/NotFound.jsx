import { useLang } from '../lib/i18n';
import { usePageMeta } from '../lib/hooks';
import { TLink } from '../lib/nav';

/** The scales tip, rock, and settle out of balance. */
export default function NotFound() {
  const { c } = useLang();
  const t = c.notFound;
  usePageMeta(t.meta);
  return (
    <section className="dark-texture grain relative flex min-h-screen items-center overflow-hidden pb-20 pt-36 text-ivory-50">
      <div className="wrap relative z-10 text-center">
        <svg viewBox="0 0 420 320" className="mx-auto w-full max-w-[26rem] text-gold-300" aria-hidden="true" focusable="false">
          <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M210 60v218M150 306h120M164 292h92v14M178 278h64v14" />
            <circle cx="210" cy="50" r="9" />
            <g className="nf-beam">
              <path d="M80 74h260" strokeWidth="3" />
              <g className="nf-pan" style={{ transformOrigin: '80px 74px' }}><path d="M80 74 46 168M80 74l34 94M38 168h84c0 26-18 38-42 38s-42-12-42-38z" /></g>
              <g className="nf-pan" style={{ transformOrigin: '340px 74px' }}><path d="M340 74l-34 94M340 74l34 94M298 168h84c0 26-18 38-42 38s-42-12-42-38z" /></g>
            </g>
          </g>
        </svg>
        <p className="eyebrow mt-8 text-gold-400">{t.tag}</p>
        <h1 className="mt-4 text-[3rem] sm:text-[4.6rem]">{t.title}</h1>
        <p className="body-text mx-auto mt-5 max-w-md text-ivory-100/75">{t.text}</p>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <TLink to="/" className="btn-gold">{t.home}</TLink>
          <TLink to="/judgements" className="btn-outline-light">{t.browse}</TLink>
        </div>
      </div>
    </section>
  );
}
