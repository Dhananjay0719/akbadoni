// One day's page of the case diary as an A4 landscape PDF, ready to print.
// Text is set in Mukta, which carries both Latin and Devanagari, so a party name may be typed
// in English, Hindi or a mix of the two. Unused ruled lines are left for handwriting in court.

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import PDFDocument from 'pdfkit';
import { RESOLVED, dayOfYear, daysInYear } from '../../shared/diary.js';

const FONTS = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fonts');
const font = (f) => path.join(FONTS, f);

const INK = '#16201c';
const MUTED = '#5d6962';
const BRASS = '#8a6a2f';
const RULE = '#c9c2b0';
const MARGIN_RED = '#b4443f';
const TINT = '#f4efe2';

const LABELS = {
  en: {
    locale: 'en-IN',
    title: 'Case Diary',
    columns: ['S.No.', 'Previous Date', 'Court', 'Case No', 'Party Name', 'Section', 'Stage', 'Next Date'],
    cases: (n) => `${n} ${n === 1 ? 'case' : 'cases'}`,
    day: (n, total) => `Day ${n} of ${total}`,
    none: 'No cases are listed on this date.',
    confidential: 'Private and confidential',
    page: (a, b) => `Page ${a} of ${b}`,
    stages: {},
  },
  hi: {
    locale: 'hi-IN',
    title: 'केस डायरी',
    columns: ['क्र.सं.', 'पूर्व तिथि', 'न्यायालय', 'वाद संख्या', 'पक्षकार', 'धारा', 'चरण', 'अगली तिथि'],
    cases: (n) => `${n} ${n === 1 ? 'मामला' : 'मामले'}`,
    day: (n, total) => `दिवस ${n} / ${total}`,
    none: 'इस तिथि पर कोई मामला सूचीबद्ध नहीं है।',
    confidential: 'निजी एवं गोपनीय',
    page: (a, b) => `पृष्ठ ${a} / ${b}`,
    stages: { Appearance: 'उपस्थिति', Charge: 'आरोप', 'Prosecution Evidence': 'अभियोजन साक्ष्य', 'Statement under Section 313': 'धारा 313 के अंतर्गत बयान', 'Defence Evidence': 'बचाव साक्ष्य', Argument: 'बहस', Judgement: 'निर्णय', Objection: 'आपत्ति', 'Written Statement': 'लिखित कथन', Resolved: 'निस्तारित' },
  },
};

const NAME_HI = 'अजय कुमार बडोनी';
const ROLE_HI = { Advocate: 'अधिवक्ता', 'Ex Chief Legal Aid Defence Counsel, Dehradun': 'पूर्व चीफ लीगल एड डिफेन्स काउन्सिल, देहरादून' };

const isHindi = (s) => /[ऀ-ॿ]/.test(s);
const dmy = (iso) => (iso ? iso.split('-').reverse().join('.') : '');

