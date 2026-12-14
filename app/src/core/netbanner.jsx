import React, { useEffect, useState } from 'react';
import { A, useSel } from '../store';
import { Ic } from './icons';

/* Shown only when the app talks to a server and the phone has lost its connection. */
export function NetBanner() {
  const [on, setOn] = useState(() => typeof navigator === 'undefined' || navigator.onLine !== false);
  useEffect(() => { const u = () => setOn(true), d = () => setOn(false); window.addEventListener('online', u); window.addEventListener('offline', d); return () => { window.removeEventListener('online', u); window.removeEventListener('offline', d); }; }, []);
  const srvOn = useSel(s => !!(s.srv && s.srv.on)); let live = srvOn; try { live = live || !!A.acct.on(); } catch (e) { /* demo */ }
  if (on || !live) return null;
  return <div role="status" data-testid="net-banner" style={{ position: 'absolute', left: 12, right: 12, top: 46, zIndex: 55, display: 'flex', gap: 8, alignItems: 'center', padding: '10px 12px', borderRadius: 14, background: '#7A3E06', color: '#fff', fontSize: 14, lineHeight: 1.3, boxShadow: '0 6px 18px rgba(0,0,0,.2)' }}><Ic n="alert" s={18} /><span>You are offline. What you see may be out of date, and new orders or changes will not go through until you reconnect.</span></div>;
}
