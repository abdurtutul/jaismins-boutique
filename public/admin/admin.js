'use strict';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => '৳' + Number(n || 0).toLocaleString('en-IN');
const view = $('#view');

const STATUS = {
  pending: ['New', 'blue'], confirmed: ['Confirmed', 'violet'], shipped: ['Shipped', 'amber'],
  delivered: ['Delivered', 'green'], cancelled: ['Cancelled', 'grey'], returned: ['Returned', 'red'],
};
const PAY = {
  pending: ['Check payment', 'amber'], paid: ['Paid', 'green'], rejected: ['Rejected', 'red'], unpaid: ['Not paid yet', 'grey'],
};
const COURIERS = ['Steadfast', 'Pathao', 'RedX', 'Sundarban', 'SA Paribahan', 'eCourier', 'Paperfly', 'Own delivery', 'Other'];
const pill = (map, k) => `<span class="pill ${map[k] ? map[k][1] : ''}">${esc(map[k] ? map[k][0] : k)}</span>`;
const methodLbl = (m) => (m === 'bkash' ? '<span class="bk">bKash</span>' : 'COD');
const stars = (n) => `<span class="stars" aria-label="${n} of 5 stars">${'★'.repeat(n)}<span class="off">${'★'.repeat(5 - n)}</span></span>`;
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const waLink = (phone) => 'https://wa.me/88' + String(phone).replace(/\D/g, '').replace(/^88/, '');

async function api(url, opts = {}) {
  const isForm = opts.body instanceof FormData;
  const r = await fetch(url, {
    method: opts.method || 'GET',
    headers: opts.body && !isForm ? { 'Content-Type': 'application/json' } : {},
    body: opts.body ? (isForm ? opts.body : JSON.stringify(opts.body)) : undefined,
  });
  const data = await r.json().catch(() => ({}));
  if (r.status === 401 && !opts.quiet) { showAuth(false); throw new Error(data.error || 'Please log in'); }
  if (!r.ok) throw new Error(data.error || 'Request failed');
  return data;
}
function toast(msg, isErr) {
  const el = $('#toast');
  el.textContent = msg;
  el.className = 'show' + (isErr ? ' err-toast' : '');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => (el.className = ''), 3000);
}

// =============== Auth ===============
let setupMode = false;
function showAuth(isSetup, local = true) {
  setupMode = isSetup;
  $('#shell').hidden = true;
  $('#auth').hidden = false;
  $('#authTitle').textContent = isSetup ? 'Create your admin account' : 'Sign in';
  $('#authSub').textContent = isSetup
    ? (local ? 'First time here! Choose a username and a strong password (at least 8 characters). Write it down somewhere safe.'
             : 'Create the first admin account from your computer: run  npm run create-admin -- <username>  in the project folder.')
    : 'Enter your details to manage your shop.';
  $('#confirmWrap').hidden = !isSetup;
  $('#authBtn').textContent = isSetup ? 'Create account' : 'Sign in to your account';
  $('#authForm').password.autocomplete = isSetup ? 'new-password' : 'current-password';
  $('#authForm').username.focus();
  loadAuthInfo();
}
// Left panel: the shop's own logo and a few live numbers (public data only)
let authInfoLoaded = false;
async function loadAuthInfo() {
  if (authInfoLoaded) return;
  authInfoLoaded = true;
  try {
    const [s, cats] = await Promise.all([api('/api/settings', { quiet: true }), api('/api/categories', { quiet: true })]);
    applyBrand(s.brand_color);
    const products = (Array.isArray(cats) ? cats : []).reduce((a, c) => a + (c.product_count || 0), 0);
    const stat = (n, label) => `<div><b>${esc(n)}</b><span>${esc(label)}</span></div>`;
    $('#authStats').innerHTML = stat(products + '+', 'Products') + stat(String(cats.length || 0), 'Categories')
      + (s.bkash_enabled ? stat('COD + bKash', 'Payments') : stat('COD', 'Cash on delivery'));
  } catch { /* the page still works without the numbers */ }
}
$('#pwEye').addEventListener('click', () => {
  const input = $('#authForm').password;
  const show = input.type === 'password';
  input.type = show ? 'text' : 'password';
  $('#pwEye').setAttribute('aria-pressed', String(show));
  $('#pwEye').setAttribute('aria-label', show ? 'Hide password' : 'Show password');
});
$('#authForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target;
  $('#authErr').textContent = '';
  if (setupMode && f.password.value !== f.confirm.value) { $('#authErr').textContent = 'The two passwords do not match'; return; }
  try {
    const me = await api(setupMode ? '/api/admin/setup' : '/api/admin/login', { method: 'POST', body: { username: f.username.value, password: f.password.value }, quiet: true });
    f.reset();
    enter(me);
  } catch (ex) { $('#authErr').textContent = ex.message; }
});
$('#logoutBtn').addEventListener('click', async () => {
  await api('/api/admin/logout', { method: 'POST', quiet: true }).catch(() => {});
  showAuth(false);
});

function enter(me) {
  $('#auth').hidden = true;
  $('#shell').hidden = false;
  $('#whoami').textContent = '👤 ' + me.username;
  loadBrand(); // sidebar logo + name, even when the first page is Branding
  route();
  refreshBadge();
}
// show the shop's logo + colour in the admin panel too
let SHOP = {};
async function loadBrand() {
  try {
    const s = await api('/api/settings', { quiet: true });
    SHOP = s;
    const color = applyBrand(s.brand_color);
    const name = s.shop_name_en || 'Admin';
    setFavicon(s.logo, name.trim()[0], color);
    $('#sideBrand').innerHTML = s.logo
      ? `<img src="/uploads/${esc(s.logo)}" alt="" class="side-logo"><span class="side-name">${esc(name)}</span>`
      : `<span class="logo sm">${esc(name.trim()[0])}</span><span>${esc(name)}</span>`;
  } catch {}
}

// =============== Router ===============
const PAGES = {
  dashboard: ['Dashboard', dashboard], orders: ['Orders', orders], products: ['Products', products], categories: ['Categories', categories],
  coupons: ['Coupons', coupons], ads: ['Ads', ads], customers: ['Customers', customers], reviews: ['Reviews', reviews], reports: ['Reports', reports],
  branding: ['Branding', branding], settings: ['Settings', settings],
};
async function route() {
  if ($('#shell').hidden) return;
  const key = PAGES[location.hash.slice(1)] ? location.hash.slice(1) : 'dashboard';
  $$('[data-nav]').forEach((a) => a.classList.toggle('on', a.dataset.nav === key));
  $('#pageTitle').textContent = PAGES[key][0];
  closeDrawer();
  if (key === 'orders') clearNewOrderAlert();
  if (key !== 'branding') loadBrand(); // undo an unsaved colour preview
  try { await PAGES[key][1](); } catch (e) { view.innerHTML = `<div class="card"><p class="err">${esc(e.message)}</p></div>`; }
}
window.addEventListener('hashchange', route);

// =============== Badges + new order alert ===============
let lastSeenOrder = Number(localStorage.getItem('lastSeenOrder') || 0);
let newOrders = 0;
function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.18].forEach((t, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = i ? 1046 : 784;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.16);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.18);
    });
  } catch {}
}
function clearNewOrderAlert() {
  newOrders = 0;
  document.title = 'Admin panel';
  $('#newBadge').hidden = true;
}
async function refreshBadge() {
  if ($('#shell').hidden) return;
  try {
    const s = await api('/api/admin/stats', { quiet: true });
    const b = $('#verifyBadge');
    b.hidden = !s.verify;
    b.textContent = s.verify;
    b.title = s.verify + ' bKash payment(s) to check';
    const r = $('#reviewBadge');
    r.hidden = !s.pending_reviews;
    r.textContent = s.pending_reviews;
    if (lastSeenOrder && s.latest_order_id > lastSeenOrder) {
      newOrders += s.latest_order_id - lastSeenOrder;
      beep();
      toast(`🛎️ ${newOrders} new order${newOrders > 1 ? 's' : ''}!`);
      if (location.hash === '#orders') { loadOrders().catch(() => {}); newOrders = 0; }
      else { document.title = `(${newOrders}) New order — Admin`; $('#newBadge').hidden = false; $('#newBadge').textContent = 'new'; }
      if (location.hash === '#dashboard' || location.hash === '') dashboard().catch(() => {});
    }
    lastSeenOrder = s.latest_order_id;
    localStorage.setItem('lastSeenOrder', lastSeenOrder);
  } catch {}
}
setInterval(refreshBadge, 30000);

