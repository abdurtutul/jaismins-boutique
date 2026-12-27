// Password hashing that fits the Cloudflare Workers free plan (10 ms CPU per request).
// New hashes: PBKDF2-SHA256, 20,000 rounds, random 16-byte salt  ->  "pbkdf2$20000$<salt hex>$<hash hex>"  (~4 ms)
// Old hashes from the PC version ("<salt hex>:<hash hex>", scrypt) are still accepted once and then replaced.
// Used by the Worker and by the scripts in /scripts (Node has the same Web Crypto API).
import { scryptSync, timingSafeEqual } from 'node:crypto';

const ROUNDS = 20000;
const enc = new TextEncoder();
const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (h) => new Uint8Array((h.match(/../g) || []).map((x) => parseInt(x, 16)));

async function pbkdf2(password, salt, rounds) {
  const key = await crypto.subtle.importKey('raw', enc.encode(String(password)), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, key, 256));
}

function sameBytes(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${ROUNDS}$${toHex(salt)}$${toHex(await pbkdf2(password, salt, ROUNDS))}`;
}

// -> { ok, upgrade }  (upgrade = true when the stored hash is the old kind and should be replaced)
export async function verifyPassword(password, stored) {
  const s = String(stored || '');
  if (s.startsWith('pbkdf2$')) {
    const [, rounds, salt, hash] = s.split('$');
    const n = Number(rounds);
    if (!n || !salt || !hash) return { ok: false, upgrade: false };
    return { ok: sameBytes(await pbkdf2(password, fromHex(salt), n), fromHex(hash)), upgrade: n !== ROUNDS };
  }
  const [salt, hash] = s.split(':');
  if (!salt || !hash) return { ok: false, upgrade: false };
  const got = scryptSync(String(password), Buffer.from(salt, 'hex'), 64);
  const want = Buffer.from(hash, 'hex');
  return { ok: want.length === got.length && timingSafeEqual(want, got), upgrade: true };
}
