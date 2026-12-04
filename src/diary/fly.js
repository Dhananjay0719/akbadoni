// A slip of paper carries a case from its row to the date it has been given.
import { gsap, reducedMotion } from '../lib/motion';

const visible = (el) => {
  const r = el?.getBoundingClientRect();
  return r && r.width > 0 && r.bottom > 0 && r.top < window.innerHeight ? el : null;
};

export function flySlip(from, date, { party, label }) {
  if (reducedMotion() || !from) return;
  const find = (k) => visible(document.querySelector(`[data-fly="${k}"]`));
  const to = find(date) || find('calendar') || find('calendar-m');
  if (!to) return;
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  const slip = document.createElement('div');
  slip.className = 'd-slip no-print';
  const name = document.createElement('b');
  name.textContent = party;
  const when = document.createElement('span');
  when.textContent = label;
  slip.append(name, when);
  document.body.append(slip);
  const w = slip.offsetWidth;
  const h = slip.offsetHeight;
  const x0 = Math.min(Math.max(a.left + a.width / 2 - w / 2, 8), window.innerWidth - w - 8);
  const y0 = a.top + a.height / 2 - h / 2;
  const x1 = b.left + b.width / 2 - w / 2;
  const y1 = b.top + b.height / 2 - h / 2;
  const t = gsap.timeline({ onComplete: () => slip.remove() });
  t.fromTo(slip, { x: x0, y: y0, scale: 0.7, opacity: 0, rotateZ: 0, rotateX: 50 }, { y: y0 - 34, scale: 1, opacity: 1, rotateZ: -3, rotateX: 0, duration: 0.4, ease: 'power3.out' })
    .to(slip, { x: x1, duration: 0.75, ease: 'power2.inOut' }, 0.46)
    .to(slip, { y: y1, duration: 0.75, ease: 'power3.in' }, 0.46)
    .to(slip, { scale: 0.16, rotateZ: 10, duration: 0.75, ease: 'power3.in' }, 0.46)
    .to(slip, { opacity: 0, duration: 0.14 }, 1.1)
    .add(() => {
      to.classList.remove('is-hit');
      void to.offsetWidth;
      to.classList.add('is-hit');
      setTimeout(() => to.classList.remove('is-hit'), 1200);
    }, 1.12);
}
