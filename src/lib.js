// Shared helpers for the shop Worker: database access, errors, input cleaning, cookies, time, uploads.

// ---------- database (Cloudflare D1) ----------
// Free plan: at most 50 queries per request (a batch counts as one) and 100 values per query.
const clean = (args) => args.map((v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v));
export function makeDb(d1) {
  const st = (sql, args) => d1.prepare(sql).bind(...clean(args));
  return {
    // a statement for batch()
    st: (sql, ...args) => st(sql, args),
    get: async (sql, ...args) => (await st(sql, args).first()) ?? null,
    all: async (sql, ...args) => (await st(sql, args).all()).results,
    run: async (sql, ...args) => {
      const r = await st(sql, args).run();
      return { changes: r.meta.changes, lastInsertRowid: r.meta.last_row_id };
    },
    // first column of the first row (for COUNT/SUM)
    one: async (sql, ...args) => {
      const r = await st(sql, args).first();
      return r ? (Object.values(r)[0] ?? 0) : 0;
    },
    // all statements succeed together or none do
    batch: (stmts) => d1.batch(stmts.filter(Boolean)),
  };
}

// ---------- errors + responses ----------
export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export const bad = (msg) => new HttpError(400, msg);

const SECURITY = { 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin' };
export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...SECURITY, ...headers },
  });
}
export function withSecurity(res) {
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries(SECURITY)) out.headers.set(k, v);
  return out;
}

// ---------- input cleaning ----------
export const str = (v, max = 200) => String(v ?? '').trim().slice(0, max);
export const toInt = (v, min = 0, max = 1e9) => {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
};
export const bnDigits = (s) => String(s ?? '').replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6));
export function normPhone(v) {
  let p = bnDigits(v).replace(/[\s\-()]/g, '');
  if (p.startsWith('+88')) p = p.slice(3);
  else if (p.startsWith('88') && p.length === 13) p = p.slice(2);
  return /^01[3-9]\d{8}$/.test(p) ? p : null;
}
export const optionList = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
export const slugify = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);

// ---------- crypto ----------
export const randomHex = (bytes) => [...crypto.getRandomValues(new Uint8Array(bytes))].map((b) => b.toString(16).padStart(2, '0')).join('');
export async function sha(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
export function newOrderCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c = '';
  for (const b of crypto.getRandomValues(new Uint8Array(6))) c += chars[b % chars.length];
  return 'ORD-' + c;
}

