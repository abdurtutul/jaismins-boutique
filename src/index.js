// Jaismin's Boutique: the whole shop on Cloudflare (no PC needed).
//   website + admin panel files  -> Workers Static Assets (public/)
//   API (/api/*)                 -> this Worker, data in Cloudflare D1 (SQLite)
//   photos and videos (/uploads) -> Workers KV ("up:<file name>")
//   daily backup                 -> Cron Trigger, JSON copy in KV ("backup:<date>", newest 7 kept)
import {
  makeDb, HttpError, bad, json, withSecurity, str, toInt, bnDigits, normPhone, optionList, slugify,
  randomHex, sha, newOrderCode, getCookie, sessionCookie, localDate,
  isFile, checkFile, saveUpload, removeUpload, serveUpload,
  SETTING_KEYS, getSettings, setSettingSt, youtubeId, SOCIAL_SITES, socialUrl,
} from './lib.js';
import { hashPassword, verifyPassword } from './password.js';

const STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled', 'returned'];
const CLOSED = ['cancelled', 'returned']; // items went back to stock; order can't be reopened
const PAY_STATUSES = ['pending', 'paid', 'rejected', 'unpaid'];
const STATUS_LABEL = { pending: 'New', confirmed: 'Confirmed', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled', returned: 'Returned' };
const PAY_LABEL = { pending: 'Checking payment', paid: 'Paid', rejected: 'Payment not received', unpaid: 'Not paid yet' };
const NOW = "datetime('now','+6 hours')"; // Bangladesh time
const TODAY = "date('now','+6 hours')";

// ---------- tiny router ----------
const routes = [];
function route(method, path, handler) {
  const keys = [];
  const re = new RegExp('^' + path.replace(/\./g, '\\.').replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '$');
  routes.push({ method, re, keys, handler });
}
const GET = (p, h) => route('GET', p, h), POST = (p, h) => route('POST', p, h), PUT = (p, h) => route('PUT', p, h),
  PATCH = (p, h) => route('PATCH', p, h), DELETE = (p, h) => route('DELETE', p, h);

// admin routes anyone may call; every other /api/admin/* route needs a logged-in admin
const OPEN_ADMIN = new Set(['/api/admin/setup-needed', '/api/admin/setup', '/api/admin/login', '/api/admin/logout']);

// ---------- brute-force + fake-order protection (kept in D1, so every Cloudflare location sees it) ----------
async function checkLock(c, key) {
  const a = await c.db.get('SELECT locked_until FROM login_attempts WHERE key = ?', key);
  if (a && a.locked_until > Date.now()) throw new HttpError(429, 'Too many wrong attempts. Try again in 15 minutes.');
}
async function loginFailed(c, key) {
  const a = await c.db.get('SELECT count, locked_until FROM login_attempts WHERE key = ?', key);
  let count = a && a.locked_until <= Date.now() ? a.count : 0;
  let lockedUntil = 0;
  if (++count >= 5) { lockedUntil = Date.now() + 15 * 60e3; count = 0; }
  await c.db.run(`INSERT INTO login_attempts (key, count, locked_until) VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET count = excluded.count, locked_until = excluded.locked_until`, key, count, lockedUntil);
}
const loginOk = (c, key) => c.db.run('DELETE FROM login_attempts WHERE key = ?', key);

async function orderRateLimit(c) {
  const n = await c.db.one('SELECT COUNT(*) FROM order_hits WHERE ip = ? AND at > ?', c.ip, Date.now() - 60 * 60e3);
  if (n >= 8) throw new HttpError(429, 'Too many orders from this connection. Please call us to order.');
}

// ---------- sessions ----------
async function currentCustomer(c) {
  if (c._customer !== undefined) return c._customer;
  const t = getCookie(c.req, 'cid');
  c._customer = (t && await c.db.get(`SELECT c.id, c.name, c.phone, c.email, c.address, c.area, c.created_at
    FROM customer_sessions s JOIN customers c ON c.id = s.customer_id WHERE s.token = ? AND s.expires_at > ?`, await sha(t), Date.now())) || null;
  return c._customer;
}
async function requireCustomer(c) {
  const me = await currentCustomer(c);
  if (!me) throw new HttpError(401, 'Please log in');
  return me;
}
async function startCustomerSession(c, customerId) {
  const token = randomHex(32);
  const days = 30;
  await c.db.batch([
    c.db.st('DELETE FROM customer_sessions WHERE expires_at < ?', Date.now()),
    c.db.st('INSERT INTO customer_sessions (token, customer_id, expires_at) VALUES (?, ?, ?)', await sha(token), customerId, Date.now() + days * 864e5),
  ]);
  c.cookies.push(sessionCookie(c.secure, 'cid', token, days * 86400));
}
async function startAdminSession(c, adminId) {
  const token = randomHex(32);
  const days = 7;
  await c.db.batch([
    c.db.st('DELETE FROM sessions WHERE expires_at < ?', Date.now()),
    c.db.st('INSERT INTO sessions (token, admin_id, expires_at) VALUES (?, ?, ?)', await sha(token), adminId, Date.now() + days * 864e5),
  ]);
  c.cookies.push(sessionCookie(c.secure, 'sid', token, days * 86400));
}
async function currentAdmin(c) {
  const t = getCookie(c.req, 'sid');
  return (t && await c.db.get('SELECT a.id, a.username FROM sessions s JOIN admins a ON a.id = s.admin_id WHERE s.token = ? AND s.expires_at > ?', await sha(t), Date.now())) || null;
}
const logEventSt = (db, orderIdSql, orderIdArg, kind, value, message, by = '') =>
  db.st(`INSERT INTO order_events (order_id, kind, value, message, by_admin) VALUES (${orderIdSql}, ?, ?, ?, ?)`, orderIdArg, kind, String(value ?? ''), message, by);

// ---------- coupons + delivery ----------
// Returns { id, code, type, value, discount }, null for no code, or throws a friendly error.
async function applyCoupon(db, rawCode, subtotal) {
  const code = str(rawCode, 30).toUpperCase();
  if (!code) return null;
  const cp = await db.get('SELECT * FROM coupons WHERE code = ?', code);
  if (!cp || !cp.active) throw bad('This coupon code is not valid');
  if (cp.expires_on && cp.expires_on < localDate()) throw bad('This coupon has expired');
  if (cp.max_uses !== null && cp.used >= cp.max_uses) throw bad('This coupon has been fully used');
  if (subtotal < cp.min_order) throw bad(`This coupon needs an order of at least ৳${cp.min_order}`);
  const d = cp.type === 'percent' ? Math.floor((subtotal * cp.value) / 100) : cp.value;
  return { id: cp.id, code: cp.code, type: cp.type, value: cp.value, discount: Math.max(0, Math.min(d, subtotal)) };
}
function deliveryCharge(s, area, subtotal) {
  const freeMin = Number(s.free_delivery_min) || 0;
  if (freeMin > 0 && subtotal >= freeMin) return 0;
  return Number(area === 'inside' ? s.delivery_inside : s.delivery_outside) || 0;
}
const isUnique = (e) => /UNIQUE constraint failed/i.test(e?.message || '') || /UNIQUE constraint failed/i.test(e?.cause?.message || '');
const isCheck = (e) => /CHECK constraint failed/i.test(e?.message || '') || /CHECK constraint failed/i.test(e?.cause?.message || '');
const marks = (n) => Array(n).fill('?').join(',');

// =====================================================================
// PUBLIC API (used by the shop website)
// =====================================================================
GET('/api/settings', async (c) => {
  const s = await getSettings(c.db);
  return {
    ...s,
    bkash_enabled: s.bkash_enabled === '1' && !!s.bkash_number,
    cod_enabled: s.cod_enabled === '1',
    delivery_inside: Number(s.delivery_inside) || 0,
    delivery_outside: Number(s.delivery_outside) || 0,
    free_delivery_min: Number(s.free_delivery_min) || 0,
    has_coupons: (await c.db.one(`SELECT COUNT(*) FROM coupons WHERE active = 1 AND (expires_on IS NULL OR expires_on >= ${TODAY}) AND (max_uses IS NULL OR used < max_uses)`)) > 0,
  };
});

GET('/api/categories', (c) => c.db.all(`SELECT c.id, c.slug, c.name_en, c.name_bn, c.icon,
    (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.active = 1) AS product_count,
    (SELECT image FROM products p WHERE p.category_id = c.id AND p.active = 1 AND p.image IS NOT NULL ORDER BY p.featured DESC, p.id DESC LIMIT 1) AS cover
  FROM categories c ORDER BY c.sort, c.id`));

const PUBLIC_PRODUCT_COLS = `p.id, p.category_id, p.name_en, p.name_bn, p.desc_en, p.desc_bn, p.price, p.old_price, p.stock, p.image, p.featured, p.options, c.slug AS category_slug,
  (SELECT ROUND(AVG(rating), 1) FROM reviews r WHERE r.product_id = p.id AND r.approved = 1) AS rating,
  (SELECT COUNT(*) FROM reviews r WHERE r.product_id = p.id AND r.approved = 1) AS review_count`;
GET('/api/products', async (c) => {
  const q = c.query;
  let sql = `SELECT ${PUBLIC_PRODUCT_COLS} FROM products p LEFT JOIN categories c ON c.id = p.category_id WHERE p.active = 1`;
  const args = [];
  if (q.category) { sql += ' AND c.slug = ?'; args.push(String(q.category)); }
  if (q.category_id) { sql += ' AND p.category_id = ?'; args.push(toInt(q.category_id, 1)); }
  if (q.exclude) { sql += ' AND p.id != ?'; args.push(toInt(q.exclude, 1)); }
  if (q.featured === '1') sql += ' AND p.featured = 1';
  if (q.sale === '1') sql += ' AND p.old_price > p.price';
  if (q.instock === '1') sql += ' AND p.stock > 0';
  const minP = toInt(q.min, 0), maxP = toInt(q.max, 0);
  if (minP !== null) { sql += ' AND p.price >= ?'; args.push(minP); }
  if (maxP !== null) { sql += ' AND p.price <= ?'; args.push(maxP); }
  if (q.q) {
    const like = '%' + str(q.q, 100) + '%';
    sql += ' AND (p.name_en LIKE ? OR p.name_bn LIKE ? OR p.desc_en LIKE ? OR p.desc_bn LIKE ? OR p.sku LIKE ?)';
    args.push(like, like, like, like, like);
  }
  if (q.ids) {
    const ids = String(q.ids).split(',').map((x) => toInt(x, 1)).filter(Boolean).slice(0, 80);
    if (!ids.length) return [];
    sql += ` AND p.id IN (${marks(ids.length)})`;
    args.push(...ids);
  }
  const sort = {
    price_asc: 'p.price ASC', price_desc: 'p.price DESC', new: 'p.id DESC',
    popular: '(SELECT COALESCE(SUM(qty),0) FROM order_items i WHERE i.product_id = p.id) DESC, p.id DESC',
    rating: 'rating IS NULL, rating DESC, review_count DESC',
  }[q.sort] || 'p.featured DESC, p.id DESC';
  sql += ` ORDER BY (p.stock > 0) DESC, ${sort}`;
  const limit = toInt(q.limit, 1, 100);
  if (limit) sql += ' LIMIT ' + limit;
  return c.db.all(sql, ...args);
});

const canReview = async (db, customerId, productId) => !!(await db.get(`SELECT 1 FROM orders o JOIN order_items i ON i.order_id = o.id
  WHERE o.customer_id = ? AND i.product_id = ? AND o.status = 'delivered' LIMIT 1`, customerId, productId));

GET('/api/products/:id', async (c) => {
  const id = toInt(c.params.id, 1);
  const p = await c.db.get(`SELECT ${PUBLIC_PRODUCT_COLS} FROM products p LEFT JOIN categories c ON c.id = p.category_id WHERE p.id = ? AND p.active = 1`, id);
  if (!p) throw new HttpError(404, 'Product not found');
  const [images, reviews, me] = await Promise.all([
    c.db.all('SELECT file FROM product_images WHERE product_id = ? ORDER BY sort, id', p.id),
    c.db.all('SELECT name, rating, comment, created_at FROM reviews WHERE product_id = ? AND approved = 1 ORDER BY id DESC LIMIT 50', p.id),
    currentCustomer(c),
  ]);
  p.images = images.map((r) => r.file);
  p.reviews = reviews;
  p.can_review = !!(me && await canReview(c.db, me.id, p.id));
  p.my_review = me ? await c.db.get('SELECT rating, comment, approved FROM reviews WHERE product_id = ? AND customer_id = ?', p.id, me.id) : null;
  return p;
});

POST('/api/products/:id/reviews', async (c) => {
  const me = await requireCustomer(c);
  const pid = toInt(c.params.id, 1);
  if (!pid || !await c.db.get('SELECT 1 FROM products WHERE id = ?', pid)) throw new HttpError(404, 'Product not found');
  if (!await canReview(c.db, me.id, pid)) throw new HttpError(403, 'You can review a product after it has been delivered to you');
  const rating = toInt(c.body.rating, 1, 5);
  if (!rating) throw bad('Please choose 1 to 5 stars');
  const comment = str(c.body.comment, 1000);
  await c.db.run(`INSERT INTO reviews (product_id, customer_id, name, rating, comment) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(product_id, customer_id) DO UPDATE SET rating = excluded.rating, comment = excluded.comment, name = excluded.name, approved = 0, created_at = ${NOW}`,
  pid, me.id, me.name, rating, comment);
  c.status = 201;
  return { ok: true };
});

// ---------- ads (home page slider, banners, popup) ----------
const AD_PLACEMENTS = ['slider', 'banner', 'popup'];
const LIVE_AD = `active = 1 AND (starts_on IS NULL OR starts_on <= ${TODAY}) AND (ends_on IS NULL OR ends_on >= ${TODAY})`;
GET('/api/ads', (c) => c.db.all(`SELECT id, placement, title_en, title_bn, text_en, text_bn, button_en, button_bn, link, image, bg_color
  FROM ads WHERE ${LIVE_AD} ORDER BY sort, id DESC LIMIT 30`));
POST('/api/ads/seen', async (c) => {
  const ids = [...new Set((Array.isArray(c.body.ids) ? c.body.ids : []).map((x) => toInt(x, 1)).filter(Boolean).slice(0, 20))];
  if (ids.length) await c.db.run(`UPDATE ads SET views = views + 1 WHERE id IN (${marks(ids.length)}) AND ${LIVE_AD}`, ...ids);
  return { ok: true };
});
POST('/api/ads/:id/click', async (c) => {
  await c.db.run(`UPDATE ads SET clicks = clicks + 1 WHERE id = ? AND ${LIVE_AD}`, toInt(c.params.id, 1));
  return { ok: true };
});

// best approved reviews for the home page
GET('/api/reviews/top', (c) => c.db.all(`SELECT r.name, r.rating, r.comment, r.created_at, p.id AS product_id, p.name_en, p.name_bn, p.image
  FROM reviews r JOIN products p ON p.id = r.product_id
  WHERE r.approved = 1 AND r.rating >= 4 AND r.comment != '' AND p.active = 1 ORDER BY r.rating DESC, r.id DESC LIMIT 6`));

// Check a coupon before placing the order
POST('/api/coupons/check', async (c) => {
  const subtotal = toInt(c.body.subtotal, 0) ?? 0;
  const cp = await applyCoupon(c.db, c.body.code, subtotal);
  if (!cp) throw bad('Please enter a coupon code');
  return { code: cp.code, type: cp.type, value: cp.value, discount: cp.discount };
});

// Place an order
POST('/api/orders', async (c) => {
  const b = c.body;
  const s = await getSettings(c.db);
  const name = str(b.name, 100);
  const phone = normPhone(b.phone);
  const address = str(b.address, 500);
  const area = b.area === 'outside' ? 'outside' : 'inside';
  const note = str(b.note, 500);
  if (!name) throw bad('Please enter your name');
  if (!phone) throw bad('Please enter a valid mobile number (01XXXXXXXXX)');
  if (address.length < 5) throw bad('Please enter your full address');
  if (await c.db.get('SELECT 1 FROM blocked_phones WHERE phone = ?', phone)) throw new HttpError(403, 'We could not take this order online. Please call us to order.');

  const method = b.payment_method;
  let trx = null, sender = null, payStatus;
  if (method === 'bkash') {
    if (s.bkash_enabled !== '1' || !s.bkash_number) throw bad('bKash payment is not available right now');
    trx = bnDigits(b.bkash_trx).trim().toUpperCase();
    if (!/^[A-Z0-9]{8,12}$/.test(trx)) throw bad('Please enter the bKash Transaction ID (TrxID) from your SMS');
    sender = normPhone(b.bkash_sender);
    if (!sender) throw bad('Please enter the bKash number you paid from');
    if (await c.db.get("SELECT 1 FROM orders WHERE bkash_trx = ? AND payment_status != 'rejected'", trx)) throw bad('This Transaction ID has already been used for another order');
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
  await orderRateLimit(c);
  const customer = await currentCustomer(c);

  const ids = [...new Set([...wanted.values()].map((w) => w.id))];
  const found = new Map((await c.db.all(`SELECT id, name_en, name_bn, price, stock, options FROM products WHERE active = 1 AND id IN (${marks(ids.length)})`, ...ids)).map((p) => [p.id, p]));
  let subtotal = 0;
  const lines = [];
  const perProduct = new Map();
  for (const w of wanted.values()) {
    const p = found.get(w.id);
    if (!p) throw bad('An item in your cart is no longer available. Please refresh your cart.');
    const opts = optionList(p.options);
    const option = opts.length ? w.option : '';
    if (opts.length && !opts.includes(option)) throw bad(`Please choose a size/option for "${p.name_en}"`);
    perProduct.set(p.id, (perProduct.get(p.id) || 0) + w.qty);
    if (p.stock < perProduct.get(p.id)) throw bad(p.stock > 0 ? `Only ${p.stock} left of "${p.name_en}"` : `"${p.name_en}" is out of stock`);
    subtotal += p.price * w.qty;
    lines.push({ ...p, qty: w.qty, option });
  }
  const coupon = await applyCoupon(c.db, b.coupon, subtotal);
  const discount = coupon ? coupon.discount : 0;
  const delivery = deliveryCharge(s, area, subtotal);
  const total = subtotal - discount + delivery;

  // Everything is written in one batch: all of it is saved, or nothing is.
  // If someone else bought the last piece a moment ago, the stock CHECK fails and the whole order is refused.
  for (let attempt = 0; ; attempt++) {
    const code = newOrderCode();
    const ORDER = '(SELECT id FROM orders WHERE code = ?)';
    try {
      await c.db.batch([
        c.db.st(`INSERT INTO orders (code, customer_id, customer_name, phone, address, area, note, payment_method, bkash_trx, bkash_sender, payment_status, subtotal, delivery_charge, total, coupon_code, discount)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        code, customer ? customer.id : null, name, phone, address, area, note, method, trx, sender, payStatus, subtotal, delivery, total, coupon ? coupon.code : '', discount),
        coupon && c.db.st('UPDATE coupons SET used = used + 1 WHERE id = ?', coupon.id),
        // remember the latest delivery address for next time
        customer && c.db.st('UPDATE customers SET address = ?, area = ? WHERE id = ?', address, area, customer.id),
        ...lines.map((l) => c.db.st(`INSERT INTO order_items (order_id, product_id, name_en, name_bn, price, qty, option) VALUES (${ORDER}, ?, ?, ?, ?, ?, ?)`,
          code, l.id, l.name_en, l.name_bn, l.price, l.qty, l.option)),
        ...[...perProduct].map(([pid, qty]) => c.db.st('UPDATE products SET stock = stock - ? WHERE id = ?', qty, pid)),
        logEventSt(c.db, ORDER, code, 'status', 'pending', 'Order placed' + (method === 'bkash' ? ' (bKash TrxID ' + trx + ')' : ' (cash on delivery)')),
        c.db.st('INSERT INTO order_hits (ip, at) VALUES (?, ?)', c.ip, Date.now()),
        c.db.st('DELETE FROM order_hits WHERE at < ?', Date.now() - 2 * 60 * 60e3),
      ]);
      c.status = 201;
      return { code, total };
    } catch (e) {
      if (isUnique(e) && /orders\.code/.test(String(e.message) + String(e.cause?.message)) && attempt < 2) continue; // order number taken: try another
      if (isCheck(e)) throw new HttpError(409, coupon ? 'An item just sold out or the coupon was used up. Please refresh your cart and try again.' : 'An item in your cart just sold out. Please refresh your cart and try again.');
      throw e;
    }
  }
});

// What customers may see about their orders (never private notes). One query each for items and history.
async function publicOrders(db, orders) {
  if (!orders.length) return [];
  const ids = orders.map((o) => o.id);
  const [items, history] = await Promise.all([
    db.all(`SELECT order_id, product_id AS id, name_en, name_bn, price, qty, option FROM order_items WHERE order_id IN (${marks(ids.length)}) ORDER BY id`, ...ids),
    db.all(`SELECT order_id, value AS status, created_at FROM order_events WHERE kind = 'status' AND order_id IN (${marks(ids.length)}) ORDER BY id`, ...ids),
  ]);
  const group = (rows) => {
    const m = new Map();
    for (const { order_id, ...r } of rows) { if (!m.has(order_id)) m.set(order_id, []); m.get(order_id).push(r); }
    return m;
  };
  const itemsBy = group(items), historyBy = group(history);
  return orders.map((o) => ({
    code: o.code, customer_name: o.customer_name, area: o.area, payment_method: o.payment_method, payment_status: o.payment_status,
    status: o.status, subtotal: o.subtotal, delivery_charge: o.delivery_charge, discount: o.discount, coupon_code: o.coupon_code, total: o.total,
    courier: o.courier, tracking_code: o.tracking_code, created_at: o.created_at,
    items: itemsBy.get(o.id) || [],
    history: historyBy.get(o.id) || [],
  }));
}

// Track an order (needs order number + phone)
GET('/api/orders/track', async (c) => {
  const code = str(c.query.code, 20).toUpperCase();
  const phone = normPhone(c.query.phone);
  const o = phone && await c.db.get('SELECT * FROM orders WHERE code = ? AND phone = ?', code.startsWith('ORD-') ? code : 'ORD-' + code, phone);
  if (!o) throw new HttpError(404, 'Order not found. Check the order number and phone number.');
  return (await publicOrders(c.db, [o]))[0];
});

// =====================================================================
// CUSTOMER ACCOUNTS (register / login with phone + password)
// =====================================================================
const customerById = (db, id) => db.get('SELECT id, name, phone, email, address, area, created_at FROM customers WHERE id = ?', id);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

GET('/api/account/me', async (c) => ({ customer: await currentCustomer(c) }));

POST('/api/account/register', async (c) => {
  const b = c.body;
  const name = str(b.name, 100);
  const phone = normPhone(b.phone);
  const email = str(b.email, 120);
  const password = String(b.password || '');
  if (!name) throw bad('Please enter your name');
  if (!phone) throw bad('Please enter a valid mobile number (01XXXXXXXXX)');
  if (email && !EMAIL.test(email)) throw bad('Please enter a valid email or leave it empty');
  if (password.length < 6) throw bad('Password must be at least 6 characters');
  if (await c.db.get('SELECT 1 FROM customers WHERE phone = ?', phone)) throw bad('An account with this phone number already exists. Please log in.');
  const { lastInsertRowid: id } = await c.db.run('INSERT INTO customers (name, phone, email, password_hash) VALUES (?, ?, ?, ?)', name, phone, email, await hashPassword(password));
  await startCustomerSession(c, id);
  c.status = 201;
  return { customer: await customerById(c.db, id) };
});

POST('/api/account/login', async (c) => {
  const key = 'c:' + c.ip;
  await checkLock(c, key);
  const phone = normPhone(c.body.phone);
  const password = String(c.body.password || '');
  const cust = phone && await c.db.get('SELECT * FROM customers WHERE phone = ?', phone);
  const v = cust ? await verifyPassword(password, cust.password_hash) : { ok: false };
  if (!v.ok) {
    await loginFailed(c, key);
    throw new HttpError(401, 'Wrong phone number or password');
  }
  if (v.upgrade) await c.db.run('UPDATE customers SET password_hash = ? WHERE id = ?', await hashPassword(password), cust.id);
  await loginOk(c, key);
  await startCustomerSession(c, cust.id);
  return { customer: await customerById(c.db, cust.id) };
});

POST('/api/account/logout', async (c) => {
  const t = getCookie(c.req, 'cid');
  if (t) await c.db.run('DELETE FROM customer_sessions WHERE token = ?', await sha(t));
  c.cookies.push(sessionCookie(c.secure, 'cid', '', 0));
  return { ok: true };
});

PUT('/api/account/profile', async (c) => {
  const me = await requireCustomer(c);
  const b = c.body;
  const name = str(b.name, 100) || me.name;
  const email = str(b.email, 120);
  if (email && !EMAIL.test(email)) throw bad('Please enter a valid email or leave it empty');
  await c.db.run('UPDATE customers SET name = ?, email = ?, address = ?, area = ? WHERE id = ?',
    name, email, str(b.address, 500), b.area === 'outside' ? 'outside' : 'inside', me.id);
  return { customer: await customerById(c.db, me.id) };
});

POST('/api/account/password', async (c) => {
  const me = await requireCustomer(c);
  const row = await c.db.get('SELECT password_hash FROM customers WHERE id = ?', me.id);
  if (!(await verifyPassword(String(c.body.current || ''), row.password_hash)).ok) throw bad('Current password is wrong');
  const pw = String(c.body.password || '');
  if (pw.length < 6) throw bad('New password must be at least 6 characters');
  await c.db.run('UPDATE customers SET password_hash = ? WHERE id = ?', await hashPassword(pw), me.id);
  return { ok: true };
});

// Orders the logged-in customer placed while logged in.
// (Guest orders are not matched by phone: there is no SMS check, so someone could register with another person's number.)
GET('/api/account/orders', async (c) => {
  const me = await requireCustomer(c);
  return publicOrders(c.db, await c.db.all('SELECT * FROM orders WHERE customer_id = ? ORDER BY id DESC LIMIT 90', me.id));
});

// =====================================================================
// ADMIN: login / first-time setup
// =====================================================================
GET('/api/admin/setup-needed', async (c) => ({ needed: (await c.db.one('SELECT COUNT(*) FROM admins')) === 0, local: false }));

// On the internet anyone could claim the first admin account, so it is made from the owner's computer instead.
POST('/api/admin/setup', async () => {
  throw new HttpError(403, 'Create the first admin account from your computer:  npm run create-admin -- <username>');
});

POST('/api/admin/login', async (c) => {
  const key = 'a:' + c.ip;
  await checkLock(c, key);
  const password = String(c.body.password || '');
  const admin = await c.db.get('SELECT * FROM admins WHERE username = ?', str(c.body.username, 40));
  const v = admin ? await verifyPassword(password, admin.password_hash) : { ok: false };
  if (!v.ok) {
    await loginFailed(c, key);
    throw new HttpError(401, 'Wrong username or password');
  }
  if (v.upgrade) await c.db.run('UPDATE admins SET password_hash = ? WHERE id = ?', await hashPassword(password), admin.id);
  await loginOk(c, key);
  await startAdminSession(c, admin.id);
  return { username: admin.username };
});

POST('/api/admin/logout', async (c) => {
  const t = getCookie(c.req, 'sid');
  if (t) await c.db.run('DELETE FROM sessions WHERE token = ?', await sha(t));
  c.cookies.push(sessionCookie(c.secure, 'sid', '', 0));
  return { ok: true };
});

GET('/api/admin/me', (c) => ({ username: c.admin.username }));

POST('/api/admin/password', async (c) => {
  const admin = await c.db.get('SELECT * FROM admins WHERE id = ?', c.admin.id);
  if (!(await verifyPassword(String(c.body.current || ''), admin.password_hash)).ok) throw bad('Current password is wrong');
  const pw = String(c.body.password || '');
  if (pw.length < 8) throw bad('New password must be at least 8 characters');
  // change it and log out other devices
  await c.db.batch([
    c.db.st('UPDATE admins SET password_hash = ? WHERE id = ?', await hashPassword(pw), admin.id),
    c.db.st('DELETE FROM sessions WHERE admin_id = ? AND token != ?', admin.id, await sha(getCookie(c.req, 'sid') || '')),
  ]);
  return { ok: true };
});

// ---------- dashboard ----------
GET('/api/admin/stats', async (c) => {
  const q = (sql) => c.db.one(sql);
  const [orders_today, sales_today, verify, to_process, in_transit, cod_to_collect, revenue, orders_total, pending_reviews, latest_order_id, low_stock, recent] = await Promise.all([
    q(`SELECT COUNT(*) FROM orders WHERE date(created_at) = ${TODAY}`),
    q(`SELECT COALESCE(SUM(total),0) FROM orders WHERE date(created_at) = ${TODAY} AND status NOT IN ('cancelled','returned')`),
    q("SELECT COUNT(*) FROM orders WHERE payment_method = 'bkash' AND payment_status = 'pending' AND status != 'cancelled'"),
    q("SELECT COUNT(*) FROM orders WHERE status IN ('pending','confirmed')"),
    q("SELECT COUNT(*) FROM orders WHERE status = 'shipped'"),
    q("SELECT COALESCE(SUM(total),0) FROM orders WHERE payment_method = 'cod' AND payment_status != 'paid' AND status = 'shipped'"),
    q("SELECT COALESCE(SUM(total),0) FROM orders WHERE payment_status = 'paid' AND status NOT IN ('cancelled','returned')"),
    q('SELECT COUNT(*) FROM orders'),
    q('SELECT COUNT(*) FROM reviews WHERE approved = 0'),
    q('SELECT COALESCE(MAX(id),0) FROM orders'),
    c.db.all('SELECT id, name_en, stock FROM products WHERE active = 1 AND stock <= 3 ORDER BY stock, id LIMIT 10'),
    c.db.all('SELECT id, code, customer_name, total, status, payment_method, payment_status, created_at FROM orders ORDER BY id DESC LIMIT 8'),
  ]);
  return { orders_today, sales_today, verify, to_process, in_transit, cod_to_collect, revenue, orders_total, pending_reviews, latest_order_id, low_stock, recent };
});

// ---------- reports ----------
GET('/api/admin/reports', async (c) => {
  const days = [7, 30, 90, 365].includes(Number(c.query.days)) ? Number(c.query.days) : 30;
  const since = `date('now','+6 hours','-${days - 1} days')`;
  const valid = "status NOT IN ('cancelled','returned')";
  const [rows, tot, statuses, methods, areas, top_products, coupons] = await Promise.all([
    c.db.all(`SELECT date(created_at) AS d, COUNT(*) AS orders, COALESCE(SUM(CASE WHEN ${valid} THEN total END),0) AS sales
      FROM orders WHERE date(created_at) >= ${since} GROUP BY d`),
    c.db.get(`SELECT COUNT(*) AS orders, COALESCE(SUM(CASE WHEN ${valid} THEN total END),0) AS sales,
        COALESCE(SUM(CASE WHEN ${valid} THEN discount END),0) AS discounts,
        SUM(status = 'delivered') AS delivered, SUM(status = 'returned') AS returned, SUM(status = 'cancelled') AS cancelled,
        SUM(${valid}) AS valid_orders
      FROM orders WHERE date(created_at) >= ${since}`),
    c.db.all(`SELECT status, COUNT(*) AS n FROM orders WHERE date(created_at) >= ${since} GROUP BY status ORDER BY n DESC`),
    c.db.all(`SELECT payment_method AS method, COUNT(*) AS n, COALESCE(SUM(total),0) AS sales FROM orders WHERE date(created_at) >= ${since} AND ${valid} GROUP BY payment_method`),
    c.db.all(`SELECT area, COUNT(*) AS n FROM orders WHERE date(created_at) >= ${since} AND ${valid} GROUP BY area`),
    c.db.all(`SELECT i.name_en AS name, SUM(i.qty) AS qty, SUM(i.qty * i.price) AS revenue
      FROM order_items i JOIN orders o ON o.id = i.order_id WHERE date(o.created_at) >= ${since} AND o.${valid}
      GROUP BY COALESCE(i.product_id, i.name_en) ORDER BY qty DESC, revenue DESC LIMIT 10`),
    c.db.all(`SELECT coupon_code AS code, COUNT(*) AS n, SUM(discount) AS discount FROM orders
      WHERE coupon_code != '' AND date(created_at) >= ${since} AND ${valid} GROUP BY coupon_code ORDER BY n DESC LIMIT 10`),
  ]);
  const byDay = new Map(rows.map((r) => [r.d, r]));
  const daily = [];
  for (let i = days - 1; i >= 0; i--) {
    const k = localDate(new Date(Date.now() - i * 864e5));
    daily.push({ date: k, orders: byDay.get(k)?.orders || 0, sales: byDay.get(k)?.sales || 0 });
  }
  const delivered = tot.delivered || 0, returned = tot.returned || 0;
  return {
    days, daily,
    totals: {
      orders: tot.orders, sales: tot.sales, discounts: tot.discounts,
      avg_order: tot.valid_orders ? Math.round(tot.sales / tot.valid_orders) : 0,
      delivered, returned, cancelled: tot.cancelled || 0,
      // of the orders that finished (delivered or returned), how many were delivered
      success_rate: delivered + returned ? Math.round((100 * delivered) / (delivered + returned)) : null,
    },
    statuses, methods, areas, top_products, coupons,
  };
});

// ---------- orders ----------
async function phoneRisk(db, o) {
  const [r, blocked, duplicates] = await Promise.all([
    db.get(`SELECT COUNT(*) AS total, COALESCE(SUM(status = 'delivered'),0) AS delivered,
        COALESCE(SUM(status = 'cancelled'),0) AS cancelled, COALESCE(SUM(status = 'returned'),0) AS returned
      FROM orders WHERE phone = ? AND id != ?`, o.phone, o.id),
    db.get('SELECT reason, created_at FROM blocked_phones WHERE phone = ?', o.phone),
    // another open order from the same phone within a day: often a double-click or a duplicate
    db.all(`SELECT id, code, total, status FROM orders WHERE phone = ? AND id != ? AND status NOT IN ('cancelled','returned')
      AND ABS(julianday(created_at) - julianday(?)) <= 1 ORDER BY id DESC LIMIT 5`, o.phone, o.id, o.created_at),
  ]);
  const finished = r.delivered + r.returned;
  return { ...r, success_rate: finished ? Math.round((100 * r.delivered) / finished) : null, blocked, duplicates };
}
async function adminOrder(db, id) {
  const o = await db.get('SELECT * FROM orders WHERE id = ?', toInt(id, 1));
  if (!o) throw new HttpError(404, 'Order not found');
  o.items = await db.all('SELECT * FROM order_items WHERE order_id = ?', o.id);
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

GET('/api/admin/orders', (c) => {
  const w = orderWhere(c.query);
  return c.db.all(`SELECT o.*, (SELECT SUM(qty) FROM order_items WHERE order_id = o.id) AS item_count,
      (SELECT COUNT(*) FROM orders x WHERE x.phone = o.phone AND x.status = 'returned') AS phone_returns,
      (SELECT 1 FROM blocked_phones b WHERE b.phone = o.phone) AS phone_blocked
    FROM orders o${w.sql} ORDER BY o.id DESC LIMIT 500`, ...w.args);
});

// CSV export: ?format=courier gives Invoice, Name, Address, Phone, Amount, Note (amount = cash to collect)
const csvCell = (v) => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // stop spreadsheet formulas
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};
GET('/api/admin/orders.csv', async (c) => {
  const w = orderWhere(c.query);
  const list = await c.db.all(`SELECT *, (SELECT GROUP_CONCAT(name_en || CASE WHEN option != '' THEN ' (' || option || ')' ELSE '' END || ' x' || qty, '; ')
      FROM order_items WHERE order_id = orders.id) AS items_text FROM orders${w.sql} ORDER BY id DESC LIMIT 5000`, ...w.args);
  const courier = c.query.format === 'courier';
  let head, rows;
  if (courier) {
    head = ['Invoice', 'Name', 'Address', 'Phone', 'Amount', 'Note'];
    rows = list.map((o) => [o.code, o.customer_name, o.address, o.phone, o.payment_status === 'paid' ? 0 : o.total, [o.items_text, o.note].filter(Boolean).join(' | ')]);
  } else {
    head = ['Order', 'Date', 'Customer', 'Phone', 'Address', 'Area', 'Items', 'Subtotal', 'Discount', 'Coupon', 'Delivery', 'Total', 'Payment method', 'Payment', 'bKash TrxID', 'Status', 'Courier', 'Tracking', 'Customer note', 'Admin note'];
    rows = list.map((o) => [o.code, o.created_at, o.customer_name, o.phone, o.address, o.area, o.items_text || '', o.subtotal, o.discount, o.coupon_code, o.delivery_charge, o.total,
      o.payment_method, PAY_LABEL[o.payment_status] || o.payment_status, o.bkash_trx || '', STATUS_LABEL[o.status] || o.status, o.courier, o.tracking_code, o.note, o.admin_note]);
  }
  const csv = '\ufeff' + [head, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');
  return new Response(csv, {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Disposition': `attachment; filename="orders-${courier ? 'courier-' : ''}${localDate()}.csv"` },
  });
});

GET('/api/admin/orders/:id', async (c) => {
  const o = await adminOrder(c.db, c.params.id);
  const [events, risk] = await Promise.all([
    c.db.all('SELECT kind, value, message, by_admin, created_at FROM order_events WHERE order_id = ? ORDER BY id', o.id),
    phoneRisk(c.db, o),
  ]);
  return { ...o, events, risk };
});

// One place that changes an order, so stock and history always stay correct.
// Returns the statements to run (in one batch); throws a friendly error if the change is not allowed.
function orderChange(db, o, b, by) {
  let status = o.status, pay = o.payment_status, note = o.admin_note, courier = o.courier, tracking = o.tracking_code;
  if (b.status !== undefined) { if (!STATUSES.includes(b.status)) throw bad('Invalid status'); status = b.status; }
  if (b.payment_status !== undefined) { if (!PAY_STATUSES.includes(b.payment_status)) throw bad('Invalid payment status'); pay = b.payment_status; }
  if (b.admin_note !== undefined) note = str(b.admin_note, 1000);
  if (b.courier !== undefined) courier = str(b.courier, 40);
  if (b.tracking_code !== undefined) tracking = str(b.tracking_code, 60);
  if (CLOSED.includes(o.status) && status !== o.status) throw bad(`Order ${o.code} is ${o.status} and cannot be reopened. Ask the customer to order again.`);
  if (status === 'returned' && !['shipped', 'delivered'].includes(o.status) && o.status !== 'returned') throw bad(`Order ${o.code}: only shipped or delivered orders can be marked as returned`);
  const st = [];
  if (CLOSED.includes(status) && !CLOSED.includes(o.status)) {
    for (const it of o.items) if (it.product_id) st.push(db.st('UPDATE products SET stock = stock + ? WHERE id = ?', it.qty, it.product_id));
  }
  st.push(db.st(`UPDATE orders SET status = ?, payment_status = ?, admin_note = ?, courier = ?, tracking_code = ?, updated_at = ${NOW} WHERE id = ?`,
    status, pay, note, courier, tracking, o.id));
  const ev = (kind, value, message) => st.push(logEventSt(db, '?', o.id, kind, value, message, by));
  if (status !== o.status) ev('status', status, 'Status: ' + STATUS_LABEL[status] + (CLOSED.includes(status) ? ' (items back in stock)' : ''));
  if (pay !== o.payment_status) ev('payment', pay, 'Payment: ' + PAY_LABEL[pay]);
  if (courier !== o.courier || tracking !== o.tracking_code) ev('courier', tracking, `Courier: ${courier || '—'}${tracking ? ' · ' + tracking : ''}`);
  if (note !== o.admin_note) ev('note', '', 'Private note updated');
  return st;
}

PATCH('/api/admin/orders/:id', async (c) => {
  const o = await adminOrder(c.db, c.params.id);
  await c.db.batch(orderChange(c.db, o, c.body, c.admin.username));
  return { ok: true };
});

// Change many orders at once (e.g. mark today's parcels as shipped)
POST('/api/admin/orders/bulk', async (c) => {
  const ids = [...new Set((Array.isArray(c.body.ids) ? c.body.ids : []).map((x) => toInt(x, 1)).filter(Boolean))].slice(0, 90);
  const status = c.body.status;
  if (!ids.length) throw bad('Select at least one order');
  if (!['confirmed', 'shipped', 'delivered'].includes(status)) throw bad('Invalid status');
  const [orders, items] = await Promise.all([
    c.db.all(`SELECT * FROM orders WHERE id IN (${marks(ids.length)})`, ...ids),
    c.db.all(`SELECT * FROM order_items WHERE order_id IN (${marks(ids.length)})`, ...ids),
  ]);
  let done = 0;
  const errors = [], stmts = [];
  for (const o of orders) {
    try {
      if (o.status === status) continue;
      o.items = items.filter((i) => i.order_id === o.id);
      const body = { status };
      if (status === 'delivered' && o.payment_method === 'cod' && c.body.mark_cod_paid) body.payment_status = 'paid';
      stmts.push(...orderChange(c.db, o, body, c.admin.username));
      done++;
    } catch (e) { errors.push(e.message); }
  }
  if (stmts.length) await c.db.batch(stmts);
  return { done, errors };
});

// ---------- blocked phones (fake orders) ----------
GET('/api/admin/blocked', (c) => c.db.all('SELECT * FROM blocked_phones ORDER BY created_at DESC'));
POST('/api/admin/blocked', async (c) => {
  const phone = normPhone(c.body.phone);
  if (!phone) throw bad('Phone must look like 01XXXXXXXXX');
  await c.db.run('INSERT INTO blocked_phones (phone, reason) VALUES (?, ?) ON CONFLICT(phone) DO UPDATE SET reason = excluded.reason', phone, str(c.body.reason, 200));
  return { ok: true };
});
DELETE('/api/admin/blocked/:phone', async (c) => {
  await c.db.run('DELETE FROM blocked_phones WHERE phone = ?', normPhone(decodeURIComponent(c.params.phone)) || '');
  return { ok: true };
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
const formFile = (c, name) => (c.form && isFile(c.form.get(name)) ? c.form.get(name) : null);

GET('/api/admin/products', (c) => c.db.all(`SELECT p.*, c.name_en AS category_name,
    (SELECT COUNT(*) FROM product_images i WHERE i.product_id = p.id) AS image_count,
    (SELECT COALESCE(SUM(qty),0) FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE oi.product_id = p.id AND o.status NOT IN ('cancelled','returned')) AS sold
  FROM products p LEFT JOIN categories c ON c.id = p.category_id ORDER BY p.id DESC`));

POST('/api/admin/products', async (c) => {
  const f = productFields(c.body);
  const file = formFile(c, 'image');
  if (file) checkFile(file, 'image');
  const image = file ? await saveUpload(c.env, file) : null;
  try {
    const { lastInsertRowid: id } = await c.db.run('INSERT INTO products (category_id, name_en, name_bn, desc_en, desc_bn, price, old_price, stock, image, active, featured, options, sku) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      f.category_id, f.name_en, f.name_bn, f.desc_en, f.desc_bn, f.price, f.old_price, f.stock, image, f.active, f.featured, f.options, f.sku);
    c.status = 201;
    return { id };
  } catch (e) { await removeUpload(c.env, image); throw e; }
});

PUT('/api/admin/products/:id', async (c) => {
  const p = await c.db.get('SELECT * FROM products WHERE id = ?', toInt(c.params.id, 1));
  if (!p) throw new HttpError(404, 'Product not found');
  const f = productFields(c.body);
  const file = formFile(c, 'image');
  if (file) checkFile(file, 'image');
  let image = p.image;
  if (file || c.body.remove_image === '1') image = file ? await saveUpload(c.env, file) : null;
  await c.db.run('UPDATE products SET category_id = ?, name_en = ?, name_bn = ?, desc_en = ?, desc_bn = ?, price = ?, old_price = ?, stock = ?, image = ?, active = ?, featured = ?, options = ?, sku = ? WHERE id = ?',
    f.category_id, f.name_en, f.name_bn, f.desc_en, f.desc_bn, f.price, f.old_price, f.stock, image, f.active, f.featured, f.options, f.sku, p.id);
  if (image !== p.image) await removeUpload(c.env, p.image);
  return { id: p.id };
});

// quick stock change from the product list
PATCH('/api/admin/products/:id/stock', async (c) => {
  const stock = toInt(c.body.stock, 0, 1e6);
  if (stock === null) throw bad('Stock must be a whole number');
  const r = await c.db.run('UPDATE products SET stock = ? WHERE id = ?', stock, toInt(c.params.id, 1));
  if (!r.changes) throw new HttpError(404, 'Product not found');
  return { ok: true };
});

DELETE('/api/admin/products/:id', async (c) => {
  const p = await c.db.get('SELECT * FROM products WHERE id = ?', toInt(c.params.id, 1));
  if (!p) throw new HttpError(404, 'Product not found');
  const extra = await c.db.all('SELECT file FROM product_images WHERE product_id = ?', p.id);
  await c.db.run('DELETE FROM products WHERE id = ?', p.id);
  await Promise.all([p.image, ...extra.map((r) => r.file)].map((f) => removeUpload(c.env, f)));
  return { ok: true };
});

// extra product photos (gallery)
GET('/api/admin/products/:id/images', (c) => c.db.all('SELECT id, file FROM product_images WHERE product_id = ? ORDER BY sort, id', toInt(c.params.id, 1)));
POST('/api/admin/products/:id/images', async (c) => {
  const pid = toInt(c.params.id, 1);
  const files = (c.form ? c.form.getAll('images') : []).filter(isFile);
  if (!pid || !await c.db.get('SELECT 1 FROM products WHERE id = ?', pid)) throw new HttpError(404, 'Product not found');
  if (!files.length) throw bad('Please choose at least one photo');
  if (files.length > 8) throw bad('Too many photos at once (max 8)');
  if ((await c.db.one('SELECT COUNT(*) FROM product_images WHERE product_id = ?', pid)) + files.length > 8) throw bad('A product can have at most 8 extra photos');
  for (const f of files) checkFile(f, 'image');
  let sort = await c.db.one('SELECT COALESCE(MAX(sort),0) FROM product_images WHERE product_id = ?', pid);
  const names = await Promise.all(files.map((f) => saveUpload(c.env, f)));
  await c.db.batch(names.map((n) => c.db.st('INSERT INTO product_images (product_id, file, sort) VALUES (?, ?, ?)', pid, n, ++sort)));
  c.status = 201;
  return { ok: true };
});
DELETE('/api/admin/products/:id/images/:imageId', async (c) => {
  const r = await c.db.get('SELECT * FROM product_images WHERE id = ? AND product_id = ?', toInt(c.params.imageId, 1), toInt(c.params.id, 1));
  if (!r) throw new HttpError(404, 'Photo not found');
  await c.db.run('DELETE FROM product_images WHERE id = ?', r.id);
  await removeUpload(c.env, r.file);
  return { ok: true };
});

// ---------- categories ----------
function categoryFields(b) {
  const f = { name_en: str(b.name_en, 60), name_bn: str(b.name_bn, 60), icon: str(b.icon, 8) || '🛍️', sort: toInt(b.sort, 0, 9999) ?? 0 };
  if (!f.name_en) throw bad('English name is required');
  f.slug = slugify(b.slug || f.name_en);
  if (!f.slug) throw bad('Please give the category an English name');
  return f;
}
async function friendlyUnique(promise, msg) {
  try { return await promise; } catch (e) { if (isUnique(e)) throw bad(msg); throw e; }
}
GET('/api/admin/categories', (c) => c.db.all('SELECT c.*, (SELECT COUNT(*) FROM products WHERE category_id = c.id) AS product_count FROM categories c ORDER BY sort, id'));
POST('/api/admin/categories', async (c) => {
  const f = categoryFields(c.body);
  const r = await friendlyUnique(c.db.run('INSERT INTO categories (slug, name_en, name_bn, icon, sort) VALUES (?, ?, ?, ?, ?)', f.slug, f.name_en, f.name_bn, f.icon, f.sort),
    'Another category already uses this web name (slug)');
  c.status = 201;
  return { id: r.lastInsertRowid };
});
PUT('/api/admin/categories/:id', async (c) => {
  const f = categoryFields(c.body);
  const r = await friendlyUnique(c.db.run('UPDATE categories SET slug = ?, name_en = ?, name_bn = ?, icon = ?, sort = ? WHERE id = ?', f.slug, f.name_en, f.name_bn, f.icon, f.sort, toInt(c.params.id, 1)),
    'Another category already uses this web name (slug)');
  if (!r.changes) throw new HttpError(404, 'Category not found');
  return { ok: true };
});
DELETE('/api/admin/categories/:id', async (c) => {
  await c.db.run('DELETE FROM categories WHERE id = ?', toInt(c.params.id, 1));
  return { ok: true };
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
GET('/api/admin/coupons', (c) => c.db.all(`SELECT c.*, (SELECT COALESCE(SUM(discount),0) FROM orders o WHERE o.coupon_code = c.code AND o.status NOT IN ('cancelled','returned')) AS total_discount
  FROM coupons c ORDER BY c.id DESC`));
POST('/api/admin/coupons', async (c) => {
  const f = couponFields(c.body);
  const r = await friendlyUnique(c.db.run('INSERT INTO coupons (code, type, value, min_order, max_uses, expires_on, active) VALUES (?, ?, ?, ?, ?, ?, ?)',
    f.code, f.type, f.value, f.min_order, f.max_uses, f.expires_on, f.active), 'Another coupon already uses this code');
  c.status = 201;
  return { id: r.lastInsertRowid };
});
PUT('/api/admin/coupons/:id', async (c) => {
  const f = couponFields(c.body);
  const id = toInt(c.params.id, 1);
  const used = await c.db.one('SELECT used FROM coupons WHERE id = ?', id);
  if (f.max_uses !== null && used > f.max_uses) throw bad(`This coupon was already used ${used} times; the limit can't be lower than that`);
  const r = await friendlyUnique(c.db.run('UPDATE coupons SET code = ?, type = ?, value = ?, min_order = ?, max_uses = ?, expires_on = ?, active = ? WHERE id = ?',
    f.code, f.type, f.value, f.min_order, f.max_uses, f.expires_on, f.active, id), 'Another coupon already uses this code');
  if (!r.changes) throw new HttpError(404, 'Coupon not found');
  return { ok: true };
});
DELETE('/api/admin/coupons/:id', async (c) => {
  await c.db.run('DELETE FROM coupons WHERE id = ?', toInt(c.params.id, 1));
  return { ok: true };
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
GET('/api/admin/ads', (c) => c.db.all(`SELECT *, (${LIVE_AD}) AS live FROM ads ORDER BY placement, sort, id DESC`));
POST('/api/admin/ads', async (c) => {
  const f = adFields(c.body);
  const file = formFile(c, 'image');
  if (!file && !f.title_en && !f.title_bn) throw bad('Add a picture or a title');
  if (file) checkFile(file, 'image');
  const image = file ? await saveUpload(c.env, file) : null;
  const { lastInsertRowid: id } = await c.db.run(`INSERT INTO ads (${AD_COLS.join(', ')}, image) VALUES (${marks(AD_COLS.length)}, ?)`, ...AD_COLS.map((k) => f[k]), image);
  c.status = 201;
  return { id };
});
PUT('/api/admin/ads/:id', async (c) => {
  const ad = await c.db.get('SELECT * FROM ads WHERE id = ?', toInt(c.params.id, 1));
  if (!ad) throw new HttpError(404, 'Ad not found');
  const f = adFields(c.body);
  const file = formFile(c, 'image');
  if (file) checkFile(file, 'image');
  const removing = file || c.body.remove_image === '1';
  if (!(removing ? file : ad.image) && !f.title_en && !f.title_bn) throw bad('Add a picture or a title');
  const image = removing ? (file ? await saveUpload(c.env, file) : null) : ad.image;
  await c.db.run(`UPDATE ads SET ${AD_COLS.map((k) => k + ' = ?').join(', ')}, image = ? WHERE id = ?`, ...AD_COLS.map((k) => f[k]), image, ad.id);
  if (image !== ad.image) await removeUpload(c.env, ad.image);
  return { ok: true };
});
POST('/api/admin/ads/:id/reset-stats', async (c) => {
  await c.db.run('UPDATE ads SET views = 0, clicks = 0 WHERE id = ?', toInt(c.params.id, 1));
  return { ok: true };
});
DELETE('/api/admin/ads/:id', async (c) => {
  const ad = await c.db.get('SELECT * FROM ads WHERE id = ?', toInt(c.params.id, 1));
  if (!ad) throw new HttpError(404, 'Ad not found');
  await c.db.run('DELETE FROM ads WHERE id = ?', ad.id);
  await removeUpload(c.env, ad.image);
  return { ok: true };
});

// ---------- reviews ----------
GET('/api/admin/reviews', (c) => {
  const f = c.query.filter === 'all' ? '' : c.query.filter === 'approved' ? 'WHERE r.approved = 1' : 'WHERE r.approved = 0';
  return c.db.all(`SELECT r.*, p.name_en AS product_name, p.image AS product_image, c.phone
    FROM reviews r JOIN products p ON p.id = r.product_id JOIN customers c ON c.id = r.customer_id ${f} ORDER BY r.id DESC LIMIT 300`);
});
PATCH('/api/admin/reviews/:id', async (c) => {
  const r = await c.db.run('UPDATE reviews SET approved = ? WHERE id = ?', c.body.approved ? 1 : 0, toInt(c.params.id, 1));
  if (!r.changes) throw new HttpError(404, 'Review not found');
  return { ok: true };
});
DELETE('/api/admin/reviews/:id', async (c) => {
  await c.db.run('DELETE FROM reviews WHERE id = ?', toInt(c.params.id, 1));
  return { ok: true };
});

// ---------- settings ----------
GET('/api/admin/settings', (c) => getSettings(c.db));

PUT('/api/admin/settings', async (c) => {
  const b = c.body;
  const clean = {};
  for (const k of SETTING_KEYS) if (b[k] !== undefined && !['logo', 'hero_image', 'hero_video'].includes(k)) clean[k] = str(b[k], 500);
  if (clean.brand_color !== undefined && !/^#[0-9a-fA-F]{6}$/.test(clean.brand_color)) throw bad('Brand colour must look like #a3214f');
  if (clean.hero_youtube !== undefined) {
    const id = youtubeId(clean.hero_youtube);
    if (id === null) throw bad('That does not look like a YouTube video link (e.g. https://www.youtube.com/watch?v=…)');
    clean.hero_youtube = id;
  }
  for (const [k, site] of Object.entries(SOCIAL_SITES)) {
    if (clean[k] === undefined) continue;
    const link = socialUrl(k, clean[k]);
    if (link === null) throw bad(`${site.name}: please paste the link of your ${site.name} page (e.g. ${k === 'x_url' ? 'x.com' : site.name.toLowerCase() + '.com'}/yourname)`);
    clean[k] = link;
  }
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
  const entries = Object.entries(clean);
  if (entries.length) await c.db.batch(entries.map(([k, v]) => setSettingSt(c.db, k, v)));
  return { ok: true };
});

// ---------- branding images (logo, hero banner, background video) ----------
const BRAND_KEYS = { logo: 'logo', hero: 'hero_image', video: 'hero_video' };
async function replaceBrandFile(c, key, file, kind) {
  checkFile(file, kind);
  const old = (await getSettings(c.db))[key];
  const name = await saveUpload(c.env, file, kind);
  await c.db.batch([setSettingSt(c.db, key, name)]);
  await removeUpload(c.env, old);
  return { [key]: name };
}
POST('/api/admin/branding/video', async (c) => {
  const file = formFile(c, 'video');
  if (!file) throw bad('Please choose a video');
  return replaceBrandFile(c, 'hero_video', file, 'video');
});
POST('/api/admin/branding/:kind', async (c) => {
  const key = BRAND_KEYS[c.params.kind];
  if (!key || key === 'hero_video') throw new HttpError(404, 'Not found');
  const file = formFile(c, 'image');
  if (!file) throw bad('Please choose an image');
  return replaceBrandFile(c, key, file, 'image');
});
DELETE('/api/admin/branding/:kind', async (c) => {
  const key = BRAND_KEYS[c.params.kind];
  if (!key) throw new HttpError(404, 'Not found');
  const old = (await getSettings(c.db))[key];
  await c.db.batch([setSettingSt(c.db, key, '')]);
  await removeUpload(c.env, old);
  return { ok: true };
});

// ---------- customers ----------
GET('/api/admin/customers', (c) => {
  const q = str(c.query.q, 100);
  const l = '%' + q + '%';
  return c.db.all(`SELECT c.id, c.name, c.phone, c.email, c.address, c.created_at,
      (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id) AS order_count,
      (SELECT COALESCE(SUM(total),0) FROM orders o WHERE o.customer_id = c.id AND o.status NOT IN ('cancelled','returned')) AS total_spent,
      (SELECT MAX(created_at) FROM orders o WHERE o.customer_id = c.id) AS last_order,
      (SELECT 1 FROM blocked_phones b WHERE b.phone = c.phone) AS blocked
    FROM customers c ${q ? 'WHERE c.name LIKE ? OR c.phone LIKE ? OR c.email LIKE ?' : ''} ORDER BY c.id DESC LIMIT 500`, ...(q ? [l, l, l] : []));
});
POST('/api/admin/customers/:id/password', async (c) => {
  const pw = String(c.body.password || '');
  if (pw.length < 6) throw bad('Password must be at least 6 characters');
  const id = toInt(c.params.id, 1);
  if (!await c.db.get('SELECT 1 FROM customers WHERE id = ?', id)) throw new HttpError(404, 'Customer not found');
  await c.db.batch([
    c.db.st('UPDATE customers SET password_hash = ? WHERE id = ?', await hashPassword(pw), id),
    c.db.st('DELETE FROM customer_sessions WHERE customer_id = ?', id),
  ]);
  return { ok: true };
});

// ---------- backups ----------
// Everything except login sessions, as one JSON file. Restore help: README "Data and backups".
const BACKUP_TABLES = ['settings', 'admins', 'categories', 'products', 'product_images', 'customers', 'coupons', 'orders', 'order_items', 'order_events', 'reviews', 'blocked_phones', 'ads'];
async function dumpAll(db) {
  const rows = await Promise.all(BACKUP_TABLES.map((t) => db.all(`SELECT * FROM ${t}`)));
  return { app: 'jaismins-boutique', made_at: new Date().toISOString(), tables: Object.fromEntries(BACKUP_TABLES.map((t, i) => [t, rows[i]])) };
}
GET('/api/admin/backup', async (c) => new Response(JSON.stringify(await dumpAll(c.db)), {
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Disposition': `attachment; filename="shop-backup-${localDate()}.json"` },
}));

// Runs once a day (Cron Trigger): keeps the newest 7 daily copies in KV.
async function dailyBackup(env) {
  const data = JSON.stringify(await dumpAll(makeDb(env.DB)));
  if (data.length > 24 * 1024 * 1024) { console.error('Backup too large for KV; use: npm run backup'); return; }
  await env.SHOP.put('backup:' + localDate(), data);
  const { keys } = await env.SHOP.list({ prefix: 'backup:' });
  const old = keys.map((k) => k.name).sort().reverse().slice(7);
  await Promise.all(old.map((k) => env.SHOP.delete(k)));
}

// =====================================================================
// request handling
// =====================================================================
async function readBody(req) {
  if (req.method === 'GET' || req.method === 'HEAD') return { body: {}, form: null };
  const type = req.headers.get('Content-Type') || '';
  if (type.includes('multipart/form-data')) {
    const form = await req.formData();
    const body = {};
    for (const [k, v] of form) if (typeof v === 'string') body[k] = v;
    return { body, form };
  }
  if (Number(req.headers.get('Content-Length') || 0) > 100 * 1024) throw new HttpError(413, 'Request is too large');
  const text = await req.text();
  if (text.length > 100 * 1024) throw new HttpError(413, 'Request is too large');
  if (!text) return { body: {}, form: null };
  try {
    const parsed = JSON.parse(text);
    return { body: parsed && typeof parsed === 'object' ? parsed : {}, form: null };
  } catch { throw bad('Invalid request'); }
}

async function handleApi(req, env, url) {
  const c = {
    req, env, url, db: makeDb(env.DB), cookies: [], status: 200,
    query: Object.fromEntries(url.searchParams),
    ip: (req.headers.get('CF-Connecting-IP') || 'local').slice(0, 64),
    secure: url.protocol === 'https:',
  };
  try {
    let match = null, allowed = false;
    for (const r of routes) {
      const m = url.pathname.match(r.re);
      if (!m) continue;
      allowed = true;
      if (r.method === req.method || (req.method === 'HEAD' && r.method === 'GET')) { match = { r, m }; break; }
    }
    if (!match) return json({ error: allowed ? 'Method not allowed' : 'Not found' }, allowed ? 405 : 404);
    c.params = Object.fromEntries(match.r.keys.map((k, i) => [k, match.m[i + 1]]));
    if (url.pathname.startsWith('/api/admin/') && !OPEN_ADMIN.has(url.pathname)) {
      c.admin = await currentAdmin(c);
      if (!c.admin) return json({ error: 'Please log in' }, 401);
    }
    Object.assign(c, await readBody(req));
    const out = await match.r.handler(c);
    const res = out instanceof Response ? withSecurityHeaders(out) : json(out ?? { ok: true }, c.status);
    for (const ck of c.cookies) res.headers.append('Set-Cookie', ck);
    return res;
  } catch (e) {
    const status = e.status || 500;
    if (status >= 500) console.error(url.pathname, e?.stack || e);
    const res = json({ error: status >= 500 ? 'Something went wrong on the server' : e.message }, status);
    for (const ck of c.cookies) res.headers.append('Set-Cookie', ck);
    return res;
  }
}
const withSecurityHeaders = (res) => withSecurity(res);

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/uploads/')) return serveUpload(env, decodeURIComponent(url.pathname.slice(9)));
    if (url.pathname.startsWith('/api/')) return handleApi(req, env, url);
    return env.ASSETS.fetch(req);
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(dailyBackup(env));
  },
};
