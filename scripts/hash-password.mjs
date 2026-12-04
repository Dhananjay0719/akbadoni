// Generate ADMIN_PASSWORD_HASH for .env / your hosting provider's environment settings.
//   npm run hash-password            (prompts)
//   npm run hash-password -- 'secret'
import readline from 'node:readline';
import { hashPassword } from '../server/auth.js';

async function ask() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((res) => rl.question('Admin password (min. 12 characters): ', (a) => { rl.close(); res(a); }));
}

const pw = process.argv[2] || (await ask());
if (!pw || pw.length < 12) {
  console.error('Password must be at least 12 characters.');
  process.exit(1);
}
console.log(`\nADMIN_PASSWORD_HASH=${hashPassword(pw)}\n`);
process.exit(0);
