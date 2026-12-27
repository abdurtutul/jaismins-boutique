// Jaismin's Boutique on Cloudflare Workers.
// The website files (public/) are served by Cloudflare itself, so the page opens even when the shop PC is off.
// Only /api/* (orders, products, admin) and /uploads/* (photos) go to the shop PC, through its tunnel.
// The PC's current tunnel address is kept in KV under the key "tunnel"; go-online.ps1 updates it on every start.

const OFFLINE = JSON.stringify({ error: 'Shop is offline. Please try again later. / দোকানটি এখন বন্ধ আছে।' });
let cache = { url: null, at: 0 };

async function tunnelUrl(env) {
  if (cache.url && Date.now() - cache.at < 15000) return cache.url;
  cache = { url: await env.SHOP.get('tunnel', { cacheTtl: 30 }), at: Date.now() };
  return cache.url;
}

function offline() {
  return new Response(OFFLINE, { status: 503, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/') && !url.pathname.startsWith('/uploads/')) return env.ASSETS.fetch(request);

    const base = await tunnelUrl(env);
    if (!base) return offline();

    const headers = new Headers(request.headers);
    headers.delete('Host');
    // the shop server trusts this visitor IP only together with the secret key (for the order limit and login lock)
    headers.set('X-Shop-Proxy', env.SHOP_PROXY_KEY || '');
    headers.set('X-Shop-Client-IP', request.headers.get('CF-Connecting-IP') || '');

    try {
      const res = await fetch(base + url.pathname + url.search, {
        method: request.method,
        headers,
        body: request.method === 'GET' || request.method === 'HEAD' ? undefined : request.body,
        redirect: 'manual',
      });
      // tunnel gone (PC off, window closed, or the tunnel was replaced a moment ago)
      if ([502, 503, 504, 530].includes(res.status) && !(res.headers.get('Content-Type') || '').includes('application/json')) {
        cache.at = 0;
        return offline();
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
      return offline();
    }
  },
};
