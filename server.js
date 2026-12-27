'use strict';
// The API ("the brain") + serves the website and admin panel.
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { db, getSettings, setSetting, SETTING_KEYS, hashPassword, verifyPassword, backupTo, startDailyBackups, localDate, DATA_DIR } = require('./db');

const PORT = Number(process.env.PORT) || 3000;
// Only this PC can reach the server directly. The internet reaches it through Cloudflare Tunnel.
const HOST = process.env.HOST || '127.0.0.1';
const PUBLIC_DIR = path.join(__dirname, 'public');
const UPLOAD_DIR = path.join(__dirname, 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled', 'returned'];
const CLOSED = ['cancelled', 'returned']; // items went back to stock; order can't be reopened
const PAY_STATUSES = ['pending', 'paid', 'rejected', 'unpaid'];
const STATUS_LABEL = { pending: 'New', confirmed: 'Confirmed', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled', returned: 'Returned' };
const PAY_LABEL = { pending: 'Checking payment', paid: 'Paid', rejected: 'Payment not received', unpaid: 'Not paid yet' };

const app = express();
app.set('trust proxy', 'loopback');
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin' });
  next();
});
app.use(express.json({ limit: '100kb' }));
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d', index: false }));
app.use(express.static(PUBLIC_DIR));

// ---------- helpers ----------
class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const bad = (msg) => new HttpError(400, msg);
const str = (v, max = 200) => String(v ?? '').trim().slice(0, max);
const toInt = (v, min = 0, max = 1e9) => {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
};
const bnDigits = (s) => String(s ?? '').replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6));
function normPhone(v) {
  let p = bnDigits(v).replace(/[\s\-()]/g, '');
  if (p.startsWith('+88')) p = p.slice(3);
  else if (p.startsWith('88') && p.length === 13) p = p.slice(2);
  return /^01[3-9]\d{8}$/.test(p) ? p : null;
}
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
function tx(fn) {
  db.exec('BEGIN IMMEDIATE');
  try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
}
function getCookie(req, name) {
  for (const part of (req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}
function sessionCookie(req, name, value, maxAge) {
  // Admin cookie is Strict; customer cookie is Lax so customers stay logged in when they arrive from Facebook links.
  const same = name === 'sid' ? 'Strict' : 'Lax';
  return `${name}=${value}; Path=/; HttpOnly; SameSite=${same}; Max-Age=${maxAge}${req.secure ? '; Secure' : ''}`;
}
// simple brute-force protection, shared by admin + customer login
const attempts = new Map();
function checkLock(key) {
  const a = attempts.get(key);
  if (a && a.lockedUntil > Date.now()) throw new HttpError(429, 'Too many wrong attempts. Try again in 15 minutes.');
}
function loginFailed(key) {
  const a = attempts.get(key);
  const rec = a && a.lockedUntil <= Date.now() && a.count < 5 ? a : { count: 0, lockedUntil: 0 };
  rec.count++;
  if (rec.count >= 5) { rec.lockedUntil = Date.now() + 15 * 60e3; rec.count = 0; }
  attempts.set(key, rec);
}
// stop one visitor from flooding the shop with fake orders
const orderHits = new Map();
function orderRateLimit(ip) {
  const now = Date.now();
  const list = (orderHits.get(ip) || []).filter((t) => now - t < 60 * 60e3);
  if (list.length >= 8) throw new HttpError(429, 'Too many orders from this connection. Please call us to order.');
  list.push(now);
  orderHits.set(ip, list);
}
function currentCustomer(req) {
  const t = getCookie(req, 'cid');
  return (t && db.prepare('SELECT c.id, c.name, c.phone, c.email, c.address, c.area, c.created_at FROM customer_sessions s JOIN customers c ON c.id = s.customer_id WHERE s.token = ? AND s.expires_at > ?').get(sha(t), Date.now())) || null;
}
const isLocalRequest = (req) => !req.headers['cf-connecting-ip'] && ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.ip);
// The visitor's real IP when the shop is reached through the website (Cloudflare Worker) -> tunnel -> this PC.
// The Worker's X-Shop-Client-IP header is trusted only together with the secret key it sends (cloudflare/worker.js),
// so nobody can fake it to dodge the order limit or the login lock.
const PROXY_KEY = process.env.SHOP_PROXY_KEY || '';
const fromLoopback = (req) => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
let ipNoteShown = false;
function clientIp(req) {
  if (fromLoopback(req)) {
    const keyOk = PROXY_KEY && req.headers['x-shop-proxy'] === PROXY_KEY;
    const viaProxy = keyOk && req.headers['x-shop-client-ip'];
    if (!ipNoteShown && req.headers['x-shop-proxy']) {
      ipNoteShown = true;
      console.log(viaProxy ? '  ✅ Visitors reach the shop through the website (real visitor IPs OK)'
        : '  ⚠️ Request came through the website without the shop key: start the shop with start-shop.bat');
    }
    if (viaProxy) return String(viaProxy).slice(0, 64);
    if (req.headers['cf-connecting-ip']) return String(req.headers['cf-connecting-ip']).slice(0, 64);
  }
  return req.ip;
}
function removeUpload(name) {
  if (name && /^[a-f0-9]+\.(jpg|png|webp|gif|mp4|webm)$/.test(name)) fs.unlink(path.join(UPLOAD_DIR, name), () => {});
}
function slugify(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);
}
function newOrderCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (;;) {
    let c = '';
    for (const b of crypto.randomBytes(6)) c += chars[b % chars.length];
    const code = 'ORD-' + c;
    if (!db.prepare('SELECT 1 FROM orders WHERE code = ?').get(code)) return code;
  }
}
const one = (sql, ...args) => Object.values(db.prepare(sql).get(...args) || { v: 0 })[0] ?? 0;
const optionList = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
function logEvent(orderId, kind, value, message, by = '') {
  db.prepare('INSERT INTO order_events (order_id, kind, value, message, by_admin) VALUES (?, ?, ?, ?, ?)').run(orderId, kind, String(value ?? ''), message, by);
}

// ---------- image uploads ----------
const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };
const makeUpload = (files) => multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => cb(null, crypto.randomBytes(12).toString('hex') + EXT[file.mimetype]),
  }),
  limits: { fileSize: 5 * 1024 * 1024, files },
  fileFilter: (req, file, cb) => (EXT[file.mimetype] ? cb(null, true) : cb(bad('Only JPG, PNG, WEBP or GIF images are allowed'))),
});
const upload = makeUpload(1);
const uploadMany = makeUpload(8);
const VIDEO_EXT = { 'video/mp4': '.mp4', 'video/webm': '.webm' };
const uploadVideo = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => cb(null, crypto.randomBytes(12).toString('hex') + VIDEO_EXT[file.mimetype]),
  }),
  limits: { fileSize: 40 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => (VIDEO_EXT[file.mimetype] ? cb(null, true) : cb(bad('Only MP4 or WEBM videos are allowed'))),
});

// ---------- coupons ----------
// Returns { id, code, discount } or throws a friendly error.
function applyCoupon(rawCode, subtotal) {
  const code = str(rawCode, 30).toUpperCase();
  if (!code) return null;
  const c = db.prepare('SELECT * FROM coupons WHERE code = ?').get(code);
  if (!c || !c.active) throw bad('This coupon code is not valid');
  if (c.expires_on && c.expires_on < localDate()) throw bad('This coupon has expired');
  if (c.max_uses !== null && c.used >= c.max_uses) throw bad('This coupon has been fully used');
  if (subtotal < c.min_order) throw bad(`This coupon needs an order of at least ৳${c.min_order}`);
  const d = c.type === 'percent' ? Math.floor((subtotal * c.value) / 100) : c.value;
  return { id: c.id, code: c.code, type: c.type, value: c.value, discount: Math.max(0, Math.min(d, subtotal)) };
}
function deliveryCharge(s, area, subtotal) {
  const freeMin = Number(s.free_delivery_min) || 0;
  if (freeMin > 0 && subtotal >= freeMin) return 0;
  return Number(area === 'inside' ? s.delivery_inside : s.delivery_outside) || 0;
}

