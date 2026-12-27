// Copies the shop's public data (settings, categories, products, ads, reviews) and photos to Cloudflare KV,
// so the website still shows the full shop when this PC is off. Run by go-online.ps1 every few minutes.
// Writes to KV only when something changed (the free plan allows 1,000 writes a day).
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const BASE = process.env.SHOP_LOCAL || 'http://127.0.0.1:' + (process.env.PORT || 3000);
const dataDir = process.env.SHOP_DATA_DIR || path.join(os.homedir(), 'mother-shop-data');
const stateFile = path.join(dataDir, 'cloud-sync.json');
const uploadsDir = path.join(root, 'uploads');
const MAX_FILE = 24 * 1024 * 1024; // KV limit is 25 MiB per value
const MAX_BATCH = 40 * 1024 * 1024;

const state = (() => { try { return JSON.parse(fs.readFileSync(stateFile, 'utf8')); } catch { return { hash: '', files: {} }; } })();
const saveState = () => fs.writeFileSync(stateFile, JSON.stringify(state));
const get = async (p) => { const r = await fetch(BASE + p); if (!r.ok) throw new Error(`${p} -> ${r.status}`); return r.json(); };

function kvBulkPut(entries) {
  const tmp = path.join(os.tmpdir(), `shop-kv-${process.pid}-${Date.now()}.json`);
  fs.writeFileSync(tmp, JSON.stringify(entries));
  try {
    const args = ['kv', 'bulk', 'put', tmp, '--binding', 'SHOP', '--remote'];
    const [cmd, cmdArgs] = process.platform === 'win32' ? ['cmd.exe', ['/d', '/c', 'wrangler.cmd', ...args]] : ['wrangler', args];
    execFileSync(cmd, cmdArgs, { cwd: here, stdio: 'pipe', env: { ...process.env, WRANGLER_HIDE_BANNER: 'true' } });
  } finally { fs.rmSync(tmp, { force: true }); }
}

const TYPES = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.avif': 'image/avif', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime' };

async function main() {
  // 1) shop data
  const [settings, categories, products, popular, ads, reviewsTop] = await Promise.all([
    get('/api/settings'), get('/api/categories'), get('/api/products'), get('/api/products?sort=popular'), get('/api/ads'), get('/api/reviews/top'),
  ]);
  const details = {};
  for (const p of products) {
    const d = await get('/api/products/' + p.id);
    delete d.can_review; delete d.my_review;
    details[p.id] = d;
  }
  const snap = { settings, categories, products, popular_ids: popular.map((p) => p.id), ads, reviews_top: reviewsTop, details };
  const hash = crypto.createHash('sha256').update(JSON.stringify(snap)).digest('hex');
  let changed = 0;
  if (hash !== state.hash) {
    kvBulkPut([{ key: 'snapshot', value: JSON.stringify({ ...snap, at: new Date().toISOString() }) }]);
    state.hash = hash; saveState(); changed++;
  }

  // 2) photos and videos (each file once; a replaced file gets a new name from the server)
  const files = fs.existsSync(uploadsDir) ? fs.readdirSync(uploadsDir) : [];
  let batch = [], size = 0;
  const flush = () => { if (!batch.length) return; kvBulkPut(batch.map((b) => b.entry)); for (const b of batch) state.files[b.name] = b.sig; saveState(); changed += batch.length; batch = []; size = 0; };
  for (const name of files) {
    const full = path.join(uploadsDir, name);
    const st = fs.statSync(full);
    if (!st.isFile() || st.size > MAX_FILE) continue;
    const sig = `${st.size}-${Math.floor(st.mtimeMs)}`;
    if (state.files[name] === sig) continue;
    if (size + st.size > MAX_BATCH) flush();
    const type = TYPES[path.extname(name).toLowerCase()] || 'application/octet-stream';
    batch.push({ name, sig, entry: { key: 'up:' + name, value: fs.readFileSync(full).toString('base64'), base64: true, metadata: { type } } });
    size += st.size;
  }
  flush();
  console.log(changed ? `Cloud copy updated (${changed} item${changed > 1 ? 's' : ''}) - the shop shows even when this PC is off.` : 'Cloud copy is up to date.');
}

main().catch((e) => { console.error('Cloud copy failed: ' + (e.message || e)); process.exit(1); });
