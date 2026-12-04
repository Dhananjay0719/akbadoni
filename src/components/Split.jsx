import { useLang } from '../lib/i18n';
import { gsap, onStage, SplitText, useMotion } from '../lib/motion';

function SplitInner({ as: Tag, delay, by, start, className, children, ...rest }) {
  const ref = useMotion(({ el, reduced }) => {
    if (reduced) {
      el.dataset.splitReady = '';
      return undefined;
    }
    let split;
    const off = onStage(() => {
      split = SplitText.create(el, {
        type: by === 'words' ? 'lines,words' : 'lines',
        mask: 'lines',
        linesClass: 'split-line',
        autoSplit: true,
        onSplit(self) {
          el.dataset.splitReady = '';
          return gsap.from(by === 'words' ? self.words : self.lines, {
            yPercent: 118,
            rotate: by === 'words' ? 0 : 1.2,
            transformOrigin: '0% 100%',
            duration: 1.25,
            delay,
            stagger: by === 'words' ? 0.05 : 0.1,
            scrollTrigger: { trigger: el, start, once: true },
          });
        },
      });
    });
    return () => {
      off();
      split?.revert();
    };
  });
  return (
    <Tag ref={ref} data-split="" className={className} {...rest}>
      {children}
    </Tag>
  );
}

/** Text that rises line by line out of a mask when it scrolls into view. */
export default function Split({ as = 'h2', delay = 0, by = 'lines', start = 'top 88%', className = '', children, ...rest }) {
  const { lang } = useLang();
  // Split text owns its DOM, so a new language or new text gets a fresh element.
  return (
    <SplitInner key={`${lang}:${typeof children === 'string' ? children : ''}`} as={as} delay={delay} by={by} start={start} className={className} {...rest}>
      {children}
    </SplitInner>
  );
}