// =====================================================================
// PUBLIC API (used by the shop website)
// =====================================================================
app.get('/api/settings', (req, res) => {
  const s = getSettings();
  delete s.seeded;
  res.json({
    ...s,
    bkash_enabled: s.bkash_enabled === '1' && !!s.bkash_number,
    cod_enabled: s.cod_enabled === '1',
    delivery_inside: Number(s.delivery_inside) || 0,
    delivery_outside: Number(s.delivery_outside) || 0,
    free_delivery_min: Number(s.free_delivery_min) || 0,
    has_coupons: one("SELECT COUNT(*) FROM coupons WHERE active = 1 AND (expires_on IS NULL OR expires_on >= date('now','localtime')) AND (max_uses IS NULL OR used < max_uses)") > 0,
  });
});

app.get('/api/categories', (req, res) => {
  res.json(db.prepare(`SELECT c.id, c.slug, c.name_en, c.name_bn, c.icon,
      (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.active = 1) AS product_count,
      (SELECT image FROM products p WHERE p.category_id = c.id AND p.active = 1 AND p.image IS NOT NULL ORDER BY p.featured DESC, p.id DESC LIMIT 1) AS cover
    FROM categories c ORDER BY c.sort, c.id`).all());
});

const PUBLIC_PRODUCT_COLS = `p.id, p.category_id, p.name_en, p.name_bn, p.desc_en, p.desc_bn, p.price, p.old_price, p.stock, p.image, p.featured, p.options, c.slug AS category_slug,
  (SELECT ROUND(AVG(rating), 1) FROM reviews r WHERE r.product_id = p.id AND r.approved = 1) AS rating,
  (SELECT COUNT(*) FROM reviews r WHERE r.product_id = p.id AND r.approved = 1) AS review_count`;
app.get('/api/products', (req, res) => {
  let sql = `SELECT ${PUBLIC_PRODUCT_COLS} FROM products p LEFT JOIN categories c ON c.id = p.category_id WHERE p.active = 1`;
  const args = [];
  if (req.query.category) { sql += ' AND c.slug = ?'; args.push(String(req.query.category)); }
  if (req.query.category_id) { sql += ' AND p.category_id = ?'; args.push(toInt(req.query.category_id, 1)); }
  if (req.query.exclude) { sql += ' AND p.id != ?'; args.push(toInt(req.query.exclude, 1)); }
  if (req.query.featured === '1') sql += ' AND p.featured = 1';
  if (req.query.sale === '1') sql += ' AND p.old_price > p.price';
  if (req.query.instock === '1') sql += ' AND p.stock > 0';
  const minP = toInt(req.query.min, 0), maxP = toInt(req.query.max, 0);
  if (minP !== null) { sql += ' AND p.price >= ?'; args.push(minP); }
  if (maxP !== null) { sql += ' AND p.price <= ?'; args.push(maxP); }
  if (req.query.q) {
    const q = '%' + str(req.query.q, 100) + '%';
    sql += ' AND (p.name_en LIKE ? OR p.name_bn LIKE ? OR p.desc_en LIKE ? OR p.desc_bn LIKE ? OR p.sku LIKE ?)';
    args.push(q, q, q, q, q);
  }
  if (req.query.ids) {
    const ids = String(req.query.ids).split(',').map((x) => toInt(x, 1)).filter(Boolean).slice(0, 100);
    if (!ids.length) return res.json([]);
    sql += ` AND p.id IN (${ids.map(() => '?').join(',')})`;
    args.push(...ids);
  }
  const sort = {
    price_asc: 'p.price ASC', price_desc: 'p.price DESC', new: 'p.id DESC',
    popular: '(SELECT COALESCE(SUM(qty),0) FROM order_items i WHERE i.product_id = p.id) DESC, p.id DESC',
    rating: 'rating IS NULL, rating DESC, review_count DESC',
  }[req.query.sort] || 'p.featured DESC, p.id DESC';
  sql += ` ORDER BY (p.stock > 0) DESC, ${sort}`;
  const limit = toInt(req.query.limit, 1, 100);
  if (limit) sql += ' LIMIT ' + limit;
  res.json(db.prepare(sql).all(...args));
});

function canReview(customerId, productId) {
  return !!db.prepare(`SELECT 1 FROM orders o JOIN order_items i ON i.order_id = o.id
    WHERE o.customer_id = ? AND i.product_id = ? AND o.status = 'delivered' LIMIT 1`).get(customerId, productId);
}
app.get('/api/products/:id', (req, res) => {
  const p = db.prepare(`SELECT ${PUBLIC_PRODUCT_COLS} FROM products p LEFT JOIN categories c ON c.id = p.category_id WHERE p.id = ? AND p.active = 1`).get(toInt(req.params.id, 1));
  if (!p) throw new HttpError(404, 'Product not found');
  p.images = db.prepare('SELECT file FROM product_images WHERE product_id = ? ORDER BY sort, id').all(p.id).map((r) => r.file);
  p.reviews = db.prepare('SELECT name, rating, comment, created_at FROM reviews WHERE product_id = ? AND approved = 1 ORDER BY id DESC LIMIT 50').all(p.id);
  const me = currentCustomer(req);
  p.can_review = !!(me && canReview(me.id, p.id));
  p.my_review = me ? db.prepare('SELECT rating, comment, approved FROM reviews WHERE product_id = ? AND customer_id = ?').get(p.id, me.id) || null : null;
  res.json(p);
});

app.post('/api/products/:id/reviews', (req, res) => {
  const me = requireCustomer(req);
  const pid = toInt(req.params.id, 1);
  if (!pid || !db.prepare('SELECT 1 FROM products WHERE id = ?').get(pid)) throw new HttpError(404, 'Product not found');
  if (!canReview(me.id, pid)) throw new HttpError(403, 'You can review a product after it has been delivered to you');
  const rating = toInt(req.body?.rating, 1, 5);
  if (!rating) throw bad('Please choose 1 to 5 stars');
  const comment = str(req.body?.comment, 1000);
  db.prepare(`INSERT INTO reviews (product_id, customer_id, name, rating, comment) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(product_id, customer_id) DO UPDATE SET rating = excluded.rating, comment = excluded.comment, name = excluded.name, approved = 0, created_at = datetime('now','localtime')`)
    .run(pid, me.id, me.name, rating, comment);
  res.status(201).json({ ok: true });
});

// ---------- ads (home page slider, banners, popup) ----------
const AD_PLACEMENTS = ['slider', 'banner', 'popup'];
const LIVE_AD = "active = 1 AND (starts_on IS NULL OR starts_on <= date('now','localtime')) AND (ends_on IS NULL OR ends_on >= date('now','localtime'))";
app.get('/api/ads', (req, res) => {
  res.json(db.prepare(`SELECT id, placement, title_en, title_bn, text_en, text_bn, button_en, button_bn, link, image, bg_color
    FROM ads WHERE ${LIVE_AD} ORDER BY sort, id DESC LIMIT 30`).all());
});
app.post('/api/ads/seen', (req, res) => {
  const ids = (Array.isArray(req.body?.ids) ? req.body.ids : []).map((x) => toInt(x, 1)).filter(Boolean).slice(0, 20);
  const up = db.prepare(`UPDATE ads SET views = views + 1 WHERE id = ? AND ${LIVE_AD}`);
  for (const id of new Set(ids)) up.run(id);
  res.json({ ok: true });
});
app.post('/api/ads/:id/click', (req, res) => {
  db.prepare(`UPDATE ads SET clicks = clicks + 1 WHERE id = ? AND ${LIVE_AD}`).run(toInt(req.params.id, 1));
  res.json({ ok: true });
});

// best approved reviews for the home page
app.get('/api/reviews/top', (req, res) => {
  res.json(db.prepare(`SELECT r.name, r.rating, r.comment, r.created_at, p.id AS product_id, p.name_en, p.name_bn, p.image
    FROM reviews r JOIN products p ON p.id = r.product_id
    WHERE r.approved = 1 AND r.rating >= 4 AND r.comment != '' AND p.active = 1 ORDER BY r.rating DESC, r.id DESC LIMIT 6`).all());
});

// Check a coupon before placing the order
app.post('/api/coupons/check', (req, res) => {
  const subtotal = toInt(req.body?.subtotal, 0) ?? 0;
  const c = applyCoupon(req.body?.code, subtotal);
  if (!c) throw bad('Please enter a coupon code');
  res.json({ code: c.code, type: c.type, value: c.value, discount: c.discount });
});

