import { CLIP_KEYS } from '../assets/voicekeys';

/* The audio itself (about 480 KB) is fetched the first time a clip is played, and warmed up when the phone is idle. */
let CLIPS = null, loading = null;
export const warmClips = () => (CLIPS ? Promise.resolve(CLIPS) : (loading = loading || import('../assets/voiceclips').then(m => (CLIPS = m.CLIPS)).catch(e => { loading = null; throw e; })));

/* Plays a recorded studio-quality clip. Resolves true when it finished, false when it could not play (blocked, missing). */
let cur = null;
export const hasClip = (gender, key) => !!(CLIP_KEYS[gender] && CLIP_KEYS[gender].includes(key));
export function stopClip() { try { if (cur) { cur.pause(); cur = null; } } catch (e) { /* nothing */ } }
export function playClip(gender, key, volume = 1) {
  const g = gender === 'male' ? 'male' : 'female'; if (!hasClip(g, key) || typeof Audio === 'undefined') return Promise.resolve(false);
  return warmClips().then(all => new Promise(done => { const src = all[g][key];
    try { stopClip(); const a = new Audio(src); a.volume = Math.max(0, Math.min(1, volume)); cur = a; a.onended = () => { if (cur === a) cur = null; done(true); }; a.onerror = () => done(false);
      const p = a.play(); if (p && p.catch) p.catch(() => done(false)); } catch (e) { done(false); }
  })).catch(() => false);
}
