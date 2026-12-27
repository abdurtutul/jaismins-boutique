'use strict';
// Database: one SQLite file. Uses Node's built-in SQLite, so nothing extra to install.
const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');

// The live database is kept OUTSIDE OneDrive (OneDrive can lock files while syncing,
// which can damage a database that is in use). Daily backups go into ./backups,
// which IS inside OneDrive, so you automatically get a copy in the cloud.
const DATA_DIR = process.env.SHOP_DATA_DIR || path.join(os.homedir(), 'mother-shop-data');
const BACKUP_DIR = path.join(__dirname, 'backups');
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(BACKUP_DIR, { recursive: true });

const db = new DatabaseSync(path.join(DATA_DIR, 'shop.db'));
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');

db.exec(`
CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY,
  username TEXT UNIQUE NOT NULL COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  admin_id INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name_en TEXT NOT NULL,
  name_bn TEXT NOT NULL DEFAULT '',
  icon TEXT NOT NULL DEFAULT '🛍️',
  sort INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY,
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  name_en TEXT NOT NULL,
  name_bn TEXT NOT NULL DEFAULT '',
  desc_en TEXT NOT NULL DEFAULT '',
  desc_bn TEXT NOT NULL DEFAULT '',
  price INTEGER NOT NULL,
  old_price INTEGER,
  stock INTEGER NOT NULL DEFAULT 0,
  image TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  area TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  payment_method TEXT NOT NULL,          -- 'bkash' | 'cod'
  bkash_trx TEXT,
  bkash_sender TEXT,
  payment_status TEXT NOT NULL,          -- 'pending' (bKash, waiting check) | 'paid' | 'rejected' | 'unpaid' (COD)
  status TEXT NOT NULL DEFAULT 'pending',-- 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled'
  subtotal INTEGER NOT NULL,
  delivery_charge INTEGER NOT NULL,
  total INTEGER NOT NULL,
  admin_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
  name_en TEXT NOT NULL,
  name_bn TEXT NOT NULL DEFAULT '',
  price INTEGER NOT NULL,
  qty INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT UNIQUE NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  area TEXT NOT NULL DEFAULT 'inside',
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
CREATE TABLE IF NOT EXISTS customer_sessions (
  token TEXT PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_phone ON orders(phone);
CREATE INDEX IF NOT EXISTS idx_items_order ON order_items(order_id);
`);

// Upgrades for databases created by an older version (safe to run every time)
function addColumn(table, col, def) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
  if (!cols.includes(col)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
}
addColumn('orders', 'customer_id', 'INTEGER REFERENCES customers(id) ON DELETE SET NULL');
addColumn('products', 'featured', 'INTEGER NOT NULL DEFAULT 0');
db.exec('CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id)');

// v2: coupons, courier, returns, order history, sizes, photo gallery, reviews, phone blocklist
addColumn('orders', 'coupon_code', "TEXT NOT NULL DEFAULT ''");
addColumn('orders', 'discount', 'INTEGER NOT NULL DEFAULT 0');
addColumn('orders', 'courier', "TEXT NOT NULL DEFAULT ''");
addColumn('orders', 'tracking_code', "TEXT NOT NULL DEFAULT ''");
addColumn('order_items', 'option', "TEXT NOT NULL DEFAULT ''");
addColumn('products', 'options', "TEXT NOT NULL DEFAULT ''"); // e.g. "S, M, L, XL"
addColumn('products', 'sku', "TEXT NOT NULL DEFAULT ''");
db.exec(`
CREATE TABLE IF NOT EXISTS coupons (
  id INTEGER PRIMARY KEY,
  code TEXT UNIQUE NOT NULL COLLATE NOCASE,
  type TEXT NOT NULL DEFAULT 'percent',   -- 'percent' | 'fixed'
  value INTEGER NOT NULL,
  min_order INTEGER NOT NULL DEFAULT 0,
  max_uses INTEGER,                        -- NULL = unlimited
  used INTEGER NOT NULL DEFAULT 0,
  expires_on TEXT,                         -- 'YYYY-MM-DD' (last valid day) or NULL
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
CREATE TABLE IF NOT EXISTS order_events (
  id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,                      -- 'status' | 'payment' | 'courier' | 'note'
  value TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  by_admin TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
CREATE TABLE IF NOT EXISTS product_images (
  id INTEGER PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  file TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  rating INTEGER NOT NULL,
  comment TEXT NOT NULL DEFAULT '',
  approved INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  UNIQUE(product_id, customer_id)
);
CREATE TABLE IF NOT EXISTS blocked_phones (
  phone TEXT PRIMARY KEY,
  reason TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
CREATE TABLE IF NOT EXISTS ads (
  id INTEGER PRIMARY KEY,
  placement TEXT NOT NULL DEFAULT 'slider',  -- 'slider' | 'banner' | 'popup'
  title_en TEXT NOT NULL DEFAULT '', title_bn TEXT NOT NULL DEFAULT '',
  text_en TEXT NOT NULL DEFAULT '', text_bn TEXT NOT NULL DEFAULT '',
  button_en TEXT NOT NULL DEFAULT '', button_bn TEXT NOT NULL DEFAULT '',
  link TEXT NOT NULL DEFAULT '',             -- '#/c/clothes' or 'https://…'
  image TEXT,
  bg_color TEXT NOT NULL DEFAULT '',
  starts_on TEXT, ends_on TEXT,              -- 'YYYY-MM-DD' or NULL
  active INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0,
  views INTEGER NOT NULL DEFAULT 0,
  clicks INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
CREATE INDEX IF NOT EXISTS idx_events_order ON order_events(order_id);
CREATE INDEX IF NOT EXISTS idx_images_product ON product_images(product_id);
CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id, approved);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
`);
// older orders get a "placed" entry so their history isn't empty
db.exec(`INSERT INTO order_events (order_id, kind, value, message, created_at)
  SELECT id, 'status', 'pending', 'Order placed', created_at FROM orders o
  WHERE NOT EXISTS (SELECT 1 FROM order_events e WHERE e.order_id = o.id)`);

