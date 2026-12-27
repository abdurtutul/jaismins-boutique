// One-time move from the PC version (SQLite file + uploads folder) to Cloudflare (D1 + KV).
//   node scripts/migrate-from-pc.mjs [--local|--remote]
// Reads   ~/mother-shop-data/shop.db (or SHOP_DATA_DIR) and ./uploads
// Writes  every row into D1 and every photo/video into KV ("up:<file>").
// Run it on an empty database (after `npm run db:migrate`). Existing rows are left alone.
// Optional: ADMIN_PASSWORD=<current admin password> converts that admin's old password hash right away
// (otherwise it is converted on the first login).
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT, wrangler, target } from './wrangler.mjs';
import { hashPassword, verifyPassword } from '../src/password.js';

const where = target(process.argv);
const dbFile = path.join(process.env.SHOP_DATA_DIR || path.join(os.homedir(), 'mother-shop-data'), 'shop.db');
if (!fs.existsSync(dbFile)) { console.error('Not found: ' + dbFile); process.exit(1); }
const src = new DatabaseSync(dbFile, { readOnly: true });

// parents before children, so every foreign key already exists when a row is added
const TABLES = ['settings', 'admins', 'sessions', 'categories', 'products', 'customers', 'customer_sessions', 'coupons',
  'orders', 'order_items', 'order_events', 'product_images', 'reviews', 'blocked_phones', 'ads'];
const lit = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' || typeof v === 'bigint' ? String(v) : "'" + String(v).replace(/'/g, "''") + "'");

const lines = ['PRAGMA defer_foreign_keys = true;'];
const counts = {};
for (const t of TABLES) {
  const exists = src.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(t);
  if (!exists) continue;
  const rows = src.prepare(`SELECT * FROM ${t}`).all();
  counts[t] = rows.length;
  for (const r of rows) {
    if (t === 'admins' && process.env.ADMIN_PASSWORD && !String(r.password_hash).startsWith('pbkdf2$')) {
      if ((await verifyPassword(process.env.ADMIN_PASSWORD, r.password_hash)).ok) r.password_hash = await hashPassword(process.env.ADMIN_PASSWORD);
      else console.warn(`ADMIN_PASSWORD does not match admin "${r.username}": its password will be converted on first login.`);
    }
    if (t === 'settings' && r.key === 'seeded') continue;
    const cols = Object.keys(r);
    const conflict = t === 'settings' ? ' ON CONFLICT(key) DO UPDATE SET value = excluded.value' : ' ON CONFLICT DO NOTHING';
    lines.push(`INSERT INTO ${t} (${cols.join(', ')}) VALUES (${cols.map((c) => lit(r[c])).join(', ')})${conflict};`);
  }
}

// the data contains customer details and password hashes: keep it out of the project folder
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'shop-migrate-'));
try {
  const sqlFile = path.join(tmp, 'data.sql');
  fs.writeFileSync(sqlFile, lines.join('\n') + '\n');
  console.log('Rows to copy:', counts);
  wrangler(['d1', 'execute', 'DB', where, '--yes', '--file', sqlFile]);

  const upDir = path.join(ROOT, 'uploads');
  const TYPES = { '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.mp4': 'video/mp4', '.webm': 'video/webm' };
  const files = fs.existsSync(upDir) ? fs.readdirSync(upDir).filter((f) => TYPES[path.extname(f).toLowerCase()]) : [];
  let batch = [], size = 0, n = 0;
  const flush = () => {
    if (!batch.length) return;
    const f = path.join(tmp, `uploads-${n++}.json`);
    fs.writeFileSync(f, JSON.stringify(batch));
    wrangler(['kv', 'bulk', 'put', f, '--binding', 'SHOP', where]);
    batch = []; size = 0;
  };
  for (const name of files) {
    const full = path.join(upDir, name);
    const st = fs.statSync(full);
    if (st.size > 24 * 1024 * 1024) { console.warn(`Skipped ${name}: larger than 24 MB (upload a smaller one in the admin panel)`); continue; }
    if (size + st.size > 40 * 1024 * 1024) flush();
    batch.push({ key: 'up:' + name, value: fs.readFileSync(full).toString('base64'), base64: true, metadata: { type: TYPES[path.extname(name).toLowerCase()] } });
    size += st.size;
  }
  flush();
  console.log(`Done: ${Object.values(counts).reduce((a, b) => a + b, 0)} rows and ${files.length} photos/videos copied (${where.slice(2)}).`);
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
