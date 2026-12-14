/* Unguessable random text for tokens, device ids and temporary passwords (Math.random is predictable, so it is not used for these). */
const AL = 'abcdefghjkmnpqrstuvwxyz23456789';
export function rid(n = 12, alphabet = AL) {
  const out = []; const c = typeof crypto !== 'undefined' && crypto.getRandomValues ? crypto : null;
  if (!c) throw new Error('This browser cannot make a secure random value.');
  const buf = new Uint32Array(n); c.getRandomValues(buf);
  for (let i = 0; i < n; i++) out.push(alphabet[buf[i] % alphabet.length]);
  return out.join('');
}
