/* Tells the server when a screen crashes or a script fails on a real phone, so problems are seen before customers complain.
   Sends no personal data: the message and the top of the stack only, with emails and long numbers removed. At most 5 reports per visit, and the same problem is sent once. */
import { configuredApi } from './config';
const sent = new Set(); let count = 0, role = '', screen = '', linked = () => '';
/* the server the person is signed in to (set once by the app) */
export const reportBase = fn => { linked = fn; };
export const reportContext = (r, s) => { role = r || role; screen = s || screen; };
const clean = (t, n) => String(t == null ? '' : t).replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]').replace(/\d{6,}/g, '[number]').slice(0, n);
export function reportError(kind, err) {
  try {
    if (count >= 5) return;
    let base = configuredApi() || linked(); if (!base) return;                       // no server set up: nothing to tell
    const m = clean(err && (err.message || err.reason && err.reason.message || err), 200), st = clean(err && err.stack ? String(err.stack).split('\n').slice(0, 4).join(' | ') : '', 400);
    const key = kind + '|' + m; if (!m || sent.has(key)) return; sent.add(key); count++;
    const body = JSON.stringify({ k: kind, m, st, sc: clean(screen, 40), r: clean(role, 20), v: clean((window.FV_CONFIG && window.FV_CONFIG.version) || '', 20) });
    const url = base.replace(/\/+$/, '') + '/client-error';
    if (navigator.sendBeacon) { try { if (navigator.sendBeacon(url, new Blob([body], { type: 'text/plain' }))) return; } catch (e) { /* fall through */ } }
    fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body, keepalive: true }).catch(() => {});
  } catch (e) { /* reporting must never cause a problem of its own */ }
}
export function startReporting() {
  if (typeof window === 'undefined' || window.__fvReporting) return; window.__fvReporting = true;
  window.addEventListener('error', e => reportError('error', e && (e.error || e.message)));
  window.addEventListener('unhandledrejection', e => reportError('promise', e && e.reason));
}
