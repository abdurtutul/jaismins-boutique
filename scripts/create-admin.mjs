// Creates an admin account, or sets a new password for an existing one (also clears its login lock).
//   npm run create-admin -- <username> [--local]
// The password is asked for (it is not shown and not saved anywhere), or taken from ADMIN_PASSWORD.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { wrangler, target } from './wrangler.mjs';
import { hashPassword } from '../src/password.js';

const username = process.argv.slice(2).find((a) => !a.startsWith('--'));
if (!username || !/^[A-Za-z0-9_.@+-]{3,60}$/.test(username)) {
  console.error('Usage: npm run create-admin -- <username>   (3-60 letters, numbers or . _ @ + -)');
  process.exit(1);
}

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => { if (s.includes(question)) process.stdout.write(s); };
    rl.question(question, (answer) => { rl.close(); process.stdout.write('\n'); resolve(answer); });
  });
}

let password = process.env.ADMIN_PASSWORD;
if (!password) {
  password = await askHidden(`New password for ${username}: `);
  if (password !== await askHidden('Type it again: ')) { console.error('The two passwords are different.'); process.exit(1); }
}
if (password.length < 8) { console.error('Password must be at least 8 characters.'); process.exit(1); }

const hash = await hashPassword(password); // only letters, numbers and $
const sql = `INSERT INTO admins (username, password_hash) VALUES ('${username}', '${hash}')
  ON CONFLICT(username) DO UPDATE SET password_hash = excluded.password_hash;
DELETE FROM sessions WHERE admin_id = (SELECT id FROM admins WHERE username = '${username}');
DELETE FROM login_attempts WHERE key LIKE 'a:%';
`;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'shop-admin-'));
try {
  const f = path.join(tmp, 'admin.sql');
  fs.writeFileSync(f, sql);
  wrangler(['d1', 'execute', 'DB', target(process.argv), '--yes', '--file', f], { quiet: true });
  console.log(`Admin "${username}" is ready. Sign in at /admin`);
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
