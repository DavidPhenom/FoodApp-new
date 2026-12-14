/* Makes the phone's Back button (Android Back, iPhone swipe-back, browser Back) close the top screen or sheet instead of leaving the app.
   Each open screen or sheet is a "layer". Opening one adds a browser history entry numbered with its depth. When the person presses Back,
   the browser reports the depth it landed on; any layer above that depth is closed. Closing a layer from the screen itself leaves its
   history entry behind as a spare, and spare entries are skipped on the way back, so the person never sees them. */
const layers = [];
let ready = false;
const hist = () => { try { return typeof window !== 'undefined' && window.history && typeof window.history.pushState === 'function' ? window.history : null; } catch (e) { return null; } };
function onPop(e) {
  const d = e.state && typeof e.state.fvd === 'number' ? e.state.fvd : 0;
  if (d > 0 && d >= layers.length) { try { hist().back(); } catch (x) { /* nothing to skip */ } return; }   // a spare entry: keep going back
  while (layers.length > d) { const l = layers.pop(); try { l.close(); } catch (x) { /* the screen is already gone */ } }
}
function start() {
  if (ready) return; const h = hist(); if (!h) return; ready = true;
  try { h.replaceState({ ...(h.state || {}), fvd: 0 }, ''); window.addEventListener('popstate', onPop); } catch (e) { ready = false; }
}
/* open a layer; close() runs when the person presses Back. Returns a handle for drop(). */
export function pushLayer(close) {
  const l = { close }; layers.push(l); start();
  const h = hist(); if (h && ready) { try { h.pushState({ fvd: layers.length }, ''); } catch (e) { /* not allowed here (sandboxed frame): Back simply leaves, as before */ } }
  return l;
}
/* the layer was closed from the screen itself */
export function dropLayer(l) { const i = layers.lastIndexOf(l); if (i >= 0) layers.splice(i, 1); }
export function clearLayers() { layers.length = 0; }
export const layerCount = () => layers.length;