export function diaryPdf({ date, rows, settings: s = {}, lang = 'en' }) {
  const L = LABELS[lang] || LABELS.en;
  const doc = new PDFDocument({
    size: 'A4',
    layout: 'landscape',
    margin: 0,
    bufferPages: true,
    font: font('Mukta-Regular.ttf'),
    info: { Title: `${L.title} ${dmy(date)}`, Author: s.name || 'Ajay Kumar Badoni' },
  });
  doc.registerFont('text', font('Mukta-Regular.ttf'));
  doc.registerFont('bold', font('Mukta-SemiBold.ttf'));
  doc.registerFont('display', font('BodoniModa-Medium.ttf'));
  doc.registerFont('script', font('Pinyon-CaseDiary.ttf'));

  const W = doc.page.width;
  const H = doc.page.height;
  const X = 36;
  const inner = W - X * 2;
  const bottom = H - 40;
  const cols = [38, 76, 140, 112, 170, 92, 76, inner - 704];
  const xs = cols.reduce((a, w) => [...a, a[a.length - 1] + w], [X]);
  const PAD = 7;
  const MIN_ROW = 27;

  const name = lang === 'hi' ? NAME_HI : s.name || 'Ajay Kumar Badoni';
  const designation = s.designation || 'Advocate';
  const role = s.roles?.[0] || '';
  const credit = [designation, role].filter(Boolean).map((t) => (lang === 'hi' ? ROLE_HI[t] || t : t)).join('  ·  ');
  const contact = [s.contact?.phone, s.contact?.email].filter(Boolean).join('   ·   ');
  const longDate = new Intl.DateTimeFormat(L.locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));

  const display = (text, size) => (isHindi(text) ? doc.font('bold').fontSize(size * 0.94) : doc.font('display').fontSize(size));
  const line = (text, x, y, opts = {}) => doc.text(text, x, y, { lineBreak: false, ...opts });

  function letterhead() {
    doc.rect(0, 0, W, 7).fill(INK);
    doc.rect(0, 7, W, 1.4).fill(BRASS);
    doc.fillColor(INK);
    display(name, 21);
    line(name, X, 24);
    doc.font('text').fontSize(8.6).fillColor(MUTED);
    line(credit, X, 53);
    doc.fillColor(BRASS);
    if (lang === 'hi') doc.font('bold').fontSize(20);
    else doc.font('script').fontSize(29);
    const tw = doc.widthOfString(L.title);
    line(L.title, W - X - tw - (lang === 'hi' ? 0 : 4), lang === 'hi' ? 22 : 11);
    doc.font('text').fontSize(8.6).fillColor(MUTED);
    const cw = doc.widthOfString(contact);
    line(contact, W - X - cw, 53);
    doc.moveTo(X, 72).lineTo(W - X, 72).lineWidth(1.2).stroke(BRASS);
    doc.moveTo(X, 74.6).lineTo(W - X, 74.6).lineWidth(0.4).stroke(BRASS);
    doc.fillColor(INK);
    display(longDate, 14.5);
    line(longDate, X, 82);
    doc.font('text').fontSize(9).fillColor(MUTED);
    const meta = `${L.day(dayOfYear(date), daysInYear(Number(date.slice(0, 4))))}   ·   ${L.cases(rows.length)}`;
    line(meta, W - X - doc.widthOfString(meta), 86);
    return columnHeads(108);
  }

  function columnHeads(y) {
    const h = 23;
    doc.rect(X, y, inner, h).fill(INK);
    doc.font('bold').fontSize(9).fillColor('#f2e6c4');
    L.columns.forEach((c, i) => line(c, xs[i] + PAD, y + 5.2, { width: cols[i] - PAD * 2, align: i === 0 ? 'center' : 'left' }));
    return y + h;
  }

  function grid(top, end) {
    doc.lineWidth(0.5).strokeColor(RULE);
    for (let i = 2; i < xs.length - 1; i += 1) doc.moveTo(xs[i], top).lineTo(xs[i], end).stroke();
    // The ledger's red margin, after the serial number.
    doc.lineWidth(0.6).strokeColor(MARGIN_RED);
    doc.moveTo(xs[1] - 1.1, top).lineTo(xs[1] - 1.1, end).stroke();
    doc.moveTo(xs[1] + 1.1, top).lineTo(xs[1] + 1.1, end).stroke();
    doc.lineWidth(0.8).strokeColor(INK).rect(X, top, inner, end - top).stroke();
  }

  let y = letterhead();
  let top = y;

  const cells = (r, i) => [
    { t: String(i + 1), f: 'bold', align: 'center' },
    { t: dmy(r.prevDate) },
    { t: r.court },
    { t: r.caseNo },
    { t: r.party, f: 'bold' },
    { t: r.section || '' },
    { t: L.stages[r.stage] || r.stage },
    { t: r.stage === RESOLVED ? '—' : dmy(r.nextDate), f: 'bold' },
  ];

  rows.forEach((r, i) => {
    const cs = cells(r, i);
    let h = MIN_ROW;
    cs.forEach((c, k) => {
      doc.font(c.f || 'text').fontSize(10);
      h = Math.max(h, doc.heightOfString(c.t || ' ', { width: cols[k] - PAD * 2, lineGap: -2 }) + 10);
    });
    if (y + h > bottom) {
      grid(top, y);
      doc.addPage();
      doc.rect(0, 0, W, 7).fill(INK);
      doc.rect(0, 7, W, 1.4).fill(BRASS);
      doc.font('bold').fontSize(9).fillColor(MUTED);
      line(`${name}   ·   ${L.title}   ·   ${longDate}`, X, 20);
      y = columnHeads(38);
      top = y;
    }
    if (r.stage === RESOLVED) doc.rect(X, y, inner, h).fill(TINT);
    doc.fillColor(INK);
    cs.forEach((c, k) => {
      doc.font(c.f || 'text').fontSize(10).fillColor(INK);
      doc.text(c.t || '', xs[k] + PAD, y + 5.5, { width: cols[k] - PAD * 2, align: c.align || 'left', lineGap: -2 });
    });
    y += h;
    doc.moveTo(X, y).lineTo(W - X, y).lineWidth(0.5).stroke(RULE);
  });

  if (!rows.length) {
    doc.font('text').fontSize(10).fillColor(MUTED);
    line(L.none, xs[1] + PAD + 4, y + 6);
    y += MIN_ROW;
    doc.moveTo(X, y).lineTo(W - X, y).lineWidth(0.5).stroke(RULE);
  }
  while (y + MIN_ROW <= bottom) {
    y += MIN_ROW;
    doc.moveTo(X, y).lineTo(W - X, y).lineWidth(0.5).stroke(RULE);
  }
  grid(top, y);

  const { count } = doc.bufferedPageRange();
  for (let i = 0; i < count; i += 1) {
    doc.switchToPage(i);
    doc.font('text').fontSize(8).fillColor(MUTED);
    line(L.confidential, X, H - 29);
    const p = L.page(i + 1, count);
    line(p, W - X - doc.widthOfString(p), H - 29);
  }

  return new Promise((resolve, reject) => {
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.end();
  });
}
