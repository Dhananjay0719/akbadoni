import { gsap, useMotion } from '../lib/motion';

const COLS = Array.from({ length: 10 }, (_, i) => 300 + i * 66.7);
const WINDOWS = [60, 120, 180, 1020, 1080, 1140];

/** Line drawing of a courthouse that builds itself, from the steps up, as it scrolls into view. */
export default function Courthouse({ className = '' }) {
  const ref = useMotion(({ el, q, reduced }) => {
    if (reduced) return;
    gsap
      .timeline({ scrollTrigger: { trigger: el, start: 'top 92%', end: 'top 30%', scrub: 0.8 } })
      .from(q('.ch-step'), { drawSVG: '50% 50%', stagger: 0.04, duration: 0.5, ease: 'none' })
      .from(q('.ch-base'), { drawSVG: 0, duration: 0.5, stagger: 0.015, ease: 'none' }, 0.25)
      .from(q('.ch-col'), { drawSVG: '100% 100%', duration: 0.7, stagger: 0.02, ease: 'none' }, 0.35)
      .from(q('.ch-top'), { drawSVG: '50% 50%', duration: 0.6, stagger: 0.05, ease: 'none' }, 0.95)
      .from(q('.ch-dome'), { drawSVG: 0, duration: 0.6, stagger: 0.04, ease: 'none' }, 1.25)
      .from(q('.ch-wing'), { drawSVG: 0, duration: 0.8, stagger: 0.02, ease: 'none' }, 0.5);
  });
  const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 1, vectorEffect: 'non-scaling-stroke', strokeLinejoin: 'round' };
  return (
    <svg ref={ref} viewBox="0 0 1200 330" className={className} aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMax meet">
      {/* steps */}
      {[0, 1, 2, 3, 4].map((i) => <path key={i} className="ch-step" d={`M${240 - i * 16} ${288 + i * 10}H${960 + i * 16}`} {...line} />)}
      <path className="ch-step" d="M0 329H1200" {...line} />
      {/* columns */}
      {COLS.map((x) => (
        <g key={x}>
          <path className="ch-base" d={`M${x - 17} 288v-7h34v7M${x - 13} 281v-6h26v6`} {...line} />
          <path className="ch-col" d={`M${x - 10} 275L${x - 9} 158M${x + 10} 275L${x + 9} 158`} {...line} />
          <path className="ch-col" d={`M${x - 5} 273L${x - 4.5} 160M${x} 273V160M${x + 5} 273L${x + 4.5} 160`} {...line} strokeWidth={0.6} opacity={0.6} />
          <path className="ch-base" d={`M${x - 12} 158h24M${x - 15} 152q-4-7 4-8h22q8 1 4 8q-4 5-8 0M${x - 15} 152q4 5 8 0M${x - 18} 144h36v-6h-36z`} {...line} />
        </g>
      ))}
      {/* entablature and pediment */}
      <path className="ch-top" d="M268 138H932M268 130H932M262 118H938M268 130V118M932 130V118" {...line} />
      <path className="ch-top" d="M252 112H948L600 38Z" {...line} />
      <path className="ch-top" d="M292 105H908L600 49Z" {...line} strokeWidth={0.7} opacity={0.7} />
      <path className="ch-top" d="M600 66v30M588 96h24M574 72h52M574 72l-8 16h16zM626 72l-8 16h16z" {...line} />
      {/* dome */}
      <path className="ch-dome" d="M520 62V40H680V62M512 40H688" {...line} />
      <path className="ch-dome" d="M526 40C526 10 560-8 600-8S674 10 674 40" {...line} transform="translate(0 2)" />
      <path className="ch-dome" d="M560 40C560 14 578-6 600-6M640 40C640 14 622-6 600-6M600 40V-6" {...line} strokeWidth={0.6} opacity={0.6} transform="translate(0 2)" />
      <path className="ch-dome" d="M590-6v-10h20v10M600-16v-26M600-42l22 6-22 6" {...line} transform="translate(0 2)" />
      {/* wings */}
      {[0, 1].map((k) => (
        <g key={k} transform={k ? 'translate(1200 0) scale(-1 1)' : undefined}>
          <path className="ch-wing" d="M20 329V182H252V288M12 182H252M12 174H252M20 174V166H252" {...line} />
        </g>
      ))}
      {WINDOWS.map((x) => (
        <g key={x}>
          <path className="ch-wing" d={`M${x - 14} 296v-44a14 14 0 0 1 28 0v44zM${x} 238v58M${x - 14} 264h28`} {...line} strokeWidth={0.8} opacity={0.75} />
          <path className="ch-wing" d={`M${x - 11} 222v-22h22v22zM${x} 200v22`} {...line} strokeWidth={0.8} opacity={0.75} />
        </g>
      ))}
    </svg>
  );
}