// ---------- Settings ----------
const DEFAULT_SETTINGS = {
  shop_name_en: 'My Shop',
  shop_name_bn: 'আমার দোকান',
  tagline_en: 'Clothes, food & ornaments — delivered to your door',
  tagline_bn: 'পোশাক, খাবার ও গহনা — পৌঁছে যাবে আপনার দরজায়',
  contact_phone: '',
  contact_address: '',
  facebook_url: '',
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
  // branding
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
const SETTING_KEYS = Object.keys(DEFAULT_SETTINGS);
{
  const ins = db.prepare('INSERT OR IGNORE INTO settings(key, value) VALUES (?, ?)');
  for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) ins.run(k, v);
}
function getSettings() {
  const out = {};
  for (const row of db.prepare('SELECT key, value FROM settings').all()) out[row.key] = row.value;
  return out;
}
function setSetting(key, value) {
  db.prepare('INSERT INTO settings(key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, String(value));
}

// ---------- First-run sample data ----------
if (!db.prepare("SELECT 1 FROM settings WHERE key = 'seeded'").get()) {
  db.exec('BEGIN');
  const cat = db.prepare('INSERT INTO categories(slug, name_en, name_bn, icon, sort) VALUES (?, ?, ?, ?, ?)');
  const clothes = cat.run('clothes', 'Clothes', 'পোশাক', '👗', 1).lastInsertRowid;
  const food = cat.run('food', 'Food', 'খাবার', '🍲', 2).lastInsertRowid;
  const orn = cat.run('ornaments', 'Ornaments', 'গহনা', '💍', 3).lastInsertRowid;
  const p = db.prepare('INSERT INTO products(category_id, name_en, name_bn, desc_en, desc_bn, price, old_price, stock) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  p.run(clothes, 'Cotton Three-Piece', 'সুতি থ্রি-পিস', 'Soft, breathable cotton three-piece for everyday wear.', 'প্রতিদিন পরার জন্য আরামদায়ক নরম সুতি থ্রি-পিস।', 1850, 2200, 12);
  p.run(clothes, "Men's Panjabi", 'ছেলেদের পাঞ্জাবি', 'Classic panjabi with fine embroidery on the collar.', 'কলারে সূক্ষ্ম কারুকাজসহ ক্লাসিক পাঞ্জাবি।', 1450, null, 8);
  p.run(food, 'Homemade Mango Pickle (500g)', 'ঘরে তৈরি আমের আচার (৫০০ গ্রাম)', 'Made at home with mustard oil and spices. No preservatives.', 'সরিষার তেল ও মশলা দিয়ে ঘরে তৈরি। কোনো প্রিজারভেটিভ নেই।', 350, null, 25);
  p.run(food, 'Nakshi Pitha Box', 'নকশি পিঠা বক্স', 'A box of traditional handmade nakshi pitha.', 'হাতে তৈরি ঐতিহ্যবাহী নকশি পিঠার বক্স।', 600, null, 10);
  p.run(orn, 'Gold-Plated Jhumka Earrings', 'গোল্ড-প্লেটেড ঝুমকা', 'Lightweight jhumka earrings, perfect for festivals.', 'হালকা ওজনের ঝুমকা, উৎসবের জন্য একদম মানানসই।', 450, 600, 20);
  p.run(orn, 'Glass Bangles Set (12 pcs)', 'কাচের চুড়ি সেট (১২টি)', 'Colourful glass bangles, set of 12.', 'রঙিন কাচের চুড়ি, ১২টির সেট।', 250, null, 30);
  db.exec('UPDATE products SET featured = 1 WHERE old_price IS NOT NULL OR id IN (SELECT MIN(id) FROM products GROUP BY category_id)');
  setSetting('seeded', '1');
  db.exec('COMMIT');
}

// ---------- Passwords (scrypt, built into Node) ----------
function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(String(pw), salt, 64);
  return salt.toString('hex') + ':' + hash.toString('hex');
}
function verifyPassword(pw, stored) {
  const [s, h] = String(stored).split(':');
  if (!s || !h) return false;
  const hash = crypto.scryptSync(String(pw), Buffer.from(s, 'hex'), 64);
  const expected = Buffer.from(h, 'hex');
  return expected.length === hash.length && crypto.timingSafeEqual(expected, hash);
}

// ---------- Backups ----------
function localDate(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
function backupTo(file) {
  db.exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
}
function dailyBackup() {
  try {
    const file = path.join(BACKUP_DIR, `shop-${localDate()}.db`);
    if (!fs.existsSync(file)) {
      backupTo(file);
      console.log('  Backup saved:', file);
    }
    // keep the newest 30 backups
    const old = fs.readdirSync(BACKUP_DIR).filter((f) => /^shop-\d{4}-\d{2}-\d{2}\.db$/.test(f)).sort().reverse().slice(30);
    for (const f of old) fs.unlinkSync(path.join(BACKUP_DIR, f));
  } catch (e) {
    console.error('  Backup failed:', e.message);
  }
}
function startDailyBackups() {
  dailyBackup();
  setInterval(dailyBackup, 60 * 60 * 1000).unref(); // checks every hour, writes once per day
}

module.exports = { db, getSettings, setSetting, SETTING_KEYS, hashPassword, verifyPassword, backupTo, startDailyBackups, localDate, DATA_DIR, BACKUP_DIR };
