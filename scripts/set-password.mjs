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
import { spawn } from 'node:child_process';
import { hashPassword } from '../server/auth.js';
import { config } from '../server/config.js';

const SITE = 'https://ajaykumarbadoni.com';
const HOST = new URL(SITE).host;
const MIN = 12;
const MAX = 256;

const say = (s = '') => process.stdout.write(`${s}\n`);
const step = (s) => say(`\n→ ${s}`);
// Typing stays hidden from before the first prompt appears until the last one is answered.
const endPrompts = () => process.stdin.isTTY && process.stdin.setRawMode(false);
function stop(message) {
  endPrompts();
  say(`\n✗ ${message}\n`);
  process.exit(1);
}

/** Reads a line without showing it: one dot per character. Null when cancelled. */
function askHidden(question) {
  const { stdin, stdout } = process;
  stdin.setEncoding('utf8');
  stdin.setRawMode(true);
  stdout.write(question);
  return new Promise((resolve) => {
    const chars = [];
    const finish = (value) => {
      stdin.off('data', onData);
      stdin.pause();
      stdout.write('\n');
      resolve(value);
    };
    function onData(raw) {
      const chunk = raw.replaceAll('\u001b[200~', '').replaceAll('\u001b[201~', ''); // markers around pasted text
      if (chunk.startsWith('\u001b')) return; // arrow keys and other escape sequences
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') return finish(chars.join(''));
        if (ch === '\u0003' || ch === '\u0004') return finish(null); // Ctrl+C, Ctrl+D
        if (ch === '\u007f' || ch === '\b') {
          if (chars.length) {
            chars.pop();
            stdout.write('\b \b');
          }
        } else if (ch >= ' ') {
          chars.push(ch);
          stdout.write('•');
        }
      }
    }
    stdin.on('data', onData);
    stdin.resume();
  });
}

/**
 * Runs the Vercel CLI: the project's own copy (devDependency, 63.x) unless it is missing. Only
 * options that both 63.x and later versions accept are used: the environment is given as a
 * plain argument, and `redeploy` gets no --json.
 * `input` goes to its stdin; with `capture` its stdout is returned.
 */
function vercel(args, { input, capture = false, quiet = false } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn('npx', ['--yes', 'vercel', ...args], {
      stdio: [input === undefined ? 'ignore' : 'pipe', capture ? 'pipe' : 'inherit', quiet ? 'ignore' : 'inherit'],
    });
    let out = '';
    if (capture) child.stdout.on('data', (d) => (out += d));
    if (input !== undefined) child.stdin.end(input);
    child.on('error', reject);
    child.on('close', (code) => (code === 0 ? resolve(out.trim()) : reject(new Error(`vercel ${args[0]} exited with ${code}`))));
  });
}

/** The deployment host (xyz.vercel.app) in the CLI's JSON or plain output. */
function deploymentHost(out) {
  try {
    const j = JSON.parse(out);
    const u = j.deployment?.url || j.url;
    if (u) return new URL(/^https?:/.test(u) ? u : `https://${u}`).host;
  } catch {
    // plain text
  }
  return out.match(/[a-z0-9-]+(?:\.[a-z0-9-]+)*\.vercel\.app/i)?.[0] || '';
}

const liveDeployment = async () => {
  try {
    return deploymentHost(await vercel(['inspect', HOST, '--json'], { capture: true, quiet: true }));
  } catch {
    return '';
  }
};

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

step('Checking that this computer is signed in to Vercel');
const who = await vercel(['whoami'], { capture: true, quiet: true }).catch(() => '');
if (!who) stop('This computer is not signed in to Vercel. Run  npx vercel login  and then  npm run set-password  again. Nothing was changed.');
say(`  Signed in as ${who.split('\n').pop()}`);

step('Saving the password (only its scrambled form) in the live site’s settings');
await vercel(['env', 'add', 'ADMIN_PASSWORD_HASH', 'production', '--sensitive', '--force'], { input: hash }).catch(() =>
  stop('Could not save it. Nothing on the live site has changed.'),
);

step('Rebuilding the live site so the new password takes effect (about 2 minutes)');
const before = await liveDeployment();
const built = await vercel(['redeploy', before || HOST], { capture: true }).catch(() =>
  stop(`The password is saved, but the rebuild did not finish. Run  npx vercel redeploy ${HOST}  to try again.`),
);
const fresh = deploymentHost(built);
if (!fresh) stop(`The password is saved, but the rebuild did not report its address. Run  npx vercel redeploy ${HOST}  to try again.`);
if ((await liveDeployment()) !== fresh) {
  step('Switching the live site to the new build');
  await vercel(['promote', `https://${fresh}`, '--yes']).catch(() =>
    stop(`The new build is ready but not live yet. Run  npx vercel promote https://${fresh}  to finish.`),
  );
}

step('Checking the live site');
if (!(await signInReady())) stop(`The password is saved, but ${SITE} does not show it yet. Wait a minute and open the sign-in page again.`);

say('\n✓ Done. The new password works on the live site.\n');
say(`  Case Diary:      ${SITE}/diary`);
say(`  Website admin:   ${SITE}/admin`);
say(`  E-mail:          ${config.admin.email}`);
say('  Password:        the one you just chose\n');
say('Any device that was signed in before has been signed out.\n');
process.exit(0);
