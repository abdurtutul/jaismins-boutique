// Jaismin's Boutique on Cloudflare Workers.
// The website files (public/) are served by Cloudflare itself, so the page opens even when the shop PC is off.
// /api/* (orders, products, admin) and /uploads/* (photos) go to the shop PC, through its tunnel.
// The PC's current tunnel address is kept in KV under the key "tunnel"; go-online.ps1 updates it on every start.
// When the PC is off, products, photos and settings come from the copy in KV ("snapshot", "up:<file>")
// that cloudflare/sync-snapshot.mjs keeps up to date, so visitors still see the whole shop.

let cache = { url: null, at: 0 };
let snapCache = { data: null, at: 0 };

async function tunnelUrl(env) {
  if (cache.url && Date.now() - cache.at < 15000) return cache.url;
  cache = { url: await env.SHOP.get('tunnel', { cacheTtl: 30 }), at: Date.now() };
  return cache.url;
}

async function snapshot(env) {
  if (snapCache.data && Date.now() - snapCache.at < 60000) return snapCache.data;
  const data = await env.SHOP.get('snapshot', { type: 'json', cacheTtl: 60 });
  snapCache = { data, at: Date.now() };
  return data;
}

const json = (body, status = 200, extra = {}) => new Response(JSON.stringify(body), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra },
});

function offlineMessage(s) {
  const phone = s?.settings?.whatsapp_number || s?.settings?.contact_phone || '';
  const en = 'Online ordering is paused right now.' + (phone ? ` Please order on WhatsApp/phone: ${phone}` : ' Please try again a little later.');
  const bn = 'এই মুহূর্তে অনলাইন অর্ডার বন্ধ আছে।' + (phone ? ` WhatsApp/ফোনে অর্ডার করুন: ${phone}` : ' একটু পরে আবার চেষ্টা করুন।');
  return `${en} / ${bn}`;
}

// Same filters and sorting as GET /api/products on the shop server.
function filterProducts(s, q) {
  let list = s.products.slice();
  const num = (k) => { const v = q.get(k); return v !== null && v !== '' && !isNaN(v) ? Number(v) : null; };
  if (q.get('category')) list = list.filter((p) => p.category_slug === q.get('category'));
  if (num('category_id') !== null) list = list.filter((p) => p.category_id === num('category_id'));
  if (num('exclude') !== null) list = list.filter((p) => p.id !== num('exclude'));
  if (q.get('featured') === '1') list = list.filter((p) => p.featured);
  if (q.get('sale') === '1') list = list.filter((p) => p.old_price > p.price);
  if (q.get('instock') === '1') list = list.filter((p) => p.stock > 0);
  if (num('min') !== null) list = list.filter((p) => p.price >= num('min'));
  if (num('max') !== null) list = list.filter((p) => p.price <= num('max'));
  if (q.get('q')) {
    const term = q.get('q').toLowerCase().slice(0, 100);
    list = list.filter((p) => [p.name_en, p.name_bn, p.desc_en, p.desc_bn].some((t) => (t || '').toLowerCase().includes(term)));
  }
  if (q.get('ids')) {
    const ids = new Set(q.get('ids').split(',').map(Number).filter(Boolean).slice(0, 100));
    list = list.filter((p) => ids.has(p.id));
  }
  const pop = new Map((s.popular_ids || []).map((id, i) => [id, i]));
  const cmp = {
    price_asc: (a, b) => a.price - b.price,
    price_desc: (a, b) => b.price - a.price,
    new: (a, b) => b.id - a.id,
    popular: (a, b) => (pop.get(a.id) ?? 1e9) - (pop.get(b.id) ?? 1e9),
    rating: (a, b) => (a.rating == null) - (b.rating == null) || (b.rating || 0) - (a.rating || 0) || b.review_count - a.review_count,
  }[q.get('sort')] || ((a, b) => (b.featured || 0) - (a.featured || 0) || b.id - a.id);
  list.sort((a, b) => (b.stock > 0) - (a.stock > 0) || cmp(a, b));
  const limit = num('limit');
  return limit && limit > 0 ? list.slice(0, Math.min(limit, 100)) : list;
}

// Answers a request from the cloud copy while the shop PC is off.
async function fromCopy(request, url, env) {
  const p = url.pathname;
  if (p.startsWith('/uploads/')) {
    const name = decodeURIComponent(p.slice(9));
    const { value, metadata } = await env.SHOP.getWithMetadata('up:' + name, { type: 'arrayBuffer', cacheTtl: 3600 });
    if (!value) return new Response('Not found', { status: 404 });
    return new Response(value, { headers: { 'Content-Type': metadata?.type || 'application/octet-stream', 'Cache-Control': 'public, max-age=86400' } });
  }
  const s = await snapshot(env);
  const off = { error: offlineMessage(s) };
  if (!s) return json(off, 503);
  if (request.method !== 'GET') return json(off, 503);
  if (p === '/api/settings') return json({ ...s.settings, offline: true, offline_message: offlineMessage(s) });
  if (p === '/api/categories') return json(s.categories);
  if (p === '/api/products') return json(filterProducts(s, url.searchParams));
  if (p === '/api/ads') return json(s.ads);
  if (p === '/api/reviews/top') return json(s.reviews_top);
  if (p === '/api/account/me') return json({ customer: null });
  const m = p.match(/^\/api\/products\/(\d+)$/);
  if (m) {
    const d = s.details?.[m[1]];
    return d ? json({ ...d, can_review: false, my_review: null }) : json({ error: 'Product not found' }, 404);
  }
  return json(off, 503);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/') && !url.pathname.startsWith('/uploads/')) return env.ASSETS.fetch(request);

    const base = await tunnelUrl(env);
    if (!base) return fromCopy(request, url, env);

    const headers = new Headers(request.headers);
    headers.delete('Host');
    // the shop server trusts this visitor IP only together with the secret key (for the order limit and login lock)
    headers.set('X-Shop-Proxy', env.SHOP_PROXY_KEY || '');
    headers.set('X-Shop-Client-IP', request.headers.get('CF-Connecting-IP') || '');

    // keep the body so the request can still be answered from the copy if the PC does not respond
    const hasBody = !(request.method === 'GET' || request.method === 'HEAD');
    try {
      const res = await fetch(base + url.pathname + url.search, {
        method: request.method,
        headers,
        body: hasBody ? request.body : undefined,
        redirect: 'manual',
        signal: AbortSignal.timeout(hasBody ? 30000 : 8000),
      });
      // tunnel gone (PC off, window closed, or the tunnel was replaced a moment ago)
      // (the shop server always answers /api errors with JSON, so a non-JSON error page means the PC is not there)
      if ((res.status >= 500 || res.status === 404) && !(res.headers.get('Content-Type') || '').includes('application/json')) {
        cache.at = 0;
        return fromCopy(request, url, env);
      }
      const loc = res.headers.get('Location');
      if (loc && loc.startsWith(base)) {
        const out = new Response(res.body, res);
        out.headers.set('Location', loc.slice(base.length) || '/');
        return out;
      }
      return res;
    } catch {
      cache.at = 0;
      return fromCopy(request, url, env);
    }
  },
};
