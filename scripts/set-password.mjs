// Set or change the password for the website administration and the Case Diary.
//
//   npm run set-password
//
// The password is typed here, hidden, and is never stored or shown. Only its scrypt hash
// is saved, as ADMIN_PASSWORD_HASH, in the Vercel project's production settings (marked
// sensitive). The live site is then rebuilt so the new password takes effect, which also
// signs every device out. Sign-in e-mail: ADMIN_EMAIL (akbadoni1971@gmail.com by default).
//
// Needs this folder linked to the Vercel project (the .vercel folder) and the Vercel CLI
// signed in to the account that owns it (`npx vercel login`).
import { hashPassword } from '../server/auth.js';
import { config } from '../server/config.js';
import { askHidden, checkSignedIn, endPrompts, rebuildLive, say, SITE, step, stop, vercel } from './lib/live.mjs';

const MIN = 12;
const MAX = 256;

async function signInReady() {
  for (let i = 0; i < 12; i++) {
    try {
      const r = await fetch(`${SITE}/api/admin/session`, { cache: 'no-store' });
      if (r.ok && (await r.json()).configured === true) return true;
    } catch {
      // keep trying
    }
    await new Promise((res) => setTimeout(res, 5000));
  }
  return false;
}

if (!process.stdin.isTTY) stop('Run this in a terminal window:  npm run set-password');

say('\nPassword for the website administration and the Case Diary');
say(`Sign-in e-mail: ${config.admin.email}`);
say(`Website:        ${SITE}`);
say(`\nUse at least ${MIN} characters. A short phrase of three or four words is easy to`);
say('remember and hard to guess. Nothing is shown while you type except dots.\n');

let password = null;
while (password === null) {
  const first = await askHidden('New password:   ');
  if (first === null) stop('Cancelled. Nothing was changed.');
  const problem =
    first.length < MIN ? `Too short: use at least ${MIN} characters.`
    : first.length > MAX ? `Too long: use at most ${MAX} characters.`
    : first !== first.trim() ? 'Please do not start or end the password with a space.'
    : '';
  if (problem) {
    say(`${problem}\n`);
    continue;
  }
  const again = await askHidden('Type it again:  ');
  if (again === null) stop('Cancelled. Nothing was changed.');
  if (again !== first) say('The two entries are different. Please try again.\n');
  else password = first;
}
endPrompts();
const hash = hashPassword(password);
password = null;

await checkSignedIn('npm run set-password');

step('Saving the password (only its scrambled form) in the live site’s settings');
await vercel(['env', 'add', 'ADMIN_PASSWORD_HASH', 'production', '--sensitive', '--force'], { input: hash }).catch(() =>
  stop('Could not save it. Nothing on the live site has changed.'),
);

step('Rebuilding the live site so the new password takes effect (about 2 minutes)');
await rebuildLive('The password is saved');

step('Checking the live site');
if (!(await signInReady())) stop(`The password is saved, but ${SITE} does not show it yet. Wait a minute and open the sign-in page again.`);

say('\n✓ Done. The new password works on the live site.\n');
say(`  Case Diary:      ${SITE}/diary`);
say(`  Website admin:   ${SITE}/admin`);
say(`  E-mail:          ${config.admin.email}`);
say('  Password:        the one you just chose\n');
say('Any device that was signed in before has been signed out.\n');
process.exit(0);
