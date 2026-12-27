'use strict';
// Turns one brand colour into a full set of matching shades and applies it to the page.
(function () {
  const hexToRgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const mix = (rgb, to, amt) => rgb.map((c, i) => Math.round(c + (to[i] - c) * amt));
  const toHex = (rgb) => '#' + rgb.map((c) => c.toString(16).padStart(2, '0')).join('');
  window.applyBrand = function (hex) {
    if (!/^#[0-9a-f]{6}$/i.test(hex || '')) hex = '#a3214f';
    const rgb = hexToRgb(hex);
    const s = document.documentElement.style;
    const lum = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
    s.setProperty('--accent', hex);
    s.setProperty('--accent-dark', toHex(mix(rgb, [0, 0, 0], 0.28)));
    s.setProperty('--accent-deep', toHex(mix(rgb, [0, 0, 0], 0.5)));
    s.setProperty('--accent-soft', toHex(mix(rgb, [255, 255, 255], 0.91)));
    s.setProperty('--accent-tint', toHex(mix(rgb, [255, 255, 255], 0.75)));
    s.setProperty('--accent-rgb', rgb.join(','));
    s.setProperty('--on-accent', lum > 0.68 ? '#1f1a17' : '#ffffff');
    return hex;
  };
  // favicon: the logo if there is one, otherwise a coloured letter
  window.setFavicon = function (logo, letter, hex) {
    let link = document.querySelector('link[rel=icon]');
    if (!link) { link = document.createElement('link'); link.rel = 'icon'; document.head.appendChild(link); }
    if (logo) { link.href = '/uploads/' + logo; return; }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="${hex}"/><text x="32" y="44" font-size="34" font-family="Arial" font-weight="700" fill="#fff" text-anchor="middle">${String(letter || 'S').replace(/[<&>"]/g, '')}</text></svg>`;
    link.href = 'data:image/svg+xml,' + encodeURIComponent(svg);
  };
})();
