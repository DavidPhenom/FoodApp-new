import React, { createContext, useContext, useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { pushLayer, dropLayer } from './backstack';

const Ctx = createContext(null);
export const useNav = () => useContext(Ctx);

/* A small stack router. Every screen is addressed by id plus params, so notifications and
   other screens can deep-link with nav.go('booking', { booking: 'HC-1' }). */
export function NavProvider({ root, screens, tabs = [], children, onUnknown }) {
  const [stack, setStack] = useState([{ screen: root, params: {} }]);
  const [light, setLight] = useState(false);
  const [rev, setRev] = useState(0);
  const cur = stack[stack.length - 1], handles = useRef([]);
  /* the phone's Back button pops the top screen; a screen's own Back button does the same and forgets its history entry */
  const popTop = useCallback(() => setStack(st => (st.length > 1 ? st.slice(0, -1) : st)), []);
  useEffect(() => () => { handles.current.forEach(dropLayer); handles.current = []; }, []);
  const known = s => !!screens[s];
  const go = useCallback((screen, params = {}) => {
    if (!known(screen)) { onUnknown && onUnknown(screen); return; }
    setStack(st => [...st, { screen, params }]); setRev(r => r + 1); const l = pushLayer(() => { handles.current = handles.current.filter(x => x !== l); popTop(); }); handles.current.push(l);
  }, [screens]);
  const back = useCallback(() => { const l = handles.current.pop(); if (l) dropLayer(l); setStack(st => st.length > 1 ? st.slice(0, -1) : st[0].screen !== root ? [{ screen: root, params: {} }] : st); }, [root]);
  const replace = useCallback((screen, params = {}) => { if (known(screen)) setStack(st => [...st.slice(0, -1), { screen, params }]); }, [screens]);
  const reset = useCallback((screen, params = {}) => { if (known(screen)) { handles.current.forEach(dropLayer); handles.current = []; setStack([{ screen, params }]); setRev(r => r + 1); } }, [screens]);
  const canBack = stack.length > 1 || cur.screen !== root;
  const tab = tabs.find(t => t.roots.includes(cur.screen));
  const v = useMemo(() => ({ cur, screen: cur.screen, params: cur.params, go, back, replace, reset, canBack, tabbed: !!tab, tab, light, setLight, rev, stack }), [stack, light, tab, rev]);
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}