// Place an order
app.post('/api/orders', (req, res) => {
  const b = req.body || {};
  const s = getSettings();
  const name = str(b.name, 100);
  const phone = normPhone(b.phone);
  const address = str(b.address, 500);
  const area = b.area === 'outside' ? 'outside' : 'inside';
  const note = str(b.note, 500);
  if (!name) throw bad('Please enter your name');
  if (!phone) throw bad('Please enter a valid mobile number (01XXXXXXXXX)');
  if (address.length < 5) throw bad('Please enter your full address');
  if (db.prepare('SELECT 1 FROM blocked_phones WHERE phone = ?').get(phone)) throw new HttpError(403, 'We could not take this order online. Please call us to order.');

  const method = b.payment_method;
  let trx = null, sender = null, payStatus;
  if (method === 'bkash') {
    if (s.bkash_enabled !== '1' || !s.bkash_number) throw bad('bKash payment is not available right now');
    trx = bnDigits(b.bkash_trx).trim().toUpperCase();
    if (!/^[A-Z0-9]{8,12}$/.test(trx)) throw bad('Please enter the bKash Transaction ID (TrxID) from your SMS');
    sender = normPhone(b.bkash_sender);
    if (!sender) throw bad('Please enter the bKash number you paid from');
    if (db.prepare("SELECT 1 FROM orders WHERE bkash_trx = ? AND payment_status != 'rejected'").get(trx)) throw bad('This Transaction ID has already been used for another order');
    payStatus = 'pending';
  } else if (method === 'cod') {
    if (s.cod_enabled !== '1') throw bad('Cash on delivery is not available right now');
    payStatus = 'unpaid';
  } else {
    throw bad('Please choose a payment method');
  }

  // merge items (same product + same size = one line) + validate quantities
  if (!Array.isArray(b.items) || !b.items.length) throw bad('Your cart is empty');
  const wanted = new Map();
  for (const it of b.items.slice(0, 50)) {
    const id = toInt(it && it.id, 1), qty = toInt(it && it.qty, 1, 99);
    if (!id || !qty) throw bad('Invalid item in cart');
    const option = str(it.option, 40);
    const key = id + '|' + option;
    const prev = wanted.get(key);
    wanted.set(key, { id, option, qty: Math.min(99, (prev ? prev.qty : 0) + qty) });
  }
  orderRateLimit(clientIp(req));

  const customer = currentCustomer(req);
  const result = tx(() => {
    let subtotal = 0;
    const lines = [];
    const perProduct = new Map();
    for (const w of wanted.values()) {
      const p = db.prepare('SELECT id, name_en, name_bn, price, stock, options FROM products WHERE id = ? AND active = 1').get(w.id);
      if (!p) throw bad('An item in your cart is no longer available. Please refresh your cart.');
      const opts = optionList(p.options);
      const option = opts.length ? w.option : '';
      if (opts.length && !opts.includes(option)) throw bad(`Please choose a size/option for "${p.name_en}"`);
      perProduct.set(p.id, (perProduct.get(p.id) || 0) + w.qty);
      if (p.stock < perProduct.get(p.id)) throw bad(p.stock > 0 ? `Only ${p.stock} left of "${p.name_en}"` : `"${p.name_en}" is out of stock`);
      subtotal += p.price * w.qty;
      lines.push({ ...p, qty: w.qty, option });
    }
    const coupon = applyCoupon(b.coupon, subtotal);
    const discount = coupon ? coupon.discount : 0;
    const delivery = deliveryCharge(s, area, subtotal);
    const total = subtotal - discount + delivery;
    const code = newOrderCode();
    const orderId = db.prepare(`INSERT INTO orders (code, customer_id, customer_name, phone, address, area, note, payment_method, bkash_trx, bkash_sender, payment_status, subtotal, delivery_charge, total, coupon_code, discount)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(code, customer ? customer.id : null, name, phone, address, area, note, method, trx, sender, payStatus, subtotal, delivery, total, coupon ? coupon.code : '', discount).lastInsertRowid;
    if (coupon) db.prepare('UPDATE coupons SET used = used + 1 WHERE id = ?').run(coupon.id);
    // remember the latest delivery address for next time
    if (customer) db.prepare('UPDATE customers SET address = ?, area = ? WHERE id = ?').run(address, area, customer.id);
    const addItem = db.prepare('INSERT INTO order_items (order_id, product_id, name_en, name_bn, price, qty, option) VALUES (?, ?, ?, ?, ?, ?, ?)');
    const takeStock = db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?');
    for (const l of lines) { addItem.run(orderId, l.id, l.name_en, l.name_bn, l.price, l.qty, l.option); takeStock.run(l.qty, l.id); }
    logEvent(orderId, 'status', 'pending', 'Order placed' + (method === 'bkash' ? ' (bKash TrxID ' + trx + ')' : ' (cash on delivery)'));
    return { code, total };
  });
  res.status(201).json(result);
});

// Track an order (needs order number + phone)
app.get('/api/orders/track', (req, res) => {
  const code = str(req.query.code, 20).toUpperCase();
  const phone = normPhone(req.query.phone);
  const o = phone && db.prepare('SELECT * FROM orders WHERE code = ? AND phone = ?').get(code.startsWith('ORD-') ? code : 'ORD-' + code, phone);
  if (!o) throw new HttpError(404, 'Order not found. Check the order number and phone number.');
  res.json(publicOrder(o));
});
function publicOrder(o) {
  return {
    code: o.code, customer_name: o.customer_name, area: o.area, payment_method: o.payment_method, payment_status: o.payment_status,
    status: o.status, subtotal: o.subtotal, delivery_charge: o.delivery_charge, discount: o.discount, coupon_code: o.coupon_code, total: o.total,
    courier: o.courier, tracking_code: o.tracking_code, created_at: o.created_at,
    items: db.prepare('SELECT product_id AS id, name_en, name_bn, price, qty, option FROM order_items WHERE order_id = ?').all(o.id),
    // only status steps are shown to customers (never private notes)
    history: db.prepare("SELECT value AS status, created_at FROM order_events WHERE order_id = ? AND kind = 'status' ORDER BY id").all(o.id),
  };
}

// =====================================================================
// CUSTOMER ACCOUNTS (register / login with phone + password)
// =====================================================================
function startCustomerSession(req, res, customerId) {
  const token = crypto.randomBytes(32).toString('hex');
  const days = 30;
  db.prepare('DELETE FROM customer_sessions WHERE expires_at < ?').run(Date.now());
  db.prepare('INSERT INTO customer_sessions (token, customer_id, expires_at) VALUES (?, ?, ?)').run(sha(token), customerId, Date.now() + days * 864e5);
  res.setHeader('Set-Cookie', sessionCookie(req, 'cid', token, days * 86400));
}
function requireCustomer(req) {
  const c = currentCustomer(req);
  if (!c) throw new HttpError(401, 'Please log in');
  return c;
}

app.get('/api/account/me', (req, res) => res.json({ customer: currentCustomer(req) }));

app.post('/api/account/register', (req, res) => {
  const b = req.body || {};
  const name = str(b.name, 100);
  const phone = normPhone(b.phone);
  const email = str(b.email, 120);
  const password = String(b.password || '');
  if (!name) throw bad('Please enter your name');
  if (!phone) throw bad('Please enter a valid mobile number (01XXXXXXXXX)');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw bad('Please enter a valid email or leave it empty');
  if (password.length < 6) throw bad('Password must be at least 6 characters');
  if (db.prepare('SELECT 1 FROM customers WHERE phone = ?').get(phone)) throw bad('An account with this phone number already exists. Please log in.');
  const id = db.prepare('INSERT INTO customers (name, phone, email, password_hash) VALUES (?, ?, ?, ?)').run(name, phone, email, hashPassword(password)).lastInsertRowid;
  startCustomerSession(req, res, id);
  res.status(201).json({ customer: currentCustomerById(id) });
});
const currentCustomerById = (id) => db.prepare('SELECT id, name, phone, email, address, area, created_at FROM customers WHERE id = ?').get(id);

app.post('/api/account/login', (req, res) => {
  const key = 'c:' + clientIp(req);
  checkLock(key);
  const phone = normPhone(req.body?.phone);
  const c = phone && db.prepare('SELECT * FROM customers WHERE phone = ?').get(phone);
  if (!c || !verifyPassword(String(req.body?.password || ''), c.password_hash)) {
    loginFailed(key);
    throw new HttpError(401, 'Wrong phone number or password');
  }
  attempts.delete(key);
  startCustomerSession(req, res, c.id);
  res.json({ customer: currentCustomerById(c.id) });
});

app.post('/api/account/logout', (req, res) => {
  const t = getCookie(req, 'cid');
  if (t) db.prepare('DELETE FROM customer_sessions WHERE token = ?').run(sha(t));
  res.setHeader('Set-Cookie', sessionCookie(req, 'cid', '', 0));
  res.json({ ok: true });
});

app.put('/api/account/profile', (req, res) => {
  const c = requireCustomer(req);
  const b = req.body || {};
  const name = str(b.name, 100) || c.name;
  const email = str(b.email, 120);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw bad('Please enter a valid email or leave it empty');
  db.prepare('UPDATE customers SET name = ?, email = ?, address = ?, area = ? WHERE id = ?')
    .run(name, email, str(b.address, 500), b.area === 'outside' ? 'outside' : 'inside', c.id);
  res.json({ customer: currentCustomerById(c.id) });
});

app.post('/api/account/password', (req, res) => {
  const c = requireCustomer(req);
  const row = db.prepare('SELECT password_hash FROM customers WHERE id = ?').get(c.id);
  if (!verifyPassword(String(req.body?.current || ''), row.password_hash)) throw bad('Current password is wrong');
  const pw = String(req.body?.password || '');
  if (pw.length < 6) throw bad('New password must be at least 6 characters');
  db.prepare('UPDATE customers SET password_hash = ? WHERE id = ?').run(hashPassword(pw), c.id);
  res.json({ ok: true });
});

// Orders the logged-in customer placed while logged in.
// (Guest orders are not matched by phone: there is no SMS check, so someone could register with another person's number.)
app.get('/api/account/orders', (req, res) => {
  const c = requireCustomer(req);
  const list = db.prepare('SELECT * FROM orders WHERE customer_id = ? ORDER BY id DESC LIMIT 100').all(c.id);
  res.json(list.map(publicOrder));
});

// =====================================================================
// ADMIN: login / first-time setup
// =====================================================================
app.get('/api/admin/setup-needed', (req, res) => {
  res.json({ needed: one('SELECT COUNT(*) FROM admins') === 0, local: isLocalRequest(req) });
});

app.post('/api/admin/setup', (req, res) => {
  if (one('SELECT COUNT(*) FROM admins') > 0) throw new HttpError(403, 'Admin account already exists');
  if (!isLocalRequest(req)) throw new HttpError(403, 'First-time setup must be done on the shop PC at http://localhost:' + PORT + '/admin');
  const username = str(req.body?.username, 40);
  const password = String(req.body?.password || '');
  if (!/^[A-Za-z0-9_.-]{3,40}$/.test(username)) throw bad('Username: 3–40 letters or numbers');
  if (password.length < 8) throw bad('Password must be at least 8 characters');
  const id = db.prepare('INSERT INTO admins (username, password_hash) VALUES (?, ?)').run(username, hashPassword(password)).lastInsertRowid;
  startSession(req, res, id);
  res.json({ username });
});

function startSession(req, res, adminId) {
  const token = crypto.randomBytes(32).toString('hex');
  const days = 7;
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
  db.prepare('INSERT INTO sessions (token, admin_id, expires_at) VALUES (?, ?, ?)').run(sha(token), adminId, Date.now() + days * 864e5);
  res.setHeader('Set-Cookie', sessionCookie(req, 'sid', token, days * 86400));
}

app.post('/api/admin/login', (req, res) => {
  const key = 'a:' + clientIp(req);
  // On the shop PC itself (http://localhost) the owner is never locked out, so a lock can always be undone there.
  const onShopPc = isLocalRequest(req);
  if (!onShopPc) checkLock(key);
  const admin = db.prepare('SELECT * FROM admins WHERE username = ?').get(str(req.body?.username, 40));
  if (!admin || !verifyPassword(String(req.body?.password || ''), admin.password_hash)) {
    if (!onShopPc) loginFailed(key);
    throw new HttpError(401, 'Wrong username or password');
  }
  attempts.delete(key);
  startSession(req, res, admin.id);
  res.json({ username: admin.username });
});

app.post('/api/admin/logout', (req, res) => {
  const t = getCookie(req, 'sid');
  if (t) db.prepare('DELETE FROM sessions WHERE token = ?').run(sha(t));
  res.setHeader('Set-Cookie', sessionCookie(req, 'sid', '', 0));
  res.json({ ok: true });
});

// Everything below needs a logged-in admin
app.use('/api/admin', (req, res, next) => {
  const t = getCookie(req, 'sid');
  const row = t && db.prepare('SELECT a.id, a.username FROM sessions s JOIN admins a ON a.id = s.admin_id WHERE s.token = ? AND s.expires_at > ?').get(sha(t), Date.now());
  if (!row) return res.status(401).json({ error: 'Please log in' });
  req.admin = row;
  next();
});

app.get('/api/admin/me', (req, res) => res.json({ username: req.admin.username }));

app.post('/api/admin/password', (req, res) => {
  const admin = db.prepare('SELECT * FROM admins WHERE id = ?').get(req.admin.id);
  if (!verifyPassword(String(req.body?.current || ''), admin.password_hash)) throw bad('Current password is wrong');
  const pw = String(req.body?.password || '');
  if (pw.length < 8) throw bad('New password must be at least 8 characters');
  db.prepare('UPDATE admins SET password_hash = ? WHERE id = ?').run(hashPassword(pw), admin.id);
  // log out other devices
  const t = getCookie(req, 'sid');
  db.prepare('DELETE FROM sessions WHERE admin_id = ? AND token != ?').run(admin.id, sha(t));
  res.json({ ok: true });
});

// ---------- dashboard ----------
app.get('/api/admin/stats', (req, res) => {
  res.json({
    orders_today: one("SELECT COUNT(*) FROM orders WHERE date(created_at) = date('now','localtime')"),
    sales_today: one("SELECT COALESCE(SUM(total),0) FROM orders WHERE date(created_at) = date('now','localtime') AND status NOT IN ('cancelled','returned')"),
    verify: one("SELECT COUNT(*) FROM orders WHERE payment_method = 'bkash' AND payment_status = 'pending' AND status != 'cancelled'"),
    to_process: one("SELECT COUNT(*) FROM orders WHERE status IN ('pending','confirmed')"),
    in_transit: one("SELECT COUNT(*) FROM orders WHERE status = 'shipped'"),
    cod_to_collect: one("SELECT COALESCE(SUM(total),0) FROM orders WHERE payment_method = 'cod' AND payment_status != 'paid' AND status = 'shipped'"),
    revenue: one("SELECT COALESCE(SUM(total),0) FROM orders WHERE payment_status = 'paid' AND status NOT IN ('cancelled','returned')"),
    orders_total: one('SELECT COUNT(*) FROM orders'),
    pending_reviews: one('SELECT COUNT(*) FROM reviews WHERE approved = 0'),
    latest_order_id: one('SELECT COALESCE(MAX(id),0) FROM orders'),
    low_stock: db.prepare('SELECT id, name_en, stock FROM products WHERE active = 1 AND stock <= 3 ORDER BY stock, id LIMIT 10').all(),
    recent: db.prepare('SELECT id, code, customer_name, total, status, payment_method, payment_status, created_at FROM orders ORDER BY id DESC LIMIT 8').all(),
  });
});

// ---------- reports ----------
app.get('/api/admin/reports', (req, res) => {
  const days = [7, 30, 90, 365].includes(Number(req.query.days)) ? Number(req.query.days) : 30;
  const since = `date('now','localtime','-${days - 1} days')`;
  const valid = "status NOT IN ('cancelled','returned')";
  const rows = db.prepare(`SELECT date(created_at) AS d, COUNT(*) AS orders, COALESCE(SUM(CASE WHEN ${valid} THEN total END),0) AS sales
    FROM orders WHERE date(created_at) >= ${since} GROUP BY d`).all();
  const byDay = new Map(rows.map((r) => [r.d, r]));
  const daily = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const k = localDate(d);
    daily.push({ date: k, orders: byDay.get(k)?.orders || 0, sales: byDay.get(k)?.sales || 0 });
  }
  const tot = db.prepare(`SELECT COUNT(*) AS orders, COALESCE(SUM(CASE WHEN ${valid} THEN total END),0) AS sales,
      COALESCE(SUM(CASE WHEN ${valid} THEN discount END),0) AS discounts,
      SUM(status = 'delivered') AS delivered, SUM(status = 'returned') AS returned, SUM(status = 'cancelled') AS cancelled,
      SUM(${valid}) AS valid_orders
    FROM orders WHERE date(created_at) >= ${since}`).get();
  res.json({
    days, daily,
    totals: {
      orders: tot.orders, sales: tot.sales, discounts: tot.discounts,
      avg_order: tot.valid_orders ? Math.round(tot.sales / tot.valid_orders) : 0,
      delivered: tot.delivered || 0, returned: tot.returned || 0, cancelled: tot.cancelled || 0,
      // of the orders that finished (delivered or returned), how many were delivered
      success_rate: (tot.delivered || 0) + (tot.returned || 0) ? Math.round((100 * (tot.delivered || 0)) / ((tot.delivered || 0) + (tot.returned || 0))) : null,
    },
    statuses: db.prepare(`SELECT status, COUNT(*) AS n FROM orders WHERE date(created_at) >= ${since} GROUP BY status ORDER BY n DESC`).all(),
    methods: db.prepare(`SELECT payment_method AS method, COUNT(*) AS n, COALESCE(SUM(total),0) AS sales FROM orders WHERE date(created_at) >= ${since} AND ${valid} GROUP BY payment_method`).all(),
    areas: db.prepare(`SELECT area, COUNT(*) AS n FROM orders WHERE date(created_at) >= ${since} AND ${valid} GROUP BY area`).all(),
    top_products: db.prepare(`SELECT i.name_en AS name, SUM(i.qty) AS qty, SUM(i.qty * i.price) AS revenue
      FROM order_items i JOIN orders o ON o.id = i.order_id WHERE date(o.created_at) >= ${since} AND o.${valid}
      GROUP BY COALESCE(i.product_id, i.name_en) ORDER BY qty DESC, revenue DESC LIMIT 10`).all(),
    coupons: db.prepare(`SELECT coupon_code AS code, COUNT(*) AS n, SUM(discount) AS discount FROM orders
      WHERE coupon_code != '' AND date(created_at) >= ${since} AND ${valid} GROUP BY coupon_code ORDER BY n DESC LIMIT 10`).all(),
  });
});

// ---------- orders ----------
function phoneRisk(o) {
  const r = db.prepare(`SELECT COUNT(*) AS total, COALESCE(SUM(status = 'delivered'),0) AS delivered,
      COALESCE(SUM(status = 'cancelled'),0) AS cancelled, COALESCE(SUM(status = 'returned'),0) AS returned
    FROM orders WHERE phone = ? AND id != ?`).get(o.phone, o.id);
  const finished = r.delivered + r.returned;
  return {
    ...r,
    success_rate: finished ? Math.round((100 * r.delivered) / finished) : null,
    blocked: db.prepare('SELECT reason, created_at FROM blocked_phones WHERE phone = ?').get(o.phone) || null,
    // another open order from the same phone within a day: often a double-click or a duplicate
    duplicates: db.prepare(`SELECT id, code, total, status FROM orders WHERE phone = ? AND id != ? AND status NOT IN ('cancelled','returned')
      AND ABS(julianday(created_at) - julianday(?)) <= 1 ORDER BY id DESC LIMIT 5`).all(o.phone, o.id, o.created_at),
  };
}
function adminOrder(id) {
  const o = db.prepare('SELECT * FROM orders WHERE id = ?').get(toInt(id, 1));
  if (!o) throw new HttpError(404, 'Order not found');
  o.items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(o.id);
  return o;
}

function orderWhere(q) {
  const where = [], args = [];
  const f = String(q.filter || 'all');
  if (f === 'verify') where.push("payment_method = 'bkash' AND payment_status = 'pending' AND status != 'cancelled'");
  else if (f === 'active') where.push("status IN ('pending','confirmed')");
  else if (STATUSES.includes(f)) { where.push('status = ?'); args.push(f); }
  const s = str(q.q, 100);
  if (s) {
    const l = '%' + s + '%';
    where.push('(code LIKE ? OR phone LIKE ? OR customer_name LIKE ? OR bkash_trx LIKE ? OR tracking_code LIKE ?)');
    args.push(l, l, l, l, l);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(q.from || '')) { where.push('date(created_at) >= ?'); args.push(q.from); }
  if (/^\d{4}-\d{2}-\d{2}$/.test(q.to || '')) { where.push('date(created_at) <= ?'); args.push(q.to); }
  return { sql: where.length ? ' WHERE ' + where.join(' AND ') : '', args };
}

app.get('/api/admin/orders', (req, res) => {
  const w = orderWhere(req.query);
  const sql = `SELECT o.*, (SELECT SUM(qty) FROM order_items WHERE order_id = o.id) AS item_count,
      (SELECT COUNT(*) FROM orders x WHERE x.phone = o.phone AND x.status = 'returned') AS phone_returns,
      (SELECT 1 FROM blocked_phones b WHERE b.phone = o.phone) AS phone_blocked
    FROM orders o${w.sql} ORDER BY o.id DESC LIMIT 500`;
  res.json(db.prepare(sql).all(...w.args));
});

// CSV export: ?format=courier gives Invoice, Name, Address, Phone, Amount, Note (amount = cash to collect)
const csvCell = (v) => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // stop spreadsheet formulas
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};
app.get('/api/admin/orders.csv', (req, res) => {
  const w = orderWhere(req.query);
  const list = db.prepare(`SELECT * FROM orders${w.sql} ORDER BY id DESC LIMIT 5000`).all(...w.args);
  const itemsOf = db.prepare('SELECT name_en, qty, option FROM order_items WHERE order_id = ?');
  const itemText = (o) => itemsOf.all(o.id).map((i) => `${i.name_en}${i.option ? ' (' + i.option + ')' : ''} x${i.qty}`).join('; ');
  let head, rows;
  if (req.query.format === 'courier') {
    head = ['Invoice', 'Name', 'Address', 'Phone', 'Amount', 'Note'];
    rows = list.map((o) => [o.code, o.customer_name, o.address, o.phone, o.payment_status === 'paid' ? 0 : o.total, [itemText(o), o.note].filter(Boolean).join(' | ')]);
  } else {
    head = ['Order', 'Date', 'Customer', 'Phone', 'Address', 'Area', 'Items', 'Subtotal', 'Discount', 'Coupon', 'Delivery', 'Total', 'Payment method', 'Payment', 'bKash TrxID', 'Status', 'Courier', 'Tracking', 'Customer note', 'Admin note'];
    rows = list.map((o) => [o.code, o.created_at, o.customer_name, o.phone, o.address, o.area, itemText(o), o.subtotal, o.discount, o.coupon_code, o.delivery_charge, o.total,
      o.payment_method, PAY_LABEL[o.payment_status] || o.payment_status, o.bkash_trx || '', STATUS_LABEL[o.status] || o.status, o.courier, o.tracking_code, o.note, o.admin_note]);
  }
  const csv = '\ufeff' + [head, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');
  res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="orders-${req.query.format === 'courier' ? 'courier-' : ''}${localDate()}.csv"` });
  res.send(csv);
});

app.get('/api/admin/orders/:id', (req, res) => {
  const o = adminOrder(req.params.id);
  o.events = db.prepare('SELECT kind, value, message, by_admin, created_at FROM order_events WHERE order_id = ? ORDER BY id').all(o.id);
  o.risk = phoneRisk(o);
  res.json(o);
});

// One place that changes an order, so stock and history always stay correct.
function updateOrder(o, b, by) {
  let status = o.status, pay = o.payment_status, note = o.admin_note, courier = o.courier, tracking = o.tracking_code;
  if (b.status !== undefined) { if (!STATUSES.includes(b.status)) throw bad('Invalid status'); status = b.status; }
  if (b.payment_status !== undefined) { if (!PAY_STATUSES.includes(b.payment_status)) throw bad('Invalid payment status'); pay = b.payment_status; }
  if (b.admin_note !== undefined) note = str(b.admin_note, 1000);
  if (b.courier !== undefined) courier = str(b.courier, 40);
  if (b.tracking_code !== undefined) tracking = str(b.tracking_code, 60);
  if (CLOSED.includes(o.status) && status !== o.status) throw bad(`Order ${o.code} is ${o.status} and cannot be reopened. Ask the customer to order again.`);
  if (status === 'returned' && !['shipped', 'delivered'].includes(o.status) && o.status !== 'returned') throw bad(`Order ${o.code}: only shipped or delivered orders can be marked as returned`);
  tx(() => {
    if (CLOSED.includes(status) && !CLOSED.includes(o.status)) {
      const back = db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?');
      for (const it of o.items) if (it.product_id) back.run(it.qty, it.product_id);
    }
    db.prepare("UPDATE orders SET status = ?, payment_status = ?, admin_note = ?, courier = ?, tracking_code = ?, updated_at = datetime('now','localtime') WHERE id = ?")
      .run(status, pay, note, courier, tracking, o.id);
    if (status !== o.status) logEvent(o.id, 'status', status, 'Status: ' + STATUS_LABEL[status] + (CLOSED.includes(status) ? ' (items back in stock)' : ''), by);
    if (pay !== o.payment_status) logEvent(o.id, 'payment', pay, 'Payment: ' + PAY_LABEL[pay], by);
    if (courier !== o.courier || tracking !== o.tracking_code) logEvent(o.id, 'courier', tracking, `Courier: ${courier || '—'}${tracking ? ' · ' + tracking : ''}`, by);
    if (note !== o.admin_note) logEvent(o.id, 'note', '', 'Private note updated', by);
  });
}

app.patch('/api/admin/orders/:id', (req, res) => {
  updateOrder(adminOrder(req.params.id), req.body || {}, req.admin.username);
  res.json({ ok: true });
});

// Change many orders at once (e.g. mark today's parcels as shipped)
app.post('/api/admin/orders/bulk', (req, res) => {
  const ids = (Array.isArray(req.body?.ids) ? req.body.ids : []).map((x) => toInt(x, 1)).filter(Boolean).slice(0, 300);
  const status = req.body?.status;
  if (!ids.length) throw bad('Select at least one order');
  if (!['confirmed', 'shipped', 'delivered'].includes(status)) throw bad('Invalid status');
  let done = 0;
  const errors = [];
  for (const id of ids) {
    try {
      const o = adminOrder(id);
      if (o.status === status) continue;
      const body = { status };
      if (status === 'delivered' && o.payment_method === 'cod' && req.body.mark_cod_paid) body.payment_status = 'paid';
      updateOrder(o, body, req.admin.username);
      done++;
    } catch (e) { errors.push(e.message); }
  }
  res.json({ done, errors });
});

// ---------- blocked phones (fake orders) ----------
app.get('/api/admin/blocked', (req, res) => res.json(db.prepare('SELECT * FROM blocked_phones ORDER BY created_at DESC').all()));
app.post('/api/admin/blocked', (req, res) => {
  const phone = normPhone(req.body?.phone);
  if (!phone) throw bad('Phone must look like 01XXXXXXXXX');
  db.prepare('INSERT INTO blocked_phones (phone, reason) VALUES (?, ?) ON CONFLICT(phone) DO UPDATE SET reason = excluded.reason').run(phone, str(req.body?.reason, 200));
  res.json({ ok: true });
});
app.delete('/api/admin/blocked/:phone', (req, res) => {
  db.prepare('DELETE FROM blocked_phones WHERE phone = ?').run(normPhone(req.params.phone) || '');
  res.json({ ok: true });
});

// ---------- products ----------
function productFields(b) {
  const f = {
    name_en: str(b.name_en, 150), name_bn: str(b.name_bn, 150),
    desc_en: str(b.desc_en, 3000), desc_bn: str(b.desc_bn, 3000),
    price: toInt(b.price, 0), old_price: toInt(b.old_price, 0), stock: toInt(b.stock, 0, 1e6),
    category_id: toInt(b.category_id, 1), active: b.active === '0' ? 0 : 1, featured: b.featured === '1' ? 1 : 0,
    options: optionList(str(b.options, 300)).map((x) => x.slice(0, 40)).slice(0, 20).join(', '),
    sku: str(b.sku, 60),
  };
  if (!f.name_en) throw bad('English name is required');
  if (f.price === null) throw bad('Price must be a whole number (Taka)');
  if (f.stock === null) throw bad('Stock must be a whole number');
  if (f.old_price !== null && f.old_price <= f.price) f.old_price = null; // an "old price" lower than the price makes no sense
  return f;
}

app.get('/api/admin/products', (req, res) => {
  res.json(db.prepare(`SELECT p.*, c.name_en AS category_name,
      (SELECT COUNT(*) FROM product_images i WHERE i.product_id = p.id) AS image_count,
      (SELECT COALESCE(SUM(qty),0) FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE oi.product_id = p.id AND o.status NOT IN ('cancelled','returned')) AS sold
    FROM products p LEFT JOIN categories c ON c.id = p.category_id ORDER BY p.id DESC`).all());
});

app.post('/api/admin/products', upload.single('image'), (req, res) => {
  const f = productFields(req.body || {});
  const id = db.prepare('INSERT INTO products (category_id, name_en, name_bn, desc_en, desc_bn, price, old_price, stock, image, active, featured, options, sku) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(f.category_id, f.name_en, f.name_bn, f.desc_en, f.desc_bn, f.price, f.old_price, f.stock, req.file ? req.file.filename : null, f.active, f.featured, f.options, f.sku).lastInsertRowid;
  res.status(201).json({ id });
});

app.put('/api/admin/products/:id', upload.single('image'), (req, res) => {
  const p = db.prepare('SELECT * FROM products WHERE id = ?').get(toInt(req.params.id, 1));
  if (!p) throw new HttpError(404, 'Product not found');
  const f = productFields(req.body || {});
  let image = p.image;
  if (req.file || req.body.remove_image === '1') { removeUpload(p.image); image = req.file ? req.file.filename : null; }
  db.prepare('UPDATE products SET category_id = ?, name_en = ?, name_bn = ?, desc_en = ?, desc_bn = ?, price = ?, old_price = ?, stock = ?, image = ?, active = ?, featured = ?, options = ?, sku = ? WHERE id = ?')
    .run(f.category_id, f.name_en, f.name_bn, f.desc_en, f.desc_bn, f.price, f.old_price, f.stock, image, f.active, f.featured, f.options, f.sku, p.id);
  res.json({ id: p.id });
});

// quick stock change from the product list
app.patch('/api/admin/products/:id/stock', (req, res) => {
  const stock = toInt(req.body?.stock, 0, 1e6);
  if (stock === null) throw bad('Stock must be a whole number');
  const r = db.prepare('UPDATE products SET stock = ? WHERE id = ?').run(stock, toInt(req.params.id, 1));
  if (!r.changes) throw new HttpError(404, 'Product not found');
  res.json({ ok: true });
});

app.delete('/api/admin/products/:id', (req, res) => {
  const p = db.prepare('SELECT * FROM products WHERE id = ?').get(toInt(req.params.id, 1));
  if (!p) throw new HttpError(404, 'Product not found');
  const extra = db.prepare('SELECT file FROM product_images WHERE product_id = ?').all(p.id);
  db.prepare('DELETE FROM products WHERE id = ?').run(p.id);
  removeUpload(p.image);
  for (const r of extra) removeUpload(r.file);
  res.json({ ok: true });
});

// extra product photos (gallery)
app.get('/api/admin/products/:id/images', (req, res) => {
  res.json(db.prepare('SELECT id, file FROM product_images WHERE product_id = ? ORDER BY sort, id').all(toInt(req.params.id, 1)));
});
app.post('/api/admin/products/:id/images', uploadMany.array('images', 8), (req, res) => {
  const pid = toInt(req.params.id, 1);
  const files = req.files || [];
  const cleanup = () => files.forEach((f) => removeUpload(f.filename));
  if (!pid || !db.prepare('SELECT 1 FROM products WHERE id = ?').get(pid)) { cleanup(); throw new HttpError(404, 'Product not found'); }
  if (!files.length) throw bad('Please choose at least one photo');
  if (one('SELECT COUNT(*) FROM product_images WHERE product_id = ?', pid) + files.length > 8) { cleanup(); throw bad('A product can have at most 8 extra photos'); }
  let sort = one('SELECT COALESCE(MAX(sort),0) FROM product_images WHERE product_id = ?', pid);
  const ins = db.prepare('INSERT INTO product_images (product_id, file, sort) VALUES (?, ?, ?)');
  for (const f of files) ins.run(pid, f.filename, ++sort);
  res.status(201).json({ ok: true });
});
app.delete('/api/admin/products/:id/images/:imageId', (req, res) => {
  const r = db.prepare('SELECT * FROM product_images WHERE id = ? AND product_id = ?').get(toInt(req.params.imageId, 1), toInt(req.params.id, 1));
  if (!r) throw new HttpError(404, 'Photo not found');
  db.prepare('DELETE FROM product_images WHERE id = ?').run(r.id);
  removeUpload(r.file);
  res.json({ ok: true });
});

// ---------- categories ----------
function categoryFields(b) {
  const f = { name_en: str(b.name_en, 60), name_bn: str(b.name_bn, 60), icon: str(b.icon, 8) || '🛍️', sort: toInt(b.sort, 0, 9999) ?? 0 };
  if (!f.name_en) throw bad('English name is required');
  f.slug = slugify(b.slug || f.name_en);
  if (!f.slug) throw bad('Please give the category an English name');
  return f;
}
function uniqueSlug(fn) {
  try { return fn(); } catch (e) {
    if (/UNIQUE/.test(e.message)) throw bad('Another category already uses this web name (slug)');
    throw e;
  }
}
app.get('/api/admin/categories', (req, res) => {
  res.json(db.prepare('SELECT c.*, (SELECT COUNT(*) FROM products WHERE category_id = c.id) AS product_count FROM categories c ORDER BY sort, id').all());
});
app.post('/api/admin/categories', (req, res) => {
  const f = categoryFields(req.body || {});
  const id = uniqueSlug(() => db.prepare('INSERT INTO categories (slug, name_en, name_bn, icon, sort) VALUES (?, ?, ?, ?, ?)').run(f.slug, f.name_en, f.name_bn, f.icon, f.sort).lastInsertRowid);
  res.status(201).json({ id });
});
app.put('/api/admin/categories/:id', (req, res) => {
  const f = categoryFields(req.body || {});
  const r = uniqueSlug(() => db.prepare('UPDATE categories SET slug = ?, name_en = ?, name_bn = ?, icon = ?, sort = ? WHERE id = ?').run(f.slug, f.name_en, f.name_bn, f.icon, f.sort, toInt(req.params.id, 1)));
  if (!r.changes) throw new HttpError(404, 'Category not found');
  res.json({ ok: true });
});
app.delete('/api/admin/categories/:id', (req, res) => {
  db.prepare('DELETE FROM categories WHERE id = ?').run(toInt(req.params.id, 1));
  res.json({ ok: true });
});

// ---------- coupons ----------
function couponFields(b) {
  const f = {
    code: str(b.code, 30).toUpperCase(),
    type: b.type === 'fixed' ? 'fixed' : 'percent',
    value: toInt(b.value, 1, 1e7),
    min_order: toInt(b.min_order, 0, 1e7) ?? 0,
    max_uses: toInt(b.max_uses, 1, 1e7),
    expires_on: /^\d{4}-\d{2}-\d{2}$/.test(b.expires_on || '') ? b.expires_on : null,
    active: b.active === false || b.active === '0' ? 0 : 1,
  };
  if (!/^[A-Z0-9_-]{3,30}$/.test(f.code)) throw bad('Code: 3–30 letters or numbers, no spaces (e.g. EID10)');
  if (!f.value) throw bad('Discount must be a whole number above 0');
  if (f.type === 'percent' && f.value > 90) throw bad('Percent discount must be 90 or less');
  return f;
}
function uniqueCode(fn) {
  try { return fn(); } catch (e) {
    if (/UNIQUE/.test(e.message)) throw bad('Another coupon already uses this code');
    throw e;
  }
}
app.get('/api/admin/coupons', (req, res) => {
  res.json(db.prepare(`SELECT c.*, (SELECT COALESCE(SUM(discount),0) FROM orders o WHERE o.coupon_code = c.code AND o.status NOT IN ('cancelled','returned')) AS total_discount
    FROM coupons c ORDER BY c.id DESC`).all());
});
app.post('/api/admin/coupons', (req, res) => {
  const f = couponFields(req.body || {});
  const id = uniqueCode(() => db.prepare('INSERT INTO coupons (code, type, value, min_order, max_uses, expires_on, active) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(f.code, f.type, f.value, f.min_order, f.max_uses, f.expires_on, f.active).lastInsertRowid);
  res.status(201).json({ id });
});
app.put('/api/admin/coupons/:id', (req, res) => {
  const f = couponFields(req.body || {});
  const r = uniqueCode(() => db.prepare('UPDATE coupons SET code = ?, type = ?, value = ?, min_order = ?, max_uses = ?, expires_on = ?, active = ? WHERE id = ?')
    .run(f.code, f.type, f.value, f.min_order, f.max_uses, f.expires_on, f.active, toInt(req.params.id, 1)));
  if (!r.changes) throw new HttpError(404, 'Coupon not found');
  res.json({ ok: true });
});
app.delete('/api/admin/coupons/:id', (req, res) => {
  db.prepare('DELETE FROM coupons WHERE id = ?').run(toInt(req.params.id, 1));
  res.json({ ok: true });
});

// ---------- ads ----------
function adFields(b) {
  const date = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v || '') ? v : null);
  const f = {
    placement: AD_PLACEMENTS.includes(b.placement) ? b.placement : 'slider',
    title_en: str(b.title_en, 120), title_bn: str(b.title_bn, 120),
    text_en: str(b.text_en, 300), text_bn: str(b.text_bn, 300),
    button_en: str(b.button_en, 40), button_bn: str(b.button_bn, 40),
    link: str(b.link, 500), bg_color: str(b.bg_color, 7),
    starts_on: date(b.starts_on), ends_on: date(b.ends_on),
    active: b.active === '0' ? 0 : 1, sort: toInt(b.sort, 0, 9999) ?? 0,
  };
  if (f.link && !/^#\//.test(f.link) && !/^https?:\/\/[^\s"'<>]+$/.test(f.link)) throw bad('Link must start with #/ (a page of your shop) or https://');
  if (f.bg_color && !/^#[0-9a-fA-F]{6}$/.test(f.bg_color)) f.bg_color = '';
  if (f.starts_on && f.ends_on && f.ends_on < f.starts_on) throw bad('The end date is before the start date');
  return f;
}
const AD_COLS = ['placement', 'title_en', 'title_bn', 'text_en', 'text_bn', 'button_en', 'button_bn', 'link', 'bg_color', 'starts_on', 'ends_on', 'active', 'sort'];
app.get('/api/admin/ads', (req, res) => {
  res.json(db.prepare(`SELECT *, (${LIVE_AD}) AS live FROM ads ORDER BY placement, sort, id DESC`).all());
});
app.post('/api/admin/ads', upload.single('image'), (req, res) => {
  const f = adFields(req.body || {});
  if (!req.file && !f.title_en && !f.title_bn) throw bad('Add a picture or a title');
  const id = db.prepare(`INSERT INTO ads (${AD_COLS.join(', ')}, image) VALUES (${AD_COLS.map(() => '?').join(', ')}, ?)`)
    .run(...AD_COLS.map((k) => f[k]), req.file ? req.file.filename : null).lastInsertRowid;
  res.status(201).json({ id });
});
app.put('/api/admin/ads/:id', upload.single('image'), (req, res) => {
  const ad = db.prepare('SELECT * FROM ads WHERE id = ?').get(toInt(req.params.id, 1));
  if (!ad) throw new HttpError(404, 'Ad not found');
  const f = adFields(req.body || {});
  let image = ad.image;
  if (req.file || req.body.remove_image === '1') { removeUpload(ad.image); image = req.file ? req.file.filename : null; }
  if (!image && !f.title_en && !f.title_bn) throw bad('Add a picture or a title');
  db.prepare(`UPDATE ads SET ${AD_COLS.map((k) => k + ' = ?').join(', ')}, image = ? WHERE id = ?`).run(...AD_COLS.map((k) => f[k]), image, ad.id);
  res.json({ ok: true });
});
app.post('/api/admin/ads/:id/reset-stats', (req, res) => {
  db.prepare('UPDATE ads SET views = 0, clicks = 0 WHERE id = ?').run(toInt(req.params.id, 1));
  res.json({ ok: true });
});
app.delete('/api/admin/ads/:id', (req, res) => {
  const ad = db.prepare('SELECT * FROM ads WHERE id = ?').get(toInt(req.params.id, 1));
  if (!ad) throw new HttpError(404, 'Ad not found');
  db.prepare('DELETE FROM ads WHERE id = ?').run(ad.id);
  removeUpload(ad.image);
  res.json({ ok: true });
});

// ---------- reviews ----------
app.get('/api/admin/reviews', (req, res) => {
  const f = req.query.filter === 'all' ? '' : req.query.filter === 'approved' ? 'WHERE r.approved = 1' : 'WHERE r.approved = 0';
  res.json(db.prepare(`SELECT r.*, p.name_en AS product_name, p.image AS product_image, c.phone
    FROM reviews r JOIN products p ON p.id = r.product_id JOIN customers c ON c.id = r.customer_id ${f} ORDER BY r.id DESC LIMIT 300`).all());
});
app.patch('/api/admin/reviews/:id', (req, res) => {
  const r = db.prepare('UPDATE reviews SET approved = ? WHERE id = ?').run(req.body?.approved ? 1 : 0, toInt(req.params.id, 1));
  if (!r.changes) throw new HttpError(404, 'Review not found');
  res.json({ ok: true });
});
app.delete('/api/admin/reviews/:id', (req, res) => {
  db.prepare('DELETE FROM reviews WHERE id = ?').run(toInt(req.params.id, 1));
  res.json({ ok: true });
});

// ---------- settings ----------
app.get('/api/admin/settings', (req, res) => {
  const s = getSettings();
  delete s.seeded;
  res.json(s);
});
// "https://www.youtube.com/watch?v=ID", "https://youtu.be/ID", ".../shorts/ID", ".../embed/ID", ".../live/ID" or a bare ID
// -> the 11-character video id; '' for an empty value; null if it is not a YouTube link.
function youtubeId(value) {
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

app.put('/api/admin/settings', (req, res) => {
  const b = req.body || {};
  const clean = {};
  for (const k of SETTING_KEYS) if (b[k] !== undefined && !['logo', 'hero_image', 'hero_video'].includes(k)) clean[k] = str(b[k], 500);
  if (clean.brand_color !== undefined && !/^#[0-9a-fA-F]{6}$/.test(clean.brand_color)) throw bad('Brand colour must look like #a3214f');
  if (clean.hero_youtube !== undefined) {
    const id = youtubeId(clean.hero_youtube);
    if (id === null) throw bad('That does not look like a YouTube video link (e.g. https://www.youtube.com/watch?v=…)');
    clean.hero_youtube = id;
  }
  if (clean.facebook_url && !/^https?:\/\//.test(clean.facebook_url)) throw bad('Facebook link must start with https://');
  for (const k of ['bkash_number', 'whatsapp_number']) {
    if (clean[k] !== undefined && clean[k] !== '') {
      const n = normPhone(clean[k]);
      if (!n) throw bad((k === 'bkash_number' ? 'bKash' : 'WhatsApp') + ' number must look like 01XXXXXXXXX');
      clean[k] = n;
    }
  }
  if (clean.bkash_type !== undefined && !['send_money', 'payment'].includes(clean.bkash_type)) throw bad('Invalid bKash type');
  for (const k of ['delivery_inside', 'delivery_outside', 'free_delivery_min']) {
    if (clean[k] === '' && k === 'free_delivery_min') clean[k] = '0';
    if (clean[k] !== undefined && toInt(clean[k], 0, 10000000) === null) throw bad('Delivery amounts must be whole numbers');
  }
  for (const k of ['bkash_enabled', 'cod_enabled']) if (clean[k] !== undefined) clean[k] = clean[k] === '1' ? '1' : '0';
  tx(() => { for (const [k, v] of Object.entries(clean)) setSetting(k, v); });
  res.json({ ok: true });
});

// ---------- branding images (logo, hero banner) ----------
const BRAND_KEYS = { logo: 'logo', hero: 'hero_image', video: 'hero_video' };
// background video for the home page (short, muted loop)
app.post('/api/admin/branding/video', uploadVideo.single('video'), (req, res) => {
  if (!req.file) throw bad('Please choose a video');
  removeUpload(getSettings().hero_video);
  setSetting('hero_video', req.file.filename);
  res.json({ hero_video: req.file.filename });
});
app.post('/api/admin/branding/:kind', upload.single('image'), (req, res) => {
  const key = BRAND_KEYS[req.params.kind];
  if (!key) throw new HttpError(404, 'Not found');
  if (!req.file) throw bad('Please choose an image');
  removeUpload(getSettings()[key]);
  setSetting(key, req.file.filename);
  res.json({ [key]: req.file.filename });
});
app.delete('/api/admin/branding/:kind', (req, res) => {
  const key = BRAND_KEYS[req.params.kind];
  if (!key) throw new HttpError(404, 'Not found');
  removeUpload(getSettings()[key]);
  setSetting(key, '');
  res.json({ ok: true });
});

// ---------- customers ----------
app.get('/api/admin/customers', (req, res) => {
  const q = str(req.query.q, 100);
  const l = '%' + q + '%';
  res.json(db.prepare(`SELECT c.id, c.name, c.phone, c.email, c.address, c.created_at,
      (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id) AS order_count,
      (SELECT COALESCE(SUM(total),0) FROM orders o WHERE o.customer_id = c.id AND o.status NOT IN ('cancelled','returned')) AS total_spent,
      (SELECT MAX(created_at) FROM orders o WHERE o.customer_id = c.id) AS last_order,
      (SELECT 1 FROM blocked_phones b WHERE b.phone = c.phone) AS blocked
    FROM customers c ${q ? 'WHERE c.name LIKE ? OR c.phone LIKE ? OR c.email LIKE ?' : ''} ORDER BY c.id DESC LIMIT 500`).all(...(q ? [l, l, l] : [])));
});
app.post('/api/admin/customers/:id/password', (req, res) => {
  const pw = String(req.body?.password || '');
  if (pw.length < 6) throw bad('Password must be at least 6 characters');
  const id = toInt(req.params.id, 1);
  const r = db.prepare('UPDATE customers SET password_hash = ? WHERE id = ?').run(hashPassword(pw), id);
  if (!r.changes) throw new HttpError(404, 'Customer not found');
  db.prepare('DELETE FROM customer_sessions WHERE customer_id = ?').run(id);
  res.json({ ok: true });
});

// ---------- backup download ----------
app.get('/api/admin/backup', (req, res) => {
  const file = path.join(DATA_DIR, `download-${Date.now()}.db`);
  backupTo(file);
  res.download(file, `shop-backup-${localDate()}.db`, () => fs.unlink(file, () => {}));
});

// ---------- errors ----------
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, req, res, next) => {
  if (req.file) fs.unlink(req.file.path, () => {});
  if (Array.isArray(req.files) && (err.status || 500) >= 400) for (const f of req.files) fs.unlink(f.path, () => {});
  if (err instanceof multer.MulterError) {
    const msg = { LIMIT_FILE_SIZE: req.path.endsWith('/video') ? 'Video is too large (max 40 MB). Use a shorter or smaller video.' : 'Image is too large (max 5 MB)', LIMIT_FILE_COUNT: 'Too many photos at once (max 8)', LIMIT_UNEXPECTED_FILE: 'Too many photos at once (max 8)' }[err.code];
    return res.status(400).json({ error: msg || err.message });
  }
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Something went wrong on the server' : err.message });
});

startDailyBackups();
app.listen(PORT, HOST, () => {
  console.log('\n  ✅ Shop is running!');
  console.log(`     Website:     http://localhost:${PORT}`);
  console.log(`     Admin panel: http://localhost:${PORT}/admin`);
  console.log('     Keep this window open. Close it to stop the shop.\n');
});