// =============== Bar chart (one series, brand colour, hover tooltip, table view) ===============
function barChart(el, data, { fmt = money, label = 'Sales' } = {}) {
  const W = Math.max(320, el.clientWidth || 600), H = 230;
  const pad = { l: 56, r: 8, t: 12, b: 28 };
  const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
  const max = Math.max(1, ...data.map((d) => d.value));
  // a "nice" top value for the axis
  const step = Math.pow(10, Math.floor(Math.log10(max)));
  const top = Math.ceil(max / step) * step;
  const slot = iw / data.length;
  const gap = Math.min(2 + slot * 0.25, 10);
  const bw = Math.max(2, slot - gap);
  const y = (v) => pad.t + ih - (v / top) * ih;
  const ticks = [0, top / 2, top];
  const every = Math.ceil(data.length / Math.max(2, Math.floor(iw / 70)));
  const bar = (x, yy, w, h) => {
    const r = Math.min(4, w / 2, h);
    return `M${x},${yy + h}V${yy + r}Q${x},${yy} ${x + r},${yy}H${x + w - r}Q${x + w},${yy} ${x + w},${yy + r}V${yy + h}Z`;
  };
  el.innerHTML = `<div class="chart-wrap"><svg width="${W}" height="${H}" role="img" aria-label="${esc(label)} chart">
      ${ticks.map((v) => `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(v)}" y2="${y(v)}" class="grid"/>
        <text x="${pad.l - 8}" y="${y(v) + 4}" text-anchor="end" class="axis">${esc(fmt(v))}</text>`).join('')}
      ${data.map((d, i) => {
        const x = pad.l + i * slot + gap / 2, h = (d.value / top) * ih;
        return `<g class="bar-g" data-i="${i}">
          <rect x="${pad.l + i * slot}" y="${pad.t}" width="${slot}" height="${ih}" class="hit"/>
          ${h > 0 ? `<path d="${bar(x, y(d.value), bw, h)}" class="bar"/>` : ''}
          ${i % every === 0 ? `<text x="${x + bw / 2}" y="${H - 8}" text-anchor="middle" class="axis">${esc(d.short)}</text>` : ''}
        </g>`;
      }).join('')}
    </svg><div class="tip" hidden></div></div>
    <details class="tbl-view"><summary>Show as table</summary>
      <table class="tbl"><thead><tr><th>Period</th><th>${esc(label)}</th><th>Orders</th></tr></thead>
      <tbody>${data.map((d) => `<tr><td>${esc(d.label)}</td><td>${esc(fmt(d.value))}</td><td>${d.orders ?? ''}</td></tr>`).join('')}</tbody></table></details>`;
  const tip = $('.tip', el), wrap = $('.chart-wrap', el);
  $$('.bar-g', el).forEach((g) => {
    g.addEventListener('mouseenter', () => {
      const d = data[g.dataset.i];
      g.classList.add('on');
      tip.innerHTML = `<b>${esc(d.label)}</b><div>${esc(label)}: ${esc(fmt(d.value))}</div>${d.orders !== undefined ? `<div>Orders: ${d.orders}</div>` : ''}`;
      tip.hidden = false;
      const x = pad.l + (Number(g.dataset.i) + 0.5) * slot;
      tip.style.left = Math.min(Math.max(x, 70), W - 70) + 'px';
      tip.style.top = Math.max(0, y(d.value) - 8) + 'px';
    });
    g.addEventListener('mouseleave', () => { g.classList.remove('on'); tip.hidden = true; });
  });
  wrap.addEventListener('mouseleave', () => (tip.hidden = true));
}
// group daily rows into weeks or months when the range is long
function bucket(daily, days) {
  const fmtDay = (s) => new Date(s + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  if (days <= 31) return daily.map((d) => ({ label: fmtDay(d.date), short: fmtDay(d.date), value: d.sales, orders: d.orders }));
  const out = [];
  const keyOf = days > 120 ? (d) => d.date.slice(0, 7) : (d, i) => Math.floor(i / 7);
  daily.forEach((d, i) => {
    const k = keyOf(d, i);
    let b = out[out.length - 1];
    if (!b || b.k !== k) { b = { k, from: d.date, to: d.date, value: 0, orders: 0 }; out.push(b); }
    b.to = d.date; b.value += d.sales; b.orders += d.orders;
  });
  return out.map((b) => days > 120
    ? { label: new Date(b.from + 'T00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }), short: new Date(b.from + 'T00:00').toLocaleDateString('en-GB', { month: 'short' }), value: b.value, orders: b.orders }
    : { label: `${fmtDay(b.from)} – ${fmtDay(b.to)}`, short: fmtDay(b.from), value: b.value, orders: b.orders });
}

// =============== Dashboard ===============
async function dashboard() {
  const [s, rep] = await Promise.all([api('/api/admin/stats'), api('/api/admin/reports?days=7')]);
  view.innerHTML = `
    <div class="stats">
      <a class="stat ${s.verify ? 'alert' : ''}" href="#orders" data-filter="verify"><span>bKash payments to check</span><b>${s.verify}</b></a>
      <a class="stat" href="#orders" data-filter="active"><span>Orders to process</span><b>${s.to_process}</b></a>
      <a class="stat" href="#orders" data-filter="shipped"><span>On the way (shipped)</span><b>${s.in_transit}</b><small>${money(s.cod_to_collect)} cash to collect</small></a>
      <div class="stat"><span>Orders today</span><b>${s.orders_today}</b><small>${money(s.sales_today)}</small></div>
    </div>
    <div class="cols">
      <div class="card"><div class="card-head"><h2>Sales — last 7 days</h2><a href="#reports" class="link">Full reports →</a></div>
        <div id="dChart"></div>
        <p class="muted sm">${money(rep.totals.sales)} from ${rep.totals.orders} orders · average order ${money(rep.totals.avg_order)}</p>
      </div>
      <div class="card"><h2>Needs attention</h2>
        <ul class="plain">
          ${s.pending_reviews ? `<li><a href="#reviews" class="link">⭐ ${s.pending_reviews} review(s) waiting for approval</a></li>` : ''}
          ${s.low_stock.map((p) => `<li><span>${esc(p.name_en)}</span><b class="${p.stock === 0 ? 'red' : 'amber'}">${p.stock === 0 ? 'Out of stock' : p.stock + ' left'}</b></li>`).join('')}
        </ul>
        ${!s.pending_reviews && !s.low_stock.length ? '<p class="muted">All good 👍 No low stock, no reviews waiting.</p>' : ''}
        <a href="#products" class="btn sm">Manage products</a>
      </div>
    </div>
    <div class="card"><h2>Recent orders</h2>
      ${s.recent.length ? `<table class="tbl"><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead><tbody>
        ${s.recent.map((o) => `<tr class="click" data-id="${o.id}"><td><b>${esc(o.code)}</b><div class="muted sm">${esc(o.created_at)}</div></td><td>${esc(o.customer_name)}</td><td>${money(o.total)}</td><td>${methodLbl(o.payment_method)} ${pill(PAY, o.payment_status)}</td><td>${pill(STATUS, o.status)}</td></tr>`).join('')}
      </tbody></table>` : '<p class="muted">No orders yet. When customers order, they will appear here.</p>'}
    </div>
    <p class="muted sm">All-time: ${s.orders_total} orders · ${money(s.revenue)} received</p>`;
  barChart($('#dChart'), bucket(rep.daily, 7));
  $$('.stat[data-filter]').forEach((a) => a.addEventListener('click', () => { orderFilter = a.dataset.filter; }));
  $$('tr.click').forEach((tr) => tr.addEventListener('click', () => openOrder(tr.dataset.id)));
}

// =============== Reports ===============
let reportDays = 30;
async function reports() {
  const r = await api('/api/admin/reports?days=' + reportDays);
  const t = r.totals;
  const sumN = (list) => list.reduce((a, x) => a + x.n, 0) || 1;
  const share = (list, labelOf) => `<ul class="plain">${list.map((x) => `<li><span>${labelOf(x)}</span><b>${x.n} <small class="muted">(${Math.round((100 * x.n) / sumN(list))}%)</small></b></li>`).join('') || '<li class="muted">No data</li>'}</ul>`;
  view.innerHTML = `
    <div class="toolbar"><div class="tabs">${[[7, '7 days'], [30, '30 days'], [90, '90 days'], [365, '12 months']].map(([d, l]) => `<button class="tab ${reportDays === d ? 'on' : ''}" data-d="${d}">${l}</button>`).join('')}</div>
      <a class="btn sm" href="/api/admin/orders.csv?from=${r.daily[0].date}&to=${today()}">⬇ Download these orders (CSV)</a></div>
    <div class="stats five">
      <div class="stat"><span>Sales</span><b>${money(t.sales)}</b><small>not counting cancelled/returned</small></div>
      <div class="stat"><span>Orders</span><b>${t.orders}</b></div>
      <div class="stat"><span>Average order</span><b>${money(t.avg_order)}</b></div>
      <div class="stat" title="Of the parcels that finished, how many were delivered (not returned)"><span>Delivery success</span><b class="${t.success_rate === null ? '' : t.success_rate >= 85 ? 'green' : t.success_rate >= 70 ? 'amber' : 'red'}">${t.success_rate === null ? '—' : t.success_rate + '%'}</b><small>${t.delivered} delivered · ${t.returned} returned</small></div>
      <div class="stat"><span>Coupon discounts</span><b>${money(t.discounts)}</b></div>
    </div>
    <div class="card"><h2>Sales over time</h2><div id="rChart"></div></div>
    <div class="cols">
      <div class="card"><h2>Best-selling products</h2>
        ${r.top_products.length ? `<table class="tbl"><thead><tr><th>#</th><th>Product</th><th>Sold</th><th>Revenue</th></tr></thead><tbody>
          ${r.top_products.map((p, i) => `<tr><td class="muted">${i + 1}</td><td>${esc(p.name)}</td><td><b>${p.qty}</b></td><td>${money(p.revenue)}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">No sales in this period.</p>'}
      </div>
      <div>
        <div class="card"><h2>Order status</h2>${share(r.statuses, (x) => pill(STATUS, x.status))}</div>
        <div class="card"><h2>Payment method</h2>${share(r.methods, (x) => (x.method === 'bkash' ? '<span class="bk">bKash</span>' : '💵 Cash on delivery') + ` <small class="muted">${money(x.sales)}</small>`)}</div>
        <div class="card"><h2>Delivery area</h2>${share(r.areas, (x) => esc(x.area === 'inside' ? SHOP.area_inside_en || 'Area 1' : SHOP.area_outside_en || 'Area 2'))}</div>
        ${r.coupons.length ? `<div class="card"><h2>Coupons used</h2><ul class="plain">${r.coupons.map((c) => `<li><span class="mono">${esc(c.code)}</span><b>${c.n}× <small class="muted">−${money(c.discount)}</small></b></li>`).join('')}</ul></div>` : ''}
      </div>
    </div>`;
  $$('.tab[data-d]').forEach((b) => b.addEventListener('click', () => { reportDays = Number(b.dataset.d); reports(); }));
  barChart($('#rChart'), bucket(r.daily, r.days));
}

// =============== Orders ===============
let orderFilter = 'all';
let orderSearch = '';
let orderFrom = '', orderTo = '';
const selected = new Set();
function orderQuery() {
  return `filter=${orderFilter}&q=${encodeURIComponent(orderSearch)}&from=${orderFrom}&to=${orderTo}`;
}
async function orders() {
  const tabs = [['all', 'All'], ['verify', '💳 Check bKash'], ['active', 'To do'], ['pending', 'New'], ['confirmed', 'Confirmed'], ['shipped', 'Shipped'], ['delivered', 'Delivered'], ['returned', 'Returned'], ['cancelled', 'Cancelled']];
  view.innerHTML = `
    <div class="toolbar">
      <div class="tabs">${tabs.map(([k, l]) => `<button class="tab ${orderFilter === k ? 'on' : ''}" data-f="${k}">${l}</button>`).join('')}</div>
    </div>
    <div class="toolbar">
      <input id="oq" class="search" type="search" placeholder="Search order no, phone, name, TrxID, tracking…" value="${esc(orderSearch)}">
      <div class="dates"><label>From<input type="date" id="ofrom" value="${orderFrom}"></label><label>To<input type="date" id="oto" value="${orderTo}"></label></div>
      <span class="grow"></span>
      <a class="btn sm" id="csvAll">⬇ Export CSV</a>
      <a class="btn sm" id="csvCourier" title="Invoice, Name, Address, Phone, Amount (cash to collect), Note">🚚 Courier CSV</a>
    </div>
    <div class="bulk" id="bulk" hidden><b id="bulkN"></b> selected — mark as:
      <button class="btn sm" data-bulk="confirmed">Confirmed</button><button class="btn sm" data-bulk="shipped">Shipped</button><button class="btn sm" data-bulk="delivered">Delivered</button>
      <button class="btn sm" id="bulkClear">Clear</button></div>
    <div class="card flush" id="olist"><p class="muted pad">Loading…</p></div>`;
  $$('.tab').forEach((b) => b.addEventListener('click', () => { orderFilter = b.dataset.f; selected.clear(); orders(); }));
  let timer;
  $('#oq').addEventListener('input', (e) => { clearTimeout(timer); timer = setTimeout(() => { orderSearch = e.target.value; loadOrders(); }, 300); });
  $('#ofrom').addEventListener('change', (e) => { orderFrom = e.target.value; loadOrders(); });
  $('#oto').addEventListener('change', (e) => { orderTo = e.target.value; loadOrders(); });
  $$('[data-bulk]').forEach((b) => b.addEventListener('click', () => bulkUpdate(b.dataset.bulk)));
  $('#bulkClear').addEventListener('click', () => { selected.clear(); loadOrders(); });
  await loadOrders();
}
function updateBulkBar() {
  $('#bulk').hidden = !selected.size;
  $('#bulkN').textContent = selected.size;
  $('#csvAll').href = '/api/admin/orders.csv?' + orderQuery();
  $('#csvCourier').href = '/api/admin/orders.csv?format=courier&' + orderQuery();
}
async function bulkUpdate(status) {
  const n = selected.size;
  let markPaid = false;
  if (status === 'delivered') markPaid = confirm(`Mark ${n} order(s) as delivered.\n\nAlso mark cash-on-delivery orders as PAID (cash collected)?\nOK = yes, Cancel = only change the status`);
  else if (!confirm(`Mark ${n} order(s) as ${STATUS[status][0]}?`)) return;
  try {
    const r = await api('/api/admin/orders/bulk', { method: 'POST', body: { ids: [...selected], status, mark_cod_paid: markPaid } });
    toast(`${r.done} order(s) updated` + (r.errors.length ? ` · ${r.errors.length} skipped` : ''), !!r.errors.length);
    if (r.errors.length) alert('Some orders were skipped:\n\n' + r.errors.join('\n'));
    selected.clear();
    loadOrders();
    refreshBadge();
  } catch (e) { toast(e.message, true); }
}
async function loadOrders() {
  const list = await api('/api/admin/orders?' + orderQuery());
  for (const id of [...selected]) if (!list.some((o) => o.id === id)) selected.delete(id);
  $('#olist').innerHTML = list.length ? `<table class="tbl"><thead><tr><th class="cb"><input type="checkbox" id="allCb" aria-label="Select all"></th><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead><tbody>
    ${list.map((o) => `<tr class="click" data-id="${o.id}">
      <td class="cb"><input type="checkbox" data-cb="${o.id}" ${selected.has(o.id) ? 'checked' : ''} aria-label="Select ${esc(o.code)}"></td>
      <td><b>${esc(o.code)}</b><div class="muted sm">${esc(o.created_at)}</div></td>
      <td>${esc(o.customer_name)}<div class="muted sm">${esc(o.phone)}
        ${o.phone_blocked ? '<span class="flag red">⛔ blocked</span>' : o.phone_returns ? `<span class="flag amber" title="Parcels this phone returned before">⚠ ${o.phone_returns} return${o.phone_returns > 1 ? 's' : ''}</span>` : ''}</div></td>
      <td>${o.item_count}</td><td><b>${money(o.total)}</b>${o.discount ? `<div class="muted sm">−${money(o.discount)} coupon</div>` : ''}</td>
      <td>${methodLbl(o.payment_method)} ${pill(PAY, o.payment_status)}</td>
      <td>${pill(STATUS, o.status)}${o.tracking_code ? `<div class="muted sm">${esc(o.courier)} · ${esc(o.tracking_code)}</div>` : ''}</td></tr>`).join('')}
  </tbody></table><p class="muted sm pad">${list.length} order(s)${list.length >= 500 ? ' (showing the newest 500 — use search or dates to narrow down)' : ''}</p>` : '<p class="muted pad">No orders here.</p>';
  $$('#olist tr.click').forEach((tr) => tr.addEventListener('click', (e) => {
    if (e.target.closest('.cb')) return;
    openOrder(tr.dataset.id);
  }));
  $$('[data-cb]').forEach((cb) => cb.addEventListener('change', () => {
    const id = Number(cb.dataset.cb);
    cb.checked ? selected.add(id) : selected.delete(id);
    updateBulkBar();
  }));
  $('#allCb')?.addEventListener('change', (e) => {
    $$('[data-cb]').forEach((cb) => { cb.checked = e.target.checked; const id = Number(cb.dataset.cb); e.target.checked ? selected.add(id) : selected.delete(id); });
    updateBulkBar();
  });
  updateBulkBar();
}

function closeDrawer() {
  $('#drawer').classList.remove('open');
  $('#drawer').setAttribute('aria-hidden', 'true');
  $('#scrim').hidden = true;
}
$('#scrim').addEventListener('click', closeDrawer);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawer(); });

function riskBox(o) {
  const r = o.risk;
  const prev = r.total;
  const level = r.blocked ? 'bad' : r.returned >= 2 || (r.success_rate !== null && r.success_rate < 60) ? 'bad' : r.returned || r.cancelled >= 2 ? 'warn' : prev ? 'good' : 'new';
  const head = { bad: '⛔ High risk', warn: '⚠️ Be careful', good: '✅ Trusted customer', new: '🆕 First order from this number' }[level];
  return `<section class="box risk ${level}">
    <h3>${head}</h3>
    ${r.blocked ? `<p class="red"><b>This number is blocked.</b> ${esc(r.blocked.reason)}</p>` : ''}
    ${prev ? `<div class="risk-row"><span><b>${prev}</b> earlier order(s)</span><span class="green">${r.delivered} delivered</span><span class="red">${r.returned} returned</span><span>${r.cancelled} cancelled</span>
      ${r.success_rate !== null ? `<span>Success <b>${r.success_rate}%</b></span>` : ''}</div>` : '<p class="muted sm">No earlier orders from this phone. For a big COD order, call to confirm first.</p>'}
    ${r.duplicates.length ? `<p class="amber sm"><b>Possible duplicate:</b> same phone ordered within 24 hours — ${r.duplicates.map((d) => `<a href="#" class="link" data-open="${d.id}">${esc(d.code)}</a> (${money(d.total)})`).join(', ')}</p>` : ''}
    <div class="btns">${r.blocked ? '<button class="btn sm" id="unblockBtn">Unblock number</button>' : '<button class="btn sm red-o" id="blockBtn">⛔ Block this number</button>'}
      <button class="btn sm" id="phoneOrders">See all orders from this phone</button></div>
  </section>`;
}

async function openOrder(id) {
  const o = await api('/api/admin/orders/' + id);
  const d = $('#drawer');
  const closed = ['cancelled', 'returned'].includes(o.status);
  const next = { pending: ['confirmed', '✅ Confirm order'], confirmed: ['shipped', '🚚 Mark as shipped'], shipped: ['delivered', '📦 Mark as delivered'] }[o.status];
  d.innerHTML = `
    <div class="d-head"><div><h2>${esc(o.code)}</h2><span class="muted sm">${esc(o.created_at)}</span></div>
      <div><button class="btn sm" id="printBtn">🖨️ Invoice</button> <button class="icon-btn" id="dClose" aria-label="Close">✕</button></div></div>
    <div class="d-body">
      <div class="row-pills">${pill(STATUS, o.status)} ${methodLbl(o.payment_method)} ${pill(PAY, o.payment_status)}</div>

      ${riskBox(o)}

      ${o.payment_method === 'bkash' ? `
      <section class="box ${o.payment_status === 'pending' ? 'bk-box' : ''}">
        <h3>bKash payment</h3>
        <div class="kv"><span>Transaction ID</span><b class="mono">${esc(o.bkash_trx)}</b></div>
        <div class="kv"><span>Paid from number</span><b>${esc(o.bkash_sender)}</b></div>
        <div class="kv"><span>Amount to receive</span><b>${money(o.total)}</b></div>
        ${o.payment_status === 'pending' && !closed ? `<p class="muted sm">Open your bKash app or SMS and check this TrxID and amount, then:</p>
        <div class="btns"><button class="btn green" data-pay="paid">✓ Payment received</button><button class="btn red-o" data-pay="rejected">✕ Not received</button></div>` : ''}
        ${o.payment_status === 'rejected' && !closed ? `<div class="btns"><button class="btn sm" data-pay="paid">Mark as received after all</button></div>` : ''}
      </section>` : `
      <section class="box"><h3>Cash on delivery</h3>
        <div class="kv"><span>Collect from customer</span><b>${money(o.total)}</b></div>
        ${o.payment_status !== 'paid' && !closed ? `<div class="btns"><button class="btn sm" data-pay="paid">💵 Cash collected</button></div>` : ''}
      </section>`}

      <section class="box"><h3>Customer ${o.customer_id ? '<span class="pill blue">Has account</span>' : '<span class="pill grey">Guest</span>'}</h3>
        <div class="kv"><span>Name</span><b>${esc(o.customer_name)}</b></div>
        <div class="kv"><span>Phone</span><b><a href="tel:${esc(o.phone)}">${esc(o.phone)}</a> · <a href="${waLink(o.phone)}" target="_blank" rel="noopener" class="link">WhatsApp</a></b></div>
        <div class="kv"><span>Area</span><b>${esc(o.area === 'inside' ? SHOP.area_inside_en || 'Inside' : SHOP.area_outside_en || 'Outside')}</b></div>
        <div class="addr">${esc(o.address)}</div>
        ${o.note ? `<div class="kv"><span>Customer note</span><b>${esc(o.note)}</b></div>` : ''}
      </section>

      <section class="box"><h3>Items</h3>
        ${o.items.map((i) => `<div class="kv"><span>${esc(i.name_en)}${i.option ? ` <span class="pill grey">${esc(i.option)}</span>` : ''} × ${i.qty}</span><b>${money(i.price * i.qty)}</b></div>`).join('')}
        <div class="kv line"><span>Subtotal</span><b>${money(o.subtotal)}</b></div>
        ${o.discount ? `<div class="kv"><span>Coupon <span class="mono">${esc(o.coupon_code)}</span></span><b class="green">−${money(o.discount)}</b></div>` : ''}
        <div class="kv"><span>Delivery</span><b>${o.delivery_charge ? money(o.delivery_charge) : 'Free'}</b></div>
        <div class="kv total"><span>Total</span><b>${money(o.total)}</b></div>
      </section>

      <section class="box no-print"><h3>🚚 Courier</h3>
        <div class="g2"><label>Courier<select id="courier"><option value="">— choose —</option>${COURIERS.map((c) => `<option ${o.courier === c ? 'selected' : ''}>${c}</option>`).join('')}
          ${o.courier && !COURIERS.includes(o.courier) ? `<option selected>${esc(o.courier)}</option>` : ''}</select></label>
        <label>Tracking / consignment no.<input id="tracking" maxlength="60" value="${esc(o.tracking_code)}"></label></div>
        <p class="muted sm">The customer sees this on the Track order page.</p>
        <button class="btn sm" id="saveCourier">Save courier</button>
      </section>

      <section class="box no-print"><h3>Private note (only admins see this)</h3>
        <textarea id="adminNote" rows="2" placeholder="e.g. Called customer, will deliver Friday">${esc(o.admin_note)}</textarea>
        <button class="btn sm" id="saveNote">Save note</button>
      </section>

      <section class="box no-print"><h3>History</h3>
        <ol class="events">${o.events.map((e) => `<li class="ev-${esc(e.kind)}"><b>${esc(e.message)}</b><span class="muted sm">${esc(e.created_at)}${e.by_admin ? ' · ' + esc(e.by_admin) : ''}</span></li>`).join('')}</ol>
      </section>

      ${!closed ? `<div class="d-actions no-print">
        ${next ? `<button class="btn primary" data-status="${next[0]}">${next[1]}</button>` : ''}
        ${['shipped', 'delivered'].includes(o.status) ? '<button class="btn red-o" data-status="returned">↩ Mark as returned</button>' : ''}
        ${['pending', 'confirmed'].includes(o.status) ? '<button class="btn red-o" data-status="cancelled">Cancel order</button>' : ''}
      </div>` : `<p class="muted">This order is ${o.status}. Its items were added back to stock.</p>`}
    </div>`;
  d.classList.add('open');
  d.setAttribute('aria-hidden', 'false');
  $('#scrim').hidden = false;
  $('#dClose').addEventListener('click', closeDrawer);
  $('#printBtn').addEventListener('click', () => printInvoice(o));
  $$('[data-open]', d).forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); openOrder(a.dataset.open); }));
  $('#phoneOrders').addEventListener('click', () => { orderFilter = 'all'; orderSearch = o.phone; orderFrom = orderTo = ''; if (location.hash === '#orders') orders(); else location.hash = '#orders'; closeDrawer(); });
  $('#blockBtn')?.addEventListener('click', async () => {
    const reason = prompt(`Block ${o.phone}? This number will not be able to place orders on the website.\n\nReason (only you see this):`, 'Fake order / returned parcels');
    if (reason === null) return;
    try { await api('/api/admin/blocked', { method: 'POST', body: { phone: o.phone, reason } }); toast('Number blocked'); openOrder(o.id); } catch (e) { toast(e.message, true); }
  });
  $('#unblockBtn')?.addEventListener('click', async () => {
    await api('/api/admin/blocked/' + o.phone, { method: 'DELETE' }); toast('Number unblocked'); openOrder(o.id);
  });

  const update = async (body, msg) => {
    try {
      await api('/api/admin/orders/' + o.id, { method: 'PATCH', body });
      toast(msg);
      await openOrder(o.id);
      refreshBadge();
      if (location.hash === '#orders') loadOrders().catch(() => {});
      if (location.hash === '#dashboard' || location.hash === '') dashboard().catch(() => {});
    } catch (e) { toast(e.message, true); }
  };
  $$('[data-pay]', d).forEach((b) => b.addEventListener('click', () => {
    const pay = b.dataset.pay;
    if (pay === 'rejected' && !confirm('Mark this bKash payment as NOT received? The customer will see "Payment not found".')) return;
    const body = { payment_status: pay };
    if (pay === 'paid' && o.status === 'pending') body.status = 'confirmed';
    update(body, pay === 'paid' ? 'Payment marked as received' : 'Payment marked as not received');
  }));
  $$('[data-status]', d).forEach((b) => b.addEventListener('click', () => {
    const st = b.dataset.status;
    if (st === 'cancelled' && !confirm(`Cancel order ${o.code}? Items will go back to stock. This cannot be undone.`)) return;
    if (st === 'returned' && !confirm(`Mark ${o.code} as RETURNED? Items go back to stock. This cannot be undone.`)) return;
    const body = { status: st };
    if (st === 'shipped') { body.courier = $('#courier').value; body.tracking_code = $('#tracking').value; }
    if (st === 'delivered' && o.payment_method === 'cod' && o.payment_status !== 'paid' && confirm('Did you collect the cash for this order?')) body.payment_status = 'paid';
    update(body, 'Order updated: ' + STATUS[st][0]);
  }));
  $('#saveCourier').addEventListener('click', () => update({ courier: $('#courier').value, tracking_code: $('#tracking').value }, 'Courier saved'));
  $('#saveNote').addEventListener('click', () => update({ admin_note: $('#adminNote').value }, 'Note saved'));
}

