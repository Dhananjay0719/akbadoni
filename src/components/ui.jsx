import { useLang } from '../lib/i18n';
import { useReveal } from '../lib/hooks';
import { TLink } from '../lib/nav';
import Guilloche from './Guilloche';
import { ChevronRight } from './Icons';
import Split from './Split';
import Vignette from './Vignette';

export function Reveal({ as: Tag = 'div', className = '', delay = 0, children, style, ...rest }) {
  const ref = useReveal();
  return (
    <Tag ref={ref} className={`reveal ${className}`} style={delay ? { ...style, transitionDelay: `${delay}ms` } : style} {...rest}>
      {children}
    </Tag>
  );
}

/** Small label above a heading: "§ 3 — Areas of practice". */
export function Eyebrow({ no, children, tone = 'light', align = 'left', className = '' }) {
  const color = tone === 'dark' ? 'text-gold-400' : 'text-gold-700';
  return (
    <Reveal as="p" className={`eyebrow flex items-center gap-3 ${align === 'center' ? 'justify-center' : ''} ${color} ${className}`}>
      {no ? <span className="shrink-0 whitespace-nowrap font-display text-[1.15rem] normal-case not-italic leading-none tracking-normal" aria-hidden="true">§ {no}</span> : null}
      <span className="rule reveal-line !w-10 !bg-current opacity-60" aria-hidden="true" />
      <span>{children}</span>
    </Reveal>
  );
}

export function SectionHeading({ no, eyebrow, title, intro, tone = 'light', align = 'left', id, as = 'h2', className = '' }) {
  const dark = tone === 'dark';
  return (
    <div className={`${align === 'center' ? 'mx-auto text-center' : ''} max-w-3xl ${className}`}>
      {eyebrow && <Eyebrow no={no} tone={tone} align={align}>{eyebrow}</Eyebrow>}
      <Split as={as} id={id} className={`mt-5 text-[2.5rem] sm:text-[3.3rem] lg:text-[4rem] ${dark ? 'text-ivory-50' : 'text-ink-900'}`}>{title}</Split>
      {intro && <Reveal as="p" delay={120} className={`body-text mt-6 max-w-2xl text-pretty ${align === 'center' ? 'mx-auto' : ''} ${dark ? 'text-ivory-100/72' : 'text-stone-600'}`}>{intro}</Reveal>}
    </div>
  );
}

/** Dark band at the top of every inner page (sits under the transparent header). */
export function PageHeader({ eyebrow, title, intro, crumbs = [], vignette = 'scales', children }) {
  const { c } = useLang();
  return (
    <section className="page-header dark-texture grain">
      <span className="page-header-beam" aria-hidden="true" />
      <div className="page-header-art" aria-hidden="true">
        <div className="animate-spin-slow"><Guilloche preset="ring" width={0.5} opacity={0.5} className="w-full" /></div>
        <Vignette name={vignette} className="absolute inset-[17%] h-[66%] w-[66%] text-gold-300/80" />
      </div>
      <div className="wrap relative z-10">
        {crumbs.length > 0 && (
          <nav aria-label={c.common.breadcrumb} className="mb-9">
            <ol className="flex flex-wrap items-center gap-1.5 text-[0.86rem] text-ivory-100/60">
              <li><TLink to="/" className="footer-link">{c.common.home}</TLink></li>
              {crumbs.map(([label, to]) => (
                <li key={label} className="flex items-center gap-1.5">
                  <ChevronRight className="h-3.5 w-3.5 opacity-60" />
                  {to ? <TLink to={to} className="footer-link">{label}</TLink> : <span aria-current="page" className="text-ivory-100/85">{label}</span>}
                </li>
              ))}
            </ol>
          </nav>
        )}
        <div className="max-w-[46rem]">
          {eyebrow && <Eyebrow tone="dark">{eyebrow}</Eyebrow>}
          <Split as="h1" delay={0.1} start="top bottom" className="mt-6 text-[2.75rem] leading-[1.04] sm:text-[3.8rem] lg:text-[4.8rem]">{title}</Split>
          {intro && <Reveal as="p" delay={260} className="body-text mt-7 max-w-2xl text-ivory-100/74 text-pretty">{intro}</Reveal>}
          {children}
        </div>
      </div>
      <div className="hairline absolute inset-x-0 bottom-0" aria-hidden="true" />
    </section>
  );
}

export function EmptyState({ title, children }) {
  return (
    <div className="border border-dashed border-ink-900/20 bg-white/60 px-6 py-16 text-center">
      <p className="font-display text-2xl text-ink-900">{title}</p>
      {children && <div className="mx-auto mt-3 max-w-md font-text text-[1.06rem] text-stone-600">{children}</div>}
    </div>
  );
}

export function Chip({ children, tone = 'light' }) {
  return (
    <span className={`chip inline-flex items-center border px-2.5 py-1 text-[0.82rem] font-medium leading-snug ${tone === 'dark' ? 'border-gold-400/35 text-gold-300' : 'border-gold-600/30 bg-gold-100/60 text-gold-700'}`}>
      {children}
    </span>
  );
}