// ---------- cookies ----------
export function getCookie(request, name) {
  for (const part of (request.headers.get('Cookie') || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}
// Admin cookie is Strict; customer cookie is Lax so customers stay logged in when they arrive from Facebook links.
export function sessionCookie(secure, name, value, maxAge) {
  const same = name === 'sid' ? 'Strict' : 'Lax';
  return `${name}=${value}; Path=/; HttpOnly; SameSite=${same}; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
}

// ---------- time (Bangladesh, UTC+6, no daylight saving) ----------
const BD_OFFSET = 6 * 3600e3;
export const localDate = (d = new Date()) => new Date(d.getTime() + BD_OFFSET).toISOString().slice(0, 10);

// ---------- uploads (stored in Workers KV as "up:<file name>") ----------
const IMAGE_EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };
const VIDEO_EXT = { 'video/mp4': '.mp4', 'video/webm': '.webm' };
export const IMAGE_MAX = 5 * 1024 * 1024;
export const VIDEO_MAX = 24 * 1024 * 1024; // Workers KV holds at most 25 MiB per file

export const isFile = (v) => v && typeof v === 'object' && typeof v.arrayBuffer === 'function' && v.size > 0;

export function checkFile(file, kind) {
  const ext = (kind === 'video' ? VIDEO_EXT : IMAGE_EXT)[file.type];
  if (!ext) throw bad(kind === 'video' ? 'Only MP4 or WEBM videos are allowed' : 'Only JPG, PNG, WEBP or GIF images are allowed');
  if (file.size > (kind === 'video' ? VIDEO_MAX : IMAGE_MAX)) {
    throw bad(kind === 'video' ? 'Video is too large (max 24 MB). Use a shorter or smaller video.' : 'Image is too large (max 5 MB)');
  }
  return ext;
}
export async function saveUpload(env, file, kind = 'image') {
  const name = randomHex(12) + checkFile(file, kind);
  await env.SHOP.put('up:' + name, await file.arrayBuffer(), { metadata: { type: file.type } });
  return name;
}
export async function removeUpload(env, name) {
  if (name && /^[a-f0-9]+\.(jpg|png|webp|gif|mp4|webm)$/.test(name)) await env.SHOP.delete('up:' + name);
}
export async function serveUpload(env, name) {
  if (!/^[\w.-]{1,80}$/.test(name)) return new Response('Not found', { status: 404 });
  const { value, metadata } = await env.SHOP.getWithMetadata('up:' + name, { type: 'arrayBuffer', cacheTtl: 86400 });
  if (!value) return new Response('Not found', { status: 404 });
  // file names are random and never reused, so browsers may keep them for a long time
  return new Response(value, {
    headers: { 'Content-Type': metadata?.type || 'application/octet-stream', 'Cache-Control': 'public, max-age=2592000, immutable', 'X-Content-Type-Options': 'nosniff' },
  });
}

// ---------- settings ----------
export const DEFAULT_SETTINGS = {
  shop_name_en: 'My Shop',
  shop_name_bn: 'আমার দোকান',
  tagline_en: 'Clothes, food & ornaments — delivered to your door',
  tagline_bn: 'পোশাক, খাবার ও গহনা — পৌঁছে যাবে আপনার দরজায়',
  contact_phone: '',
  contact_address: '',
  // social media links: an icon shows on the website for each one that is filled in
  facebook_url: '',
  instagram_url: '',
  youtube_url: '',
  tiktok_url: '',
  pinterest_url: '',
  threads_url: '',
  x_url: '',
  bkash_enabled: '1',
  bkash_number: '',
  bkash_type: 'send_money', // 'send_money' | 'payment'
  cod_enabled: '1',
  delivery_inside: '60',
  delivery_outside: '120',
  free_delivery_min: '0', // order subtotal that gets free delivery (0 = never)
  whatsapp_number: '',
  area_inside_en: 'Inside Dhaka',
  area_inside_bn: 'ঢাকার ভিতরে',
  area_outside_en: 'Outside Dhaka',
  area_outside_bn: 'ঢাকার বাইরে',
  brand_color: '#a3214f',
  logo: '',
  hero_image: '',
  hero_video: '',
  hero_youtube: '', // YouTube video id (11 characters) for the home page background
  hero_title_en: '',
  hero_title_bn: '',
  hero_subtitle_en: '',
  hero_subtitle_bn: '',
  announcement_en: '',
  announcement_bn: '',
};
export const SETTING_KEYS = Object.keys(DEFAULT_SETTINGS);
export async function getSettings(db) {
  const out = { ...DEFAULT_SETTINGS };
  for (const row of await db.all('SELECT key, value FROM settings')) out[row.key] = row.value;
  delete out.seeded;
  return out;
}
export const setSettingSt = (db, key, value) =>
  db.st('INSERT INTO settings(key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, String(value));

// Social media links. "facebook.com/mypage" or "https://www.facebook.com/mypage" -> "https://www.facebook.com/mypage".
// The address must belong to that site, so a wrong paste (or a harmful link) is refused.
export const SOCIAL_SITES = {
  facebook_url: { name: 'Facebook', hosts: /^(facebook\.com|fb\.com|fb\.me)$/ },
  instagram_url: { name: 'Instagram', hosts: /^(instagram\.com|instagr\.am)$/ },
  youtube_url: { name: 'YouTube', hosts: /^(youtube\.com|youtu\.be)$/ },
  tiktok_url: { name: 'TikTok', hosts: /^(tiktok\.com|vm\.tiktok\.com|vt\.tiktok\.com)$/ },
  pinterest_url: { name: 'Pinterest', hosts: /^(pinterest\.[a-z]{2,3}(\.[a-z]{2})?|pin\.it)$/ },
  threads_url: { name: 'Threads', hosts: /^(threads\.net|threads\.com)$/ },
  x_url: { name: 'X (Twitter)', hosts: /^(x\.com|twitter\.com)$/ },
};
// -> cleaned https link, '' for empty, or null if it is not a link to that site
export function socialUrl(key, value) {
  let v = String(value || '').trim();
  if (!v) return '';
  if (!/^https?:\/\//i.test(v)) v = 'https://' + v.replace(/^\/+/, '');
  let u;
  try { u = new URL(v); } catch { return null; }
  const host = u.hostname.toLowerCase().replace(/^(www|m|web|mobile)\./, '');
  if (!SOCIAL_SITES[key].hosts.test(host) || u.username || u.password) return null;
  u.protocol = 'https:';
  return u.toString();
}

// "https://www.youtube.com/watch?v=ID", "https://youtu.be/ID", ".../shorts/ID", ".../embed/ID", ".../live/ID" or a bare ID
// -> the 11-character video id; '' for an empty value; null if it is not a YouTube link.
export function youtubeId(value) {
  const v = String(value || '').trim();
  if (!v) return '';
  const ok = (id) => (/^[\w-]{11}$/.test(id || '') ? id : null);
  if (ok(v)) return v;
  let u;
  try { u = new URL(v); } catch { return null; }
  if (!/^https?:$/.test(u.protocol)) return null;
  const host = u.hostname.replace(/^(www|m|music)\./, '');
  if (host === 'youtu.be') return ok(u.pathname.split('/')[1]);
  if (host !== 'youtube.com' && host !== 'youtube-nocookie.com') return null;
  if (u.searchParams.get('v')) return ok(u.searchParams.get('v'));
  const m = u.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/?#]+)/);
  return m ? ok(m[1]) : null;
}
