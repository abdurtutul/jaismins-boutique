// Runs the wrangler command line from the project folder (works on Windows and macOS/Linux).
// Arguments must not contain spaces or shell characters: pass SQL and data through files instead.
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

export function wrangler(args, { quiet = false } = {}) {
  const [cmd, cmdArgs] = process.platform === 'win32' ? ['cmd.exe', ['/d', '/c', 'wrangler.cmd', ...args]] : ['wrangler', args];
  return execFileSync(cmd, cmdArgs, {
    cwd: ROOT,
    stdio: quiet ? 'pipe' : ['ignore', 'inherit', 'inherit'],
    encoding: 'utf8',
    env: { ...process.env, WRANGLER_HIDE_BANNER: 'true' },
  });
}

// "--local" (the copy wrangler dev uses on this computer) or "--remote" (the live shop). Default: remote.
export const target = (argv) => (argv.includes('--local') ? '--local' : '--remote');
