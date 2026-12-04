// Optional e-mail notification for new enquiries, via Resend (https://resend.com).
// Enquiries are always stored and visible in the admin portal; e-mail is sent only when
// RESEND_API_KEY, ENQUIRY_FROM and ENQUIRY_TO are configured.

import { config } from './config.js';

export async function notifyEnquiry(e) {
  const { resendKey, from, to } = config.mail;
  if (!resendKey || !from || !to) return;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from,
      to: to.split(',').map((s) => s.trim()).filter(Boolean),
      reply_to: e.email,
      subject: `Website enquiry: ${e.subject}`.slice(0, 180),
      text: [`Name: ${e.name}`, `Email: ${e.email}`, `Phone: ${e.phone || '—'}`, `Subject: ${e.subject}`, '', e.message, '', `Received: ${e.createdAt}`].join('\n'),
    }),
  });
  if (!res.ok) throw new Error(`Resend responded ${res.status}`);
}
