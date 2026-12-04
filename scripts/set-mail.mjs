// Switch on e-mail for new website enquiries: each enquiry sent through the contact form is then
// also e-mailed to the office, with Reply going to the person who wrote. Enquiries stay in the
// website administration (/admin/enquiries) as before.
//
//   npm run set-mail                            e-mails go to ADMIN_EMAIL (akbadoni1971@gmail.com)
//   npm run set-mail -- someone@example.com     or to other addresses (separate several with commas)
//
// The e-mails are sent through Resend (https://resend.com; its free plan is ample). Its API key is
// pasted here, hidden, and saved only in the Vercel project's production settings, marked
// sensitive. A test e-mail goes out first, so a key or an address that does not work changes
// nothing. Then the live site is rebuilt so the settings take effect.
//
// The e-mails come from enquiry@ajaykumarbadoni.com once that domain is verified in the Resend
// account (resend.com/domains: three DNS records where the domain's DNS is kept). Until then they
// come from Resend's own address, onboarding@resend.dev, which Resend delivers only to the e-mail
// address the Resend account was opened with. So open the account with the address the enquiries
// should go to, or verify the domain. Run this again after verifying it to change the sender.
//
// To stop the e-mails: remove RESEND_API_KEY from the project's settings on vercel.com and
// redeploy. Needs this folder linked to the Vercel project and the CLI signed in (lib/live.mjs).
import { config } from '../server/config.js';
import { askHidden, checkSignedIn, endPrompts, HOST, rebuildLive, say, SITE, step, stop, vercel } from './lib/live.mjs';

const RESEND = 'https://api.resend.com';
const NAME = 'Website enquiries';
const EMAIL = /^[^\s@,<>]+@[^\s@,<>]+\.[^\s@,<>]+$/;

const TEST = [
  `This is a test from ${SITE}.`,
  '',
  'From now on, every enquiry sent through the contact form on the website will also arrive in this inbox. Press Reply in such an e-mail to answer the person who wrote.',
  '',
  `All enquiries also stay in the website administration: ${SITE}/admin/enquiries`,
  '',
  'If this message was in Spam, please mark it "Not spam" so that enquiries reach the inbox.',
].join('\n');

if (!process.stdin.isTTY) stop('Run this in a terminal window:  npm run set-mail');

const to = (process.argv[2] || config.admin.email)
  .split(',')
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);
if (!to.length || !to.every((a) => EMAIL.test(a))) stop(`Not an e-mail address: ${process.argv[2] || config.admin.email}`);

say('\nE-mail for new enquiries from the website');
say(`Enquiries will be sent to:  ${to.join(', ')}`);
say(`Website:                    ${SITE}`);
say('\nPaste a Resend API key (resend.com → API Keys → Create API key). It begins with re_.');
say('Nothing is shown while you type or paste except dots.\n');

let key = null;
while (key === null) {
  const entry = await askHidden('Resend API key:  ');
  if (entry === null) stop('Cancelled. Nothing was changed.');
  const k = entry.trim();
  if (/^re_[A-Za-z0-9_-]{10,}$/.test(k)) key = k;
  else say('That does not look like a Resend API key: they begin with re_.\n');
}
endPrompts();

const resend = (path, init = {}) =>
  fetch(`${RESEND}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(20000),
  });

/** This website's domain (or a subdomain of it) if it is verified in the Resend account. */
async function verifiedDomain() {
  try {
    const r = await resend('/domains'); // a key allowed only to send may not list them: then ''
    if (!r.ok) return '';
    const { data = [] } = await r.json();
    return data.find((d) => d.status === 'verified' && (d.name === HOST || d.name.endsWith(`.${HOST}`)))?.name || '';
  } catch {
    return '';
  }
}

step(`Sending a test e-mail to ${to.join(', ')}`);
const domain = await verifiedDomain();
const senders = [...new Set([domain && `${NAME} <enquiry@${domain}>`, `${NAME} <enquiry@${HOST}>`, `${NAME} <onboarding@resend.dev>`].filter(Boolean))];
let from = '';
let refusal = '';
for (const sender of senders) {
  const r = await resend('/emails', {
    method: 'POST',
    body: JSON.stringify({ from: sender, to, subject: 'Test: enquiries from the website will arrive here', text: TEST }),
  }).catch(() => stop('Could not reach Resend. Check the internet connection and try again. Nothing was changed.'));
  if (r.ok) {
    from = sender;
    break;
  }
  const { message = '' } = await r.json().catch(() => ({}));
  if (r.status === 401 || /api key/i.test(message)) stop('Resend did not accept this API key. Copy it again from resend.com → API Keys. Nothing was changed.');
  refusal = message || `Resend answered ${r.status}`;
}
if (!from) {
  stop(
    `Resend would not send the test e-mail, so nothing was changed.\n  Resend said: ${refusal}\n\n` +
      `  Either open the Resend account with ${to[0]} (Resend then delivers to it with no\n` +
      `  further setup), or verify ${HOST} at resend.com/domains. Then run  npm run set-mail  again.`,
  );
}
say(`  Sent, from ${from}`);

await checkSignedIn('npm run set-mail');

step('Saving the e-mail settings in the live site’s settings (the key is marked sensitive)');
const save = (name, value, sensitive) => vercel(['env', 'add', name, 'production', sensitive ? '--sensitive' : '--no-sensitive', '--force'], { input: value });
try {
  await save('RESEND_API_KEY', key, true);
  await save('ENQUIRY_FROM', from, false);
  await save('ENQUIRY_TO', to.join(','), false);
} catch {
  stop('Could not save the settings. The live site has not changed: run  npm run set-mail  again.');
}
key = null;

step('Rebuilding the live site so the e-mails start (about 2 minutes)');
await rebuildLive('The e-mail settings are saved');

step('Checking the live site');
async function mailOn() {
  for (let i = 0; i < 12; i++) {
    try {
      const r = await fetch(`${SITE}/api/site`, { cache: 'no-store' });
      if (r.ok && (await r.json()).enquiryMail === true) return true;
    } catch {
      // keep trying
    }
    await new Promise((res) => setTimeout(res, 5000));
  }
  return false;
}
if (!(await mailOn())) stop(`The settings are saved, but ${SITE} does not show the e-mails as switched on yet. Wait a minute and check again.`);

say(`\n✓ Done. New enquiries from the website will be e-mailed to ${to.join(', ')}.\n`);
say('  A test e-mail has just been sent there. If it is not in the inbox, look in Spam and');
say('  mark it “Not spam”. Press Reply in an enquiry e-mail to answer the person who wrote.');
say(`  All enquiries also stay in the website administration: ${SITE}/admin/enquiries\n`);
process.exit(0);