// A clean printable invoice / packing slip in a new window
function printInvoice(o) {
  const w = window.open('', '_blank', 'width=800,height=900');
  if (!w) { toast('Allow pop-ups to print the invoice', true); return; }
  const shop = SHOP.shop_name_en || 'Shop';
  const area = o.area === 'inside' ? SHOP.area_inside_en : SHOP.area_outside_en;
  const due = o.payment_status === 'paid' ? 0 : o.total;
  w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Invoice ${esc(o.code)}</title>
  <style>body{font-family:'Hind Siliguri',system-ui,sans-serif;color:#222;margin:32px;font-size:14px}h1{margin:0;font-size:22px}
  .top{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #222;padding-bottom:12px;margin-bottom:16px}
  .logo{max-height:56px;max-width:180px}table{width:100%;border-collapse:collapse;margin:14px 0}th,td{text-align:left;padding:8px;border-bottom:1px solid #ddd}
  th{background:#f4f4f4}.r{text-align:right}.box{display:flex;gap:30px}.box div{flex:1}.tot td{border:0;padding:4px 8px}.big{font-size:18px;font-weight:700}
  .due{border:2px solid #222;padding:10px 14px;display:inline-block;font-size:18px;font-weight:700;margin-top:10px}.muted{color:#666}</style></head><body>
  <div class="top"><div>${SHOP.logo ? `<img class="logo" src="/uploads/${esc(SHOP.logo)}"><br>` : ''}<h1>${esc(shop)}</h1>
    <div class="muted">${esc(SHOP.contact_phone || '')} ${esc(SHOP.contact_address || '')}</div></div>
    <div class="r"><h1>INVOICE</h1><div><b>${esc(o.code)}</b></div><div class="muted">${esc(o.created_at)}</div></div></div>
  <div class="box"><div><b>Deliver to</b><br>${esc(o.customer_name)}<br>${esc(o.phone)}<br>${esc(o.address)}<br>${esc(area || '')}</div>
    <div><b>Payment</b><br>${o.payment_method === 'bkash' ? 'bKash · TrxID ' + esc(o.bkash_trx) : 'Cash on delivery'}<br>${esc(PAY[o.payment_status][0])}
    ${o.courier ? `<br><br><b>Courier</b><br>${esc(o.courier)} ${esc(o.tracking_code)}` : ''}</div></div>
  <table><thead><tr><th>Item</th><th class="r">Price</th><th class="r">Qty</th><th class="r">Amount</th></tr></thead><tbody>
  ${o.items.map((i) => `<tr><td>${esc(i.name_en)}${i.option ? ' — ' + esc(i.option) : ''}</td><td class="r">${money(i.price)}</td><td class="r">${i.qty}</td><td class="r">${money(i.price * i.qty)}</td></tr>`).join('')}
  </tbody></table>
  <table class="tot"><tr><td class="r">Subtotal</td><td class="r" width="120">${money(o.subtotal)}</td></tr>
  ${o.discount ? `<tr><td class="r">Discount (${esc(o.coupon_code)})</td><td class="r">−${money(o.discount)}</td></tr>` : ''}
  <tr><td class="r">Delivery</td><td class="r">${money(o.delivery_charge)}</td></tr>
  <tr class="big"><td class="r">Total</td><td class="r">${money(o.total)}</td></tr></table>
  <div class="r"><span class="due">${due ? 'CASH TO COLLECT: ' + money(due) : 'PAID — collect nothing'}</span></div>
  ${o.note ? `<p><b>Customer note:</b> ${esc(o.note)}</p>` : ''}
  <p class="muted" style="margin-top:40px;text-align:center">Thank you for shopping with ${esc(shop)}!</p>
  <script>window.onload=()=>{window.print()}<\/script></body></html>`);
  w.document.close();
}

// =============== Products ===============
let CATS = [];
let productFilter = 'all';
async function products() {
  const [list, cats] = await Promise.all([api('/api/admin/products'), api('/api/admin/categories')]);
  CATS = cats;
  const counts = { low: list.filter((p) => p.stock <= 3).length, hidden: list.filter((p) => !p.active).length };
  view.innerHTML = `
    <div class="toolbar">
      <div class="tabs">${[['all', 'All'], ['low', `Low stock (${counts.low})`], ['hidden', `Hidden (${counts.hidden})`]].map(([k, l]) => `<button class="tab ${productFilter === k ? 'on' : ''}" data-pf="${k}">${l}</button>`).join('')}</div>
      <input id="pq" class="search" type="search" placeholder="Search name or SKU…"><button class="btn primary" id="addP">+ Add product</button></div>
    <div class="card flush">${list.length ? `<table class="tbl"><thead><tr><th></th><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Sold</th><th>On website</th><th></th></tr></thead><tbody>
      ${list.map((p) => `<tr data-name="${esc((p.name_en + ' ' + p.name_bn + ' ' + p.sku).toLowerCase())}" data-low="${p.stock <= 3 ? 1 : 0}" data-hidden="${p.active ? 0 : 1}">
        <td class="th-img">${p.image ? `<img src="/uploads/${esc(p.image)}" alt="">` : '<div class="noimg">📷</div>'}</td>
        <td><b>${p.featured ? '<span title="Featured on home page">⭐</span> ' : ''}${esc(p.name_en)}</b><div class="muted sm">${esc(p.name_bn)}</div>
          <div class="muted sm">${p.sku ? 'SKU ' + esc(p.sku) + ' · ' : ''}${p.options ? 'Sizes: ' + esc(p.options) + ' · ' : ''}${p.image_count ? '+' + p.image_count + ' photos' : ''}</div></td>
        <td>${esc(p.category_name || '—')}</td>
        <td>${money(p.price)}${p.old_price ? `<div class="muted sm"><s>${money(p.old_price)}</s></div>` : ''}</td>
        <td><button class="stock-btn ${p.stock === 0 ? 'red' : p.stock <= 3 ? 'amber' : ''}" data-stock="${p.id}" title="Click to change stock">${p.stock} ✎</button></td>
        <td>${p.sold}</td>
        <td>${p.active ? '<span class="pill green">Shown</span>' : '<span class="pill grey">Hidden</span>'}</td>
        <td class="right"><button class="btn sm" data-edit="${p.id}">Edit</button></td></tr>`).join('')}
    </tbody></table>` : '<p class="muted pad">No products yet. Click “Add product”.</p>'}</div>`;
  $('#addP').addEventListener('click', () => productForm());
  $$('[data-edit]').forEach((b) => b.addEventListener('click', () => productForm(list.find((p) => p.id === Number(b.dataset.edit)))));
  $$('[data-stock]').forEach((b) => b.addEventListener('click', async () => {
    const p = list.find((x) => x.id === Number(b.dataset.stock));
    const v = prompt(`How many "${p.name_en}" do you have now?`, p.stock);
    if (v === null) return;
    try { await api(`/api/admin/products/${p.id}/stock`, { method: 'PATCH', body: { stock: Number(v) } }); toast('Stock updated'); products(); } catch (e) { toast(e.message, true); }
  }));
  const applyFilter = () => {
    const q = $('#pq').value.toLowerCase();
    $$('tbody tr', view).forEach((tr) => (tr.hidden = !tr.dataset.name.includes(q) || (productFilter === 'low' && tr.dataset.low !== '1') || (productFilter === 'hidden' && tr.dataset.hidden !== '1')));
  };
  $$('[data-pf]').forEach((b) => b.addEventListener('click', () => { productFilter = b.dataset.pf; $$('[data-pf]').forEach((x) => x.classList.toggle('on', x === b)); applyFilter(); }));
  $('#pq').addEventListener('input', applyFilter);
  applyFilter();
}

function productForm(p = {}) {
  const m = $('#modal');
  const isEdit = !!p.id;
  m.innerHTML = `<form method="dialog" id="pf" class="mform">
    <div class="m-head"><h2>${isEdit ? 'Edit product' : 'Add product'}</h2><button type="button" class="icon-btn" data-close aria-label="Close">✕</button></div>
    <div class="m-body">
      <div class="img-pick">
        <div id="imgPrev" class="img-prev">${p.image ? `<img src="/uploads/${esc(p.image)}" alt="">` : '<span>📷<br>No photo</span>'}</div>
        <div><b>Main photo</b><br><label class="btn sm">Choose photo<input type="file" name="image" accept="image/jpeg,image/png,image/webp,image/gif" hidden></label>
          ${p.image ? '<label class="check"><input type="checkbox" name="remove_image" value="1"> Remove photo</label>' : ''}
          <p class="muted sm">JPG, PNG or WEBP, up to 5 MB. Square photos look best.</p></div>
      </div>
      <div class="gallery-box"><b>More photos</b> <span class="muted sm">(up to 8 — different angles, close-ups, the product being worn)</span>
        ${isEdit ? `<div class="gallery" id="gallery"><span class="muted sm">Loading…</span></div>
          <label class="btn sm">+ Add photos<input type="file" id="galleryIn" accept="image/jpeg,image/png,image/webp" multiple hidden></label>`
          : '<p class="muted sm">Save the product first, then click Edit to add more photos.</p>'}
      </div>
      <div class="g2">
        <label>Name (English) *<input name="name_en" required maxlength="150" value="${esc(p.name_en)}"></label>
        <label>নাম (বাংলা)<input name="name_bn" maxlength="150" value="${esc(p.name_bn)}"></label>
      </div>
      <div class="g3">
        <label>Price (৳) *<input name="price" type="number" min="0" step="1" required value="${p.price ?? ''}"></label>
        <label>Old price (৳) <small class="muted">optional, shows a discount</small><input name="old_price" type="number" min="0" step="1" value="${p.old_price ?? ''}"></label>
        <label>Stock (how many you have) *<input name="stock" type="number" min="0" step="1" required value="${p.stock ?? ''}"></label>
      </div>
      <div class="g3">
        <label>Category<select name="category_id"><option value="">— None —</option>${CATS.map((c) => `<option value="${c.id}" ${p.category_id === c.id ? 'selected' : ''}>${esc(c.icon + ' ' + c.name_en)}</option>`).join('')}</select></label>
        <label>Sizes / options <small class="muted">comma separated</small><input name="options" maxlength="300" placeholder="e.g. S, M, L, XL" value="${esc(p.options)}"></label>
        <label>SKU / code <small class="muted">optional</small><input name="sku" maxlength="60" value="${esc(p.sku)}"></label>
      </div>
      <p class="muted sm">If you add sizes, the customer must pick one before adding to cart. Leave empty for products without sizes (food, etc.).</p>
      <div class="g2">
        <label>Description (English)<textarea name="desc_en" rows="4" maxlength="3000">${esc(p.desc_en)}</textarea></label>
        <label>বিবরণ (বাংলা)<textarea name="desc_bn" rows="4" maxlength="3000">${esc(p.desc_bn)}</textarea></label>
      </div>
      <label class="check"><input type="checkbox" name="active_cb" ${p.active === 0 ? '' : 'checked'}> Show this product on the website</label>
      <label class="check"><input type="checkbox" name="featured_cb" ${p.featured ? 'checked' : ''}> ⭐ Feature on the home page (“Featured picks”)</label>
      <p class="err" id="pErr"></p>
    </div>
    <div class="m-foot">
      ${isEdit ? '<button type="button" class="btn red-o" id="delP">Delete</button>' : ''}
      ${isEdit ? `<a class="btn" href="/#/p/${p.id}" target="_blank" rel="noopener">👁 View</a>` : ''}
      <span class="grow"></span><button type="button" class="btn" data-close>Cancel</button><button class="btn primary" id="saveP">${isEdit ? 'Save changes' : 'Add product'}</button>
    </div></form>`;
  m.showModal();
  const f = $('#pf');
  $$('[data-close]', m).forEach((b) => b.addEventListener('click', () => m.close()));
  f.image.addEventListener('change', () => {
    const file = f.image.files[0];
    if (file) $('#imgPrev').innerHTML = `<img src="${URL.createObjectURL(file)}" alt="">`;
  });
  if (isEdit) {
    const loadGallery = async () => {
      const imgs = await api(`/api/admin/products/${p.id}/images`);
      $('#gallery').innerHTML = imgs.map((i) => `<div class="g-item"><img src="/uploads/${esc(i.file)}" alt=""><button type="button" data-delimg="${i.id}" aria-label="Remove photo">✕</button></div>`).join('') || '<span class="muted sm">No extra photos yet.</span>';
      $$('[data-delimg]', m).forEach((b) => b.addEventListener('click', async () => {
        if (!confirm('Remove this photo?')) return;
        await api(`/api/admin/products/${p.id}/images/${b.dataset.delimg}`, { method: 'DELETE' });
        loadGallery();
      }));
    };
    loadGallery().catch((e) => ($('#pErr').textContent = e.message));
    $('#galleryIn').addEventListener('change', async (e) => {
      const fd = new FormData();
      for (const file of e.target.files) fd.append('images', file);
      e.target.value = '';
      try { await api(`/api/admin/products/${p.id}/images`, { method: 'POST', body: fd }); toast('Photos added'); loadGallery(); } catch (ex) { $('#pErr').textContent = ex.message; }
    });
  }
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(f);
    fd.delete('active_cb');
    fd.delete('featured_cb');
    fd.set('active', f.active_cb.checked ? '1' : '0');
    fd.set('featured', f.featured_cb.checked ? '1' : '0');
    if (!f.image.files.length) fd.delete('image');
    $('#saveP').disabled = true;
    try {
      const r = await api('/api/admin/products' + (isEdit ? '/' + p.id : ''), { method: isEdit ? 'PUT' : 'POST', body: fd });
      m.close();
      toast(isEdit ? 'Product saved' : 'Product added');
      await products();
      if (!isEdit && confirm('Product added! Add more photos to it now?')) {
        const list = await api('/api/admin/products');
        productForm(list.find((x) => x.id === r.id));
      }
    } catch (ex) { $('#pErr').textContent = ex.message; $('#saveP').disabled = false; }
  });
  $('#delP')?.addEventListener('click', async () => {
    if (!confirm(`Delete "${p.name_en}" forever? (Tip: untick "Show on website" to just hide it.)`)) return;
    try { await api('/api/admin/products/' + p.id, { method: 'DELETE' }); m.close(); toast('Product deleted'); products(); } catch (ex) { $('#pErr').textContent = ex.message; }
  });
}

// =============== Categories ===============
async function categories() {
  const list = await api('/api/admin/categories');
  view.innerHTML = `
    <div class="toolbar"><p class="muted">Categories group your products on the website (e.g. Clothes, Food, Ornaments).</p><button class="btn primary" id="addC">+ Add category</button></div>
    <div class="card flush"><table class="tbl"><thead><tr><th>Icon</th><th>Name</th><th>বাংলা</th><th>Products</th><th>Order</th><th></th></tr></thead><tbody>
      ${list.map((c) => `<tr><td class="big">${esc(c.icon)}</td><td><b>${esc(c.name_en)}</b><div class="muted sm">/${esc(c.slug)}</div></td><td>${esc(c.name_bn)}</td><td>${c.product_count}</td><td>${c.sort}</td>
        <td class="right"><button class="btn sm" data-edit="${c.id}">Edit</button></td></tr>`).join('')}
    </tbody></table></div>`;
  $('#addC').addEventListener('click', () => categoryForm());
  $$('[data-edit]').forEach((b) => b.addEventListener('click', () => categoryForm(list.find((c) => c.id === Number(b.dataset.edit)))));
}
function categoryForm(c = {}) {
  const m = $('#modal');
  const isEdit = !!c.id;
  m.innerHTML = `<form id="cf" class="mform narrow">
    <div class="m-head"><h2>${isEdit ? 'Edit category' : 'Add category'}</h2><button type="button" class="icon-btn" data-close aria-label="Close">✕</button></div>
    <div class="m-body">
      <div class="g2"><label>Icon (emoji)<input name="icon" maxlength="8" value="${esc(c.icon || '🛍️')}"></label><label>Display order<input name="sort" type="number" min="0" value="${c.sort ?? 0}"></label></div>
      <label>Name (English) *<input name="name_en" required maxlength="60" value="${esc(c.name_en)}"></label>
      <label>নাম (বাংলা)<input name="name_bn" maxlength="60" value="${esc(c.name_bn)}"></label>
      <label>Web name <small class="muted">(used in the link, leave empty to make it automatically)</small><input name="slug" maxlength="50" value="${esc(c.slug)}"></label>
      ${isEdit && c.product_count ? `<p class="muted sm">${c.product_count} product(s) use this category. If you delete it, they stay but will have no category.</p>` : ''}
      <p class="err" id="cErr"></p>
    </div>
    <div class="m-foot">${isEdit ? '<button type="button" class="btn red-o" id="delC">Delete</button>' : ''}<span class="grow"></span>
      <button type="button" class="btn" data-close>Cancel</button><button class="btn primary">${isEdit ? 'Save' : 'Add'}</button></div></form>`;
  m.showModal();
  $$('[data-close]', m).forEach((b) => b.addEventListener('click', () => m.close()));
  $('#cf').addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target));
    try {
      await api('/api/admin/categories' + (isEdit ? '/' + c.id : ''), { method: isEdit ? 'PUT' : 'POST', body });
      m.close(); toast('Category saved'); categories();
    } catch (ex) { $('#cErr').textContent = ex.message; }
  });
  $('#delC')?.addEventListener('click', async () => {
    if (!confirm(`Delete category "${c.name_en}"?`)) return;
    await api('/api/admin/categories/' + c.id, { method: 'DELETE' });
    m.close(); toast('Category deleted'); categories();
  });
}

// =============== Coupons ===============
function couponState(c) {
  if (!c.active) return ['Off', 'grey'];
  if (c.expires_on && c.expires_on < today()) return ['Expired', 'grey'];
  if (c.max_uses !== null && c.used >= c.max_uses) return ['Used up', 'grey'];
  return ['Active', 'green'];
}
async function coupons() {
  const list = await api('/api/admin/coupons');
  view.innerHTML = `
    <div class="toolbar"><p class="muted">Discount codes customers type at checkout — for Eid, Facebook posts, returning customers…</p><button class="btn primary" id="addCp">+ New coupon</button></div>
    <div class="card flush">${list.length ? `<table class="tbl"><thead><tr><th>Code</th><th>Discount</th><th>Min. order</th><th>Used</th><th>Valid until</th><th>Given away</th><th>Status</th><th></th></tr></thead><tbody>
      ${list.map((c) => { const st = couponState(c); return `<tr>
        <td><b class="mono">${esc(c.code)}</b></td>
        <td><b>${c.type === 'percent' ? c.value + '%' : money(c.value)}</b> off</td>
        <td>${c.min_order ? money(c.min_order) : '—'}</td>
        <td>${c.used}${c.max_uses !== null ? ' / ' + c.max_uses : ''}</td>
        <td>${c.expires_on ? esc(c.expires_on) : 'No end date'}</td>
        <td>${money(c.total_discount)}</td>
        <td><span class="pill ${st[1]}">${st[0]}</span></td>
        <td class="right"><button class="btn sm" data-copy="${esc(c.code)}">Copy</button> <button class="btn sm" data-edit="${c.id}">Edit</button></td></tr>`; }).join('')}
    </tbody></table>` : '<p class="muted pad">No coupons yet. Click “New coupon” to create one, for example <b>EID10</b> for 10% off.</p>'}</div>`;
  $('#addCp').addEventListener('click', () => couponForm());
  $$('[data-edit]').forEach((b) => b.addEventListener('click', () => couponForm(list.find((c) => c.id === Number(b.dataset.edit)))));
  $$('[data-copy]').forEach((b) => b.addEventListener('click', () => navigator.clipboard.writeText(b.dataset.copy).then(() => toast('Copied ' + b.dataset.copy))));
}
function couponForm(c = {}) {
  const m = $('#modal');
  const isEdit = !!c.id;
  m.innerHTML = `<form id="cpf" class="mform narrow">
    <div class="m-head"><h2>${isEdit ? 'Edit coupon' : 'New coupon'}</h2><button type="button" class="icon-btn" data-close aria-label="Close">✕</button></div>
    <div class="m-body">
      <label>Code *<input name="code" required maxlength="30" class="upper mono" placeholder="EID10" value="${esc(c.code)}"></label>
      <div class="g2"><label>Type<select name="type"><option value="percent" ${c.type !== 'fixed' ? 'selected' : ''}>Percent (%)</option><option value="fixed" ${c.type === 'fixed' ? 'selected' : ''}>Fixed amount (৳)</option></select></label>
        <label>Discount *<input name="value" type="number" min="1" required value="${c.value ?? ''}"></label></div>
      <div class="g2"><label>Minimum order (৳)<input name="min_order" type="number" min="0" value="${c.min_order ?? 0}"></label>
        <label>Max. uses <small class="muted">empty = unlimited</small><input name="max_uses" type="number" min="1" value="${c.max_uses ?? ''}"></label></div>
      <label>Last valid day <small class="muted">empty = no end date</small><input name="expires_on" type="date" value="${esc(c.expires_on || '')}"></label>
      <label class="check"><input type="checkbox" name="active" ${c.active === 0 ? '' : 'checked'}> Coupon is active</label>
      ${isEdit ? `<p class="muted sm">Used ${c.used} time(s) so far.</p>` : ''}
      <p class="err" id="cpErr"></p>
    </div>
    <div class="m-foot">${isEdit ? '<button type="button" class="btn red-o" id="delCp">Delete</button>' : ''}<span class="grow"></span>
      <button type="button" class="btn" data-close>Cancel</button><button class="btn primary">${isEdit ? 'Save' : 'Create coupon'}</button></div></form>`;
  m.showModal();
  $$('[data-close]', m).forEach((b) => b.addEventListener('click', () => m.close()));
  $('#cpf').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const body = Object.fromEntries(new FormData(f));
    body.active = f.active.checked ? '1' : '0';
    try {
      await api('/api/admin/coupons' + (isEdit ? '/' + c.id : ''), { method: isEdit ? 'PUT' : 'POST', body });
      m.close(); toast('Coupon saved'); coupons();
    } catch (ex) { $('#cpErr').textContent = ex.message; }
  });
  $('#delCp')?.addEventListener('click', async () => {
    if (!confirm(`Delete coupon ${c.code}? Old orders keep their discount.`)) return;
    await api('/api/admin/coupons/' + c.id, { method: 'DELETE' });
    m.close(); toast('Coupon deleted'); coupons();
  });
}

// =============== Ads ===============
const PLACEMENT = {
  slider: ['🖼️ Home slider', 'Big banner at the top of the home page. Several slider ads rotate automatically.', '1600 × 600'],
  banner: ['🧩 Promo banner', 'Smaller cards side by side in the middle of the home page (looks best with 2 or 4).', '800 × 500'],
  popup: ['💬 Popup', 'Opens once per visit, a few seconds after someone arrives. Use for big offers only.', '800 × 800'],
};
function adState(a) {
  if (!a.active) return ['Off', 'grey'];
  if (a.starts_on && a.starts_on > today()) return ['Scheduled', 'blue'];
  if (a.ends_on && a.ends_on < today()) return ['Ended', 'grey'];
  return ['Live', 'green'];
}
async function ads() {
  const list = await api('/api/admin/ads');
  view.innerHTML = `
    <div class="toolbar"><p class="muted">Promote offers, new collections or Eid sales on your home page. Visitors who click go to the link you choose.</p>
      <button class="btn primary" id="addAd">+ New ad</button></div>
    ${Object.keys(PLACEMENT).map((pl) => {
      const items = list.filter((a) => a.placement === pl);
      return `<section class="card"><div class="card-head"><h2>${PLACEMENT[pl][0]}</h2><span class="muted sm">${PLACEMENT[pl][1]}</span></div>
        ${items.length ? `<div class="ad-grid">${items.map((a) => { const st = adState(a); const ctr = a.views ? ((100 * a.clicks) / a.views).toFixed(1) + '%' : '—'; return `
          <div class="ad-card">
            <div class="ad-thumb" style="${a.bg_color ? `background:${esc(a.bg_color)}` : ''}">${a.image ? `<img src="/uploads/${esc(a.image)}" alt="">` : `<b>${esc(a.title_en || a.title_bn)}</b>`}</div>
            <div class="ad-info">
              <div><span class="pill ${st[1]}">${st[0]}</span> <b>${esc(a.title_en || a.title_bn || '(picture only)')}</b></div>
              <div class="muted sm">${a.starts_on || a.ends_on ? `${esc(a.starts_on || '…')} → ${esc(a.ends_on || '…')}` : 'Always'} · ${a.link ? '🔗 ' + esc(a.link) : 'no link'}</div>
              <div class="ad-stats"><span><b>${a.views}</b> views</span><span><b>${a.clicks}</b> clicks</span><span><b>${ctr}</b> click rate</span></div>
            </div>
            <button class="btn sm" data-edit="${a.id}">Edit</button>
          </div>`; }).join('')}</div>` : '<p class="muted">No ads here yet.</p>'}
      </section>`;
    }).join('')}`;
  $('#addAd').addEventListener('click', () => adForm());
  $$('[data-edit]').forEach((b) => b.addEventListener('click', () => adForm(list.find((a) => a.id === Number(b.dataset.edit)))));
}
async function adForm(a = {}) {
  const cats = CATS.length ? CATS : (CATS = await api('/api/admin/categories'));
  const m = $('#modal');
  const isEdit = !!a.id;
  const quick = [['', '— No link —'], ['#/shop', 'All products'], ['#/sale', 'On-sale products'], ...cats.map((c) => ['#/c/' + c.slug, 'Category: ' + c.name_en])];
  const isQuick = quick.some(([v]) => v === (a.link || ''));
  const inp = (k, label, extra = '') => `<label>${label}<input name="${k}" value="${esc(a[k] ?? '')}" ${extra}></label>`;
  m.innerHTML = `<form id="adf" class="mform">
    <div class="m-head"><h2>${isEdit ? 'Edit ad' : 'New ad'}</h2><button type="button" class="icon-btn" data-close aria-label="Close">✕</button></div>
    <div class="m-body">
      <label>Where to show it<select name="placement">${Object.entries(PLACEMENT).map(([k, v]) => `<option value="${k}" ${(a.placement || 'slider') === k ? 'selected' : ''}>${v[0]} — ${v[1]}</option>`).join('')}</select></label>
      <div class="img-pick">
        <div id="adPrev" class="img-prev wide">${a.image ? `<img src="/uploads/${esc(a.image)}" alt="">` : '<span>🖼️<br>No picture</span>'}</div>
        <div><b>Picture</b> <span class="muted sm" id="adSize"></span><br><label class="btn sm">Choose picture<input type="file" name="image" accept="image/jpeg,image/png,image/webp,image/gif" hidden></label>
          ${a.image ? '<label class="check"><input type="checkbox" name="remove_image" value="1"> Remove picture</label>' : ''}
          <p class="muted sm">If the picture already has the text written on it, leave the titles empty.<br>Without a picture, the ad uses the background colour below.</p></div>
      </div>
      <div class="g2">${inp('title_en', 'Title (English)', 'maxlength="120" placeholder="e.g. Eid Sale — up to 30% off"')}${inp('title_bn', 'শিরোনাম (বাংলা)', 'maxlength="120" placeholder="যেমন: ঈদ সেল — ৩০% পর্যন্ত ছাড়"')}</div>
      <div class="g2">${inp('text_en', 'Small text (English)', 'maxlength="300"')}${inp('text_bn', 'ছোট লেখা (বাংলা)', 'maxlength="300"')}</div>
      <div class="g2">${inp('button_en', 'Button (English)', 'maxlength="40" placeholder="Shop now"')}${inp('button_bn', 'বাটন (বাংলা)', 'maxlength="40" placeholder="এখনই কিনুন"')}</div>
      <div class="g2"><label>Link — where the click goes<select id="linkSel">${quick.map(([v, l]) => `<option value="${esc(v)}" ${isQuick && v === (a.link || '') ? 'selected' : ''}>${esc(l)}</option>`).join('')}<option value="custom" ${!isQuick ? 'selected' : ''}>Other (type below)…</option></select></label>
        <label>Link address<input name="link" id="linkIn" maxlength="500" value="${esc(a.link || '')}" placeholder="#/p/12 or https://facebook.com/…"></label></div>
      <div class="g3"><label>Background colour<input type="color" name="bg_color" value="${esc(a.bg_color || '#a3214f')}" class="color-in"></label>
        ${inp('starts_on', 'Start showing on <small class="muted">optional</small>', 'type="date"')}${inp('ends_on', 'Stop after <small class="muted">optional</small>', 'type="date"')}</div>
      <div class="g3">${inp('sort', 'Order (smaller = first)', 'type="number" min="0"')}</div>
      <label class="check"><input type="checkbox" name="active_cb" ${a.active === 0 ? '' : 'checked'}> Ad is on</label>
      ${isEdit ? `<p class="muted sm">${a.views} views · ${a.clicks} clicks <button type="button" class="link sm" id="resetStats">reset</button></p>` : ''}
      <p class="err" id="adErr"></p>
    </div>
    <div class="m-foot">${isEdit ? '<button type="button" class="btn red-o" id="delAd">Delete</button>' : ''}<span class="grow"></span>
      <button type="button" class="btn" data-close>Cancel</button><button class="btn primary" id="saveAd">${isEdit ? 'Save' : 'Create ad'}</button></div></form>`;
  m.showModal();
  const f = $('#adf');
  $$('[data-close]', m).forEach((b) => b.addEventListener('click', () => m.close()));
  const sizeHint = () => ($('#adSize').textContent = `(best size ${PLACEMENT[f.placement.value][2]} px)`);
  f.placement.addEventListener('change', sizeHint); sizeHint();
  $('#linkSel').addEventListener('change', (e) => { if (e.target.value !== 'custom') $('#linkIn').value = e.target.value; else $('#linkIn').focus(); });
  f.image.addEventListener('change', () => { const file = f.image.files[0]; if (file) $('#adPrev').innerHTML = `<img src="${URL.createObjectURL(file)}" alt="">`; });
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(f);
    fd.delete('active_cb');
    fd.set('active', f.active_cb.checked ? '1' : '0');
    if (!f.image.files.length) fd.delete('image');
    $('#saveAd').disabled = true;
    try {
      await api('/api/admin/ads' + (isEdit ? '/' + a.id : ''), { method: isEdit ? 'PUT' : 'POST', body: fd });
      m.close(); toast(isEdit ? 'Ad saved' : 'Ad created'); ads();
    } catch (ex) { $('#adErr').textContent = ex.message; $('#saveAd').disabled = false; }
  });
  $('#resetStats')?.addEventListener('click', async () => { await api(`/api/admin/ads/${a.id}/reset-stats`, { method: 'POST' }); toast('Stats reset'); m.close(); ads(); });
  $('#delAd')?.addEventListener('click', async () => {
    if (!confirm('Delete this ad?')) return;
    await api('/api/admin/ads/' + a.id, { method: 'DELETE' }); m.close(); toast('Ad deleted'); ads();
  });
}

// =============== Reviews ===============
let reviewFilter = 'pending';
async function reviews() {
  const list = await api('/api/admin/reviews?filter=' + reviewFilter);
  view.innerHTML = `
    <div class="toolbar"><div class="tabs">${[['pending', 'Waiting'], ['approved', 'Shown on website'], ['all', 'All']].map(([k, l]) => `<button class="tab ${reviewFilter === k ? 'on' : ''}" data-rf="${k}">${l}</button>`).join('')}</div>
      <p class="muted sm">Only customers who received the product can review it. Reviews appear on the website after you approve them.</p></div>
    ${list.length ? list.map((r) => `<div class="card review">
      <div class="rv-prod">${r.product_image ? `<img src="/uploads/${esc(r.product_image)}" alt="">` : '<div class="noimg">📷</div>'}</div>
      <div class="grow"><div>${stars(r.rating)} <b>${esc(r.product_name)}</b></div>
        <p class="rv-text">${r.comment ? esc(r.comment) : '<span class="muted">(no comment)</span>'}</p>
        <div class="muted sm">${esc(r.name)} · ${esc(r.phone)} · ${esc(r.created_at)}</div></div>
      <div class="rv-act">${r.approved ? '<span class="pill green">Shown</span><button class="btn sm" data-hide="' + r.id + '">Hide</button>' : '<button class="btn sm green" data-approve="' + r.id + '">✓ Approve</button>'}
        <button class="btn sm red-o" data-del="${r.id}">Delete</button></div>
    </div>`).join('') : `<div class="card"><p class="muted">${reviewFilter === 'pending' ? 'No reviews waiting. 👍' : 'No reviews yet.'}</p></div>`}`;
  $$('[data-rf]').forEach((b) => b.addEventListener('click', () => { reviewFilter = b.dataset.rf; reviews(); }));
  const act = async (fn, msg) => { try { await fn(); toast(msg); reviews(); refreshBadge(); } catch (e) { toast(e.message, true); } };
  $$('[data-approve]').forEach((b) => b.addEventListener('click', () => act(() => api('/api/admin/reviews/' + b.dataset.approve, { method: 'PATCH', body: { approved: true } }), 'Review approved')));
  $$('[data-hide]').forEach((b) => b.addEventListener('click', () => act(() => api('/api/admin/reviews/' + b.dataset.hide, { method: 'PATCH', body: { approved: false } }), 'Review hidden')));
  $$('[data-del]').forEach((b) => b.addEventListener('click', () => confirm('Delete this review?') && act(() => api('/api/admin/reviews/' + b.dataset.del, { method: 'DELETE' }), 'Review deleted')));
}

// =============== Customers ===============
let customerSearch = '';
async function customers() {
  view.innerHTML = `
    <div class="toolbar"><p class="muted">People who created an account on your website.</p>
      <input id="cq" class="search" type="search" placeholder="Search name, phone, email…" value="${esc(customerSearch)}"></div>
    <div class="card flush" id="clist"><p class="muted pad">Loading…</p></div>`;
  let timer;
  $('#cq').addEventListener('input', (e) => { clearTimeout(timer); timer = setTimeout(() => { customerSearch = e.target.value; loadCustomers(); }, 300); });
  await loadCustomers();
}
async function loadCustomers() {
  const list = await api('/api/admin/customers?q=' + encodeURIComponent(customerSearch));
  $('#clist').innerHTML = list.length ? `<table class="tbl"><thead><tr><th>Customer</th><th>Phone</th><th>Joined</th><th>Orders</th><th>Spent</th><th>Last order</th><th></th></tr></thead><tbody>
    ${list.map((c) => `<tr>
      <td><b>${esc(c.name)}</b>${c.blocked ? ' <span class="flag red">⛔ blocked</span>' : ''}${c.email ? `<div class="muted sm">${esc(c.email)}</div>` : ''}${c.address ? `<div class="muted sm">📍 ${esc(c.address)}</div>` : ''}</td>
      <td><a href="tel:${esc(c.phone)}">${esc(c.phone)}</a><div><a href="${waLink(c.phone)}" target="_blank" rel="noopener" class="link sm">WhatsApp</a></div></td>
      <td class="muted sm">${esc(c.created_at.slice(0, 10))}</td>
      <td>${c.order_count ? `<a href="#orders" class="link" data-phone="${esc(c.phone)}">${c.order_count}</a>` : 0}</td>
      <td><b>${money(c.total_spent)}</b></td>
      <td class="muted sm">${c.last_order ? esc(c.last_order.slice(0, 10)) : '—'}</td>
      <td class="right"><button class="btn sm" data-reset="${c.id}" data-name="${esc(c.name)}">Reset password</button>
        ${c.blocked ? `<button class="btn sm" data-unblock="${esc(c.phone)}">Unblock</button>` : `<button class="btn sm red-o" data-block="${esc(c.phone)}">Block</button>`}</td></tr>`).join('')}
  </tbody></table>` : '<p class="muted pad">No customer accounts yet. Customers can create one on the website (top-right person icon).</p>';
  $$('[data-phone]').forEach((a) => a.addEventListener('click', () => { orderFilter = 'all'; orderSearch = a.dataset.phone; orderFrom = orderTo = ''; }));
  $$('[data-reset]').forEach((b) => b.addEventListener('click', async () => {
    const pw = prompt(`New password for ${b.dataset.name} (at least 6 characters).\nTell the customer this password so they can log in.`);
    if (pw === null) return;
    try { await api(`/api/admin/customers/${b.dataset.reset}/password`, { method: 'POST', body: { password: pw } }); toast('Password changed. The customer can log in with it now.'); } catch (e) { toast(e.message, true); }
  }));
  $$('[data-block]').forEach((b) => b.addEventListener('click', async () => {
    const reason = prompt(`Block ${b.dataset.block}? They will not be able to order on the website.\nReason (only you see this):`);
    if (reason === null) return;
    await api('/api/admin/blocked', { method: 'POST', body: { phone: b.dataset.block, reason } }); toast('Number blocked'); loadCustomers();
  }));
  $$('[data-unblock]').forEach((b) => b.addEventListener('click', async () => {
    await api('/api/admin/blocked/' + b.dataset.unblock, { method: 'DELETE' }); toast('Number unblocked'); loadCustomers();
  }));
}

// =============== Branding ===============
const PRESETS = ['#2f6a6b', '#a3214f','#c2185b', '#d84315', '#b8860b', '#2e7d32', '#00796b', '#1565c0', '#4527a0', '#37474f', '#111111'];
async function branding() {
  const s = await api('/api/admin/settings');
  const inp = (k, label, extra = '') => `<label>${label}<input name="${k}" value="${esc(s[k])}" ${extra}></label>`;
  const imgBox = (kind, file, label, hint) => `
    <div class="brand-img">
      <div class="brand-prev ${kind}">${file ? `<img src="/uploads/${esc(file)}" alt="">` : `<span>${kind === 'logo' ? 'No logo' : 'No banner — the home page shows your product photos instead'}</span>`}</div>
      <div><b>${label}</b><p class="muted sm">${hint}</p>
        <label class="btn sm">${file ? 'Change' : 'Upload'}<input type="file" accept="image/png,image/jpeg,image/webp" data-upload="${kind}" hidden></label>
        ${file ? `<button type="button" class="btn sm red-o" data-remove="${kind}">Remove</button>` : ''}</div>
    </div>`;
  view.innerHTML = `
    <div class="settings">
      <section class="card"><h2>🖼️ Logo & banner</h2>
        ${imgBox('logo', s.logo, 'Shop logo', 'Shown at the top of the website and as the browser tab icon. PNG with a transparent background looks best.')}
        ${imgBox('hero', s.hero_image, 'Home page background photo', 'Shown behind the headline on the home page (with a slow zoom), and while the video loads. Use a wide photo, e.g. 1920 × 1080.')}
        <div class="brand-img">
          <div class="brand-prev hero">${s.hero_video
            ? `<video src="/uploads/${esc(s.hero_video)}" muted loop autoplay playsinline></video>`
            : s.hero_youtube
              ? `<img src="https://i.ytimg.com/vi/${esc(s.hero_youtube)}/hqdefault.jpg" alt=""><span class="yt-badge">▶ YouTube</span>`
              : '<span>No video — the home page uses the photo, or an animated colour background</span>'}</div>
          <div class="grow"><b>🎬 Home page background video</b><p class="muted sm">A short, silent clip that plays in a loop behind the headline — e.g. your products, your workshop, fabric moving.
            MP4, up to 24 MB. 10–20 seconds and 1280–1920 px wide is ideal. Phones with "reduce motion" see the photo instead.</p>
            <label class="btn sm">${s.hero_video ? 'Change video' : 'Upload video'}<input type="file" accept="video/mp4,video/webm" id="videoIn" hidden></label>
            ${s.hero_video ? '<button type="button" class="btn sm red-o" data-remove="video">Remove</button>' : ''}
            <p class="muted sm" id="videoMsg"></p>
            <div class="yt-box">
              <label for="ytIn" class="yt-label">…or use a YouTube video</label>
              <div class="yt-row">
                <input id="ytIn" type="url" inputmode="url" placeholder="https://www.youtube.com/watch?v=…" value="${s.hero_youtube ? `https://www.youtube.com/watch?v=${esc(s.hero_youtube)}` : ''}">
                <button type="button" class="btn sm primary" id="ytSave">Save link</button>
                ${s.hero_youtube ? '<button type="button" class="btn sm red-o" id="ytRemove">Remove</button>' : ''}
              </div>
              <p class="muted sm">A wide (landscape) video works best. It plays silently with no YouTube buttons.${s.hero_video ? ' <b>Your uploaded video is used first</b>: remove it to show the YouTube one.' : ''}</p>
            </div></div>
        </div>
      </section>

      <form id="bf">
        <section class="card"><h2>🎨 Brand colour</h2>
          <p class="muted sm">Buttons, prices, links and highlights on the website use this colour.</p>
          <div class="color-row">
            <input type="color" id="colorPick" value="${esc(s.brand_color || '#a3214f')}" aria-label="Pick colour">
            <input name="brand_color" id="colorHex" value="${esc(s.brand_color || '#a3214f')}" maxlength="7" class="hex">
            <div class="swatches">${PRESETS.map((c) => `<button type="button" class="sw" data-c="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div>
          </div>
          <div class="preview-box">
            <span class="pv-btn">Shop now →</span><span class="pv-price">৳1,250</span><span class="pv-pill">-20%</span><span class="pv-chip">Clothes</span>
          </div>
        </section>

        <section class="card"><h2>🏠 Home page text</h2>
          <p class="muted sm">Leave empty to use “Welcome to (shop name)” and your tagline.</p>
          <div class="g2">${inp('hero_title_en', 'Big headline (English)', 'maxlength="90" placeholder="e.g. Eid collection is here"')}${inp('hero_title_bn', 'বড় শিরোনাম (বাংলা)', 'maxlength="90" placeholder="যেমন: ঈদ কালেকশন চলে এসেছে"')}</div>
          <div class="g2">${inp('hero_subtitle_en', 'Small text under it (English)', 'maxlength="200"')}${inp('hero_subtitle_bn', 'নিচের ছোট লেখা (বাংলা)', 'maxlength="200"')}</div>
        </section>

        <section class="card"><h2>📢 Announcement bar</h2>
          <p class="muted sm">A thin strip at the very top of every page. Leave empty to hide it.</p>
          <div class="g2">${inp('announcement_en', 'Announcement (English)', 'maxlength="140" placeholder="e.g. Use code EID10 for 10% off!"')}${inp('announcement_bn', 'ঘোষণা (বাংলা)', 'maxlength="140" placeholder="যেমন: EID10 কোডে ১০% ছাড়!"')}</div>
        </section>
        <div class="sticky-save"><p class="err" id="bErr"></p><a href="/" target="_blank" rel="noopener" class="btn">👁 View website</a><button class="btn primary">Save branding</button></div>
      </form>
    </div>`;

  // the chosen colour gets a ring + tick on its swatch
  const markSwatch = (c) => $$('.sw').forEach((b) => {
    const on = b.dataset.c.toLowerCase() === String(c).toLowerCase();
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  });
  const setColor = (c) => { $('#colorPick').value = c; $('#colorHex').value = c; applyBrand(c); markSwatch(c); };
  $('#colorPick').addEventListener('input', (e) => setColor(e.target.value));
  $('#colorHex').addEventListener('input', (e) => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) setColor(e.target.value); });
  $$('.sw').forEach((b) => b.addEventListener('click', () => setColor(b.dataset.c)));
  markSwatch(s.brand_color || '#a3214f');

  const saveYoutube = async (value) => {
    try {
      await api('/api/admin/settings', { method: 'PUT', body: { hero_youtube: value } });
      toast(value ? 'YouTube video saved' : 'YouTube video removed');
      branding();
    } catch (ex) { toast(ex.message, true); }
  };
  $('#ytSave').addEventListener('click', () => {
    const v = $('#ytIn').value.trim();
    if (!v) { toast('Paste a YouTube link first', true); return; }
    saveYoutube(v);
  });
  $('#ytIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('#ytSave').click(); } });
  $('#ytRemove')?.addEventListener('click', () => { if (confirm('Remove the YouTube video?')) saveYoutube(''); });

  $$('[data-upload]').forEach((inpEl) => inpEl.addEventListener('change', async () => {
    const file = inpEl.files[0];
    if (!file) return;
    const fd = new FormData();
    fd.set('image', file);
    try { await api('/api/admin/branding/' + inpEl.dataset.upload, { method: 'POST', body: fd }); toast('Image uploaded'); loadBrand(); branding(); } catch (e) { toast(e.message, true); }
  }));
  $('#videoIn').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 24 * 1024 * 1024) { toast('Video is too large (max 24 MB)', true); return; }
    const fd = new FormData();
    fd.set('video', file);
    $('#videoMsg').textContent = '⏳ Uploading… please wait';
    try { await api('/api/admin/branding/video', { method: 'POST', body: fd }); toast('Video uploaded'); branding(); } catch (ex) { $('#videoMsg').textContent = ''; toast(ex.message, true); }
  });
  $$('[data-remove]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm(b.dataset.remove === 'video' ? 'Remove the background video?' : 'Remove this image?')) return;
    await api('/api/admin/branding/' + b.dataset.remove, { method: 'DELETE' });
    toast('Image removed'); loadBrand(); branding();
  }));
  $('#bf').addEventListener('submit', async (e) => {
    e.preventDefault();
    try { await api('/api/admin/settings', { method: 'PUT', body: Object.fromEntries(new FormData(e.target)) }); $('#bErr').textContent = ''; toast('Branding saved'); loadBrand(); } catch (ex) { $('#bErr').textContent = ex.message; }
  });
}

// =============== Settings ===============
const SOCIAL_FIELDS = [
  ['facebook_url', 'Facebook', 'facebook.com/yourpage'],
  ['instagram_url', 'Instagram', 'instagram.com/yourname'],
  ['youtube_url', 'YouTube', 'youtube.com/@yourchannel'],
  ['tiktok_url', 'TikTok', 'tiktok.com/@yourname'],
  ['pinterest_url', 'Pinterest', 'pinterest.com/yourname'],
  ['threads_url', 'Threads', 'threads.net/@yourname'],
  ['x_url', 'X (Twitter)', 'x.com/yourname'],
];
const SOCIAL_ICON = {
  facebook_url: '<i class="soc" style="background:#1877f2">f</i>',
  instagram_url: '<i class="soc" style="background:linear-gradient(45deg,#f9a825,#e1306c,#833ab4)">◎</i>',
  youtube_url: '<i class="soc" style="background:#ff0000">▶</i>',
  tiktok_url: '<i class="soc" style="background:#111">♪</i>',
  pinterest_url: '<i class="soc" style="background:#e60023">P</i>',
  threads_url: '<i class="soc" style="background:#111">@</i>',
  x_url: '<i class="soc" style="background:#111">𝕏</i>',
};
async function settings() {
  const [s, blocked] = await Promise.all([api('/api/admin/settings'), api('/api/admin/blocked')]);
  const inp = (k, label, extra = '') => `<label>${label}<input name="${k}" value="${esc(s[k])}" ${extra}></label>`;
  view.innerHTML = `
    <form id="sf" class="settings">
      <section class="card"><h2>Shop details</h2>
        <div class="g2">${inp('shop_name_en', 'Shop name (English)', 'maxlength="60"')}${inp('shop_name_bn', 'দোকানের নাম (বাংলা)', 'maxlength="60"')}</div>
        <div class="g2">${inp('tagline_en', 'Tagline (English)')}${inp('tagline_bn', 'ট্যাগলাইন (বাংলা)')}</div>
        <div class="g2">${inp('contact_phone', 'Contact phone (shown on website)')}${inp('whatsapp_number', 'WhatsApp number', 'placeholder="01XXXXXXXXX" inputmode="tel"')}</div>
        <p class="muted sm">With a WhatsApp number, a green chat button appears on every page of the website.</p>
        ${inp('contact_address', 'Shop address (optional)')}
      </section>

      <section class="card"><h2>📣 Social media</h2>
        <p class="muted sm">Paste the link of each page you have. Its icon appears in the website footer and on the home page. Leave a box empty to hide that icon.</p>
        <div class="social-grid">${SOCIAL_FIELDS.map(([k, name, ph]) => `<label><span class="soc-label">${SOCIAL_ICON[k]} ${name}</span>
          <input name="${k}" value="${esc(s[k])}" placeholder="${ph}" inputmode="url" autocomplete="off" spellcheck="false"></label>`).join('')}</div>
      </section>

      <section class="card"><h2><span class="bk">bKash</span> payment</h2>
        <label class="check"><input type="checkbox" name="bkash_enabled" ${s.bkash_enabled === '1' ? 'checked' : ''}> Accept bKash payments</label>
        <div class="g2">${inp('bkash_number', 'Your bKash number', 'placeholder="01XXXXXXXXX" inputmode="tel"')}
          <label>Account type<select name="bkash_type">
            <option value="send_money" ${s.bkash_type === 'send_money' ? 'selected' : ''}>Personal — customers use “Send Money”</option>
            <option value="payment" ${s.bkash_type === 'payment' ? 'selected' : ''}>Merchant — customers use “Payment”</option>
          </select></label></div>
        <p class="muted sm">bKash only shows on the website when this is ticked AND a number is filled in.</p>
      </section>

      <section class="card"><h2>💵 Cash on delivery</h2>
        <label class="check"><input type="checkbox" name="cod_enabled" ${s.cod_enabled === '1' ? 'checked' : ''}> Accept cash on delivery</label>
      </section>

      <section class="card"><h2>🚚 Delivery charges</h2>
        <div class="g3">${inp('area_inside_en', 'Area 1 name (English)')}${inp('area_inside_bn', 'এলাকা ১ (বাংলা)')}${inp('delivery_inside', 'Area 1 charge (৳)', 'type="number" min="0"')}</div>
        <div class="g3">${inp('area_outside_en', 'Area 2 name (English)')}${inp('area_outside_bn', 'এলাকা ২ (বাংলা)')}${inp('delivery_outside', 'Area 2 charge (৳)', 'type="number" min="0"')}</div>
        <div class="g3">${inp('free_delivery_min', 'Free delivery from (৳)', 'type="number" min="0" placeholder="0"')}</div>
        <p class="muted sm">Orders whose products cost at least this much get free delivery. 0 = no free delivery. Customers see a "add ৳X more for free delivery" bar in their cart.</p>
      </section>
      <div class="sticky-save"><p class="err" id="sErr"></p><button class="btn primary">Save settings</button></div>
    </form>

    <section class="card settings-narrow"><h2>⛔ Blocked phone numbers</h2>
      <p class="muted sm">Numbers that sent fake orders or keep refusing parcels. They can't place orders on the website (they see "please call us").</p>
      <form id="blf" class="inline-form"><input name="phone" placeholder="01XXXXXXXXX" inputmode="tel" required><input name="reason" placeholder="Reason (optional)" maxlength="200"><button class="btn">Block</button></form>
      ${blocked.length ? `<ul class="plain">${blocked.map((b) => `<li><span><b>${esc(b.phone)}</b> <span class="muted sm">${esc(b.reason)} · ${esc(b.created_at.slice(0, 10))}</span></span><button class="btn sm" data-unblock="${esc(b.phone)}">Unblock</button></li>`).join('')}</ul>` : '<p class="muted">No blocked numbers.</p>'}
    </section>

    <form id="pwf" class="card settings-narrow"><h2>🔒 Change password</h2>
      <div class="g3"><label>Current password<input name="current" type="password" autocomplete="current-password" required></label>
      <label>New password<input name="password" type="password" autocomplete="new-password" minlength="8" required></label>
      <label>New password again<input name="confirm" type="password" autocomplete="new-password" required></label></div>
      <p class="err" id="pwErr"></p><button class="btn">Change password</button>
    </form>

    <section class="card settings-narrow"><h2>💾 Backup</h2>
      <p class="muted">Your shop lives on Cloudflare and saves a backup automatically every night (the last 7 days are kept). You can also download one now and keep it on a USB drive or Google Drive.</p>
      <a class="btn" href="/api/admin/backup">⬇ Download backup now</a>
    </section>`;

  $('#sf').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const body = Object.fromEntries(new FormData(f));
    body.bkash_enabled = f.bkash_enabled.checked ? '1' : '0';
    body.cod_enabled = f.cod_enabled.checked ? '1' : '0';
    try { await api('/api/admin/settings', { method: 'PUT', body }); $('#sErr').textContent = ''; toast('Settings saved'); settings(); } catch (ex) { $('#sErr').textContent = ex.message; }
  });
  $('#blf').addEventListener('submit', async (e) => {
    e.preventDefault();
    try { await api('/api/admin/blocked', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) }); toast('Number blocked'); settings(); } catch (ex) { toast(ex.message, true); }
  });
  $$('[data-unblock]').forEach((b) => b.addEventListener('click', async () => { await api('/api/admin/blocked/' + b.dataset.unblock, { method: 'DELETE' }); toast('Number unblocked'); settings(); }));
  $('#pwf').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    if (f.password.value !== f.confirm.value) { $('#pwErr').textContent = 'New passwords do not match'; return; }
    try { await api('/api/admin/password', { method: 'POST', body: { current: f.current.value, password: f.password.value } }); f.reset(); $('#pwErr').textContent = ''; toast('Password changed'); } catch (ex) { $('#pwErr').textContent = ex.message; }
  });
}

// =============== Start ===============
(async function start() {
  try {
    enter(await api('/api/admin/me', { quiet: true }));
  } catch {
    const s = await api('/api/admin/setup-needed', { quiet: true }).catch(() => ({ needed: false }));
    showAuth(s.needed, s.local);
  }
})();
