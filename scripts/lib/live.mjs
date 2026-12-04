// Shared by the scripts that change the live site's settings (set-password, set-mail): hidden
// prompts in the terminal, the Vercel CLI, and rebuilding the live site so new settings apply.
//
// They need this folder linked to the Vercel project (the .vercel folder) and the Vercel CLI
// signed in to the account that owns it (`npx vercel login`).
import { spawn } from 'node:child_process';

export const SITE = 'https://ajaykumarbadoni.com';
export const HOST = new URL(SITE).host;

export const say = (s = '') => process.stdout.write(`${s}\n`);
export const step = (s) => say(`\n→ ${s}`);
// Typing stays hidden from before the first prompt appears until the last one is answered.
export const endPrompts = () => process.stdin.isTTY && process.stdin.setRawMode(false);
export function stop(message) {
  endPrompts();
  say(`\n✗ ${message}\n`);
  process.exit(1);
}

/** Reads a line without showing it: one dot per character. Null when cancelled. */
export function askHidden(question) {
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
export function vercel(args, { input, capture = false, quiet = false } = {}) {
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
export function deploymentHost(out) {
  try {
    const j = JSON.parse(out);
    const u = j.deployment?.url || j.url;
    if (u) return new URL(/^https?:/.test(u) ? u : `https://${u}`).host;
  } catch {
    // plain text
  }
  return out.match(/[a-z0-9-]+(?:\.[a-z0-9-]+)*\.vercel\.app/i)?.[0] || '';
}

export const liveDeployment = async () => {
  try {
    return deploymentHost(await vercel(['inspect', HOST, '--json'], { capture: true, quiet: true }));
  } catch {
    return '';
  }
};

/** Stops, having changed nothing, unless this computer is signed in to Vercel. */
export async function checkSignedIn(command) {
  step('Checking that this computer is signed in to Vercel');
  const who = await vercel(['whoami'], { capture: true, quiet: true }).catch(() => '');
  if (!who) stop(`This computer is not signed in to Vercel. Run  npx vercel login  and then  ${command}  again. Nothing was changed.`);
  say(`  Signed in as ${who.split('\n').pop()}`);
}

/**
 * Rebuilds the live site from its current deployment, so that settings just saved take effect,
 * and makes the new build live. `saved` begins the messages shown if that fails.
 */
export async function rebuildLive(saved) {
  const before = await liveDeployment();
  const built = await vercel(['redeploy', before || HOST], { capture: true }).catch(() =>
    stop(`${saved}, but the rebuild did not finish. Run  npx vercel redeploy ${HOST}  to try again.`),
  );
  const fresh = deploymentHost(built);
  if (!fresh) stop(`${saved}, but the rebuild did not report its address. Run  npx vercel redeploy ${HOST}  to try again.`);
  if ((await liveDeployment()) !== fresh) {
    step('Switching the live site to the new build');
    await vercel(['promote', `https://${fresh}`, '--yes']).catch(() =>
      stop(`The new build is ready but not live yet. Run  npx vercel promote https://${fresh}  to finish.`),
    );
  }
  return fresh;
}
