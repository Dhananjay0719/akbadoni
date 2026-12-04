// E-mail notification for new enquiries, via Resend (https://resend.com). Enquiries are always
// stored and visible in the admin portal; a copy is e-mailed only when RESEND_API_KEY,
// ENQUIRY_FROM and ENQUIRY_TO are configured (`npm run set-mail` sets them on the live site).

import { config } from './config.js';

export const mailConfigured = () => Boolean(config.mail.resendKey && config.mail.from && config.mail.to);

const oneLine = (s) => String(s || '').replace(/\s+/g, ' ').trim();

function received(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })} IST`;
}

/** The e-mail for one enquiry, as Resend takes it. Pressing Reply answers the person who wrote. */
export function enquiryEmail(e) {
  const { from, to } = config.mail;
  const when = received(e.createdAt);
  const footer = [
    when && `Received ${when} through the contact form on the website.`,
    `Reply to this e-mail to answer ${oneLine(e.name)}.`,
    config.siteUrl && `All enquiries: ${config.siteUrl}/admin/enquiries`,
  ].filter(Boolean);
  return {
    from,
    to: to.split(',').map((s) => s.trim()).filter(Boolean),
    reply_to: e.email,
    subject: `Website enquiry: ${oneLine(e.subject)}`.slice(0, 180),
    text: [`Name: ${e.name}`, `E-mail: ${e.email}`, `Telephone: ${e.phone || '—'}`, `Subject: ${oneLine(e.subject)}`, '', e.message, '', '—', ...footer].join('\n'),
  };
}

export async function notifyEnquiry(e) {
  if (!mailConfigured()) return;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${config.mail.resendKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(enquiryEmail(e)),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Resend responded ${res.status}`);
}
