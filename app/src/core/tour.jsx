import React, { useState, useEffect, useRef } from 'react';
import { Ic } from './ui';
import { useStore } from '../store';
import { say, useAccess } from './access';

/* A quick tour that works as a navigation assistant: it opens the right tab by itself, points at the real control on the real screen, and "Show me" presses it for you.
   tab:    the bottom tab to open first (done for you, every time the step starts)
   target: 'tab:Label' | 'text:Label' (button, row, field or aria-label containing that text) | 'css:selector'. No target found on screen: the step is shown as plain words.
   act:    true when "Show me" may press the target. Never set on anything that spends money, accepts or declines work, or goes online. */
const T = (tab, target, title, text, act, via) => ({ tab, target, title, text, act, via });
export const TOURS = {
  customer: [
    T('Discover', 'text:Change delivery address', 'Where it is going', 'Your delivery address is always at the top. Tap it to pick another saved address before you order.'),
    T('Discover', 'text:Notifications', 'Your alerts', 'Order updates, your rider arriving and offers all land here. The number is what you have not read yet.', true),
    T('Discover', 'text:Health match', 'Health match', 'Switch to Health match and the dishes are ranked by your goals, with your allergies already checked.', true),
    T('Discover', 'text:Search dishes', 'Search', 'Type a dish or a goal like "high protein, no shellfish", or tap the mic and say it.', true),
    T('Discover', 'text:Open ', 'Open a dish', 'Tap any dish to see its ingredients, allergens, price and the kitchen. Add it to your cart from there.'),
    T('Discover', 'text:Pickup', 'Delivery, pickup or dine in', 'Choose how you want it: to your door, collect it yourself, or reserve seats.', true),
    T('Discover', 'text:Last Call', 'Last Call', 'Good food made today, sold at a lower price before it is gone.', true),
    T('Hire', 'text:Private chefs', 'Hire a chef or caterer', 'Book a private chef or a caterer who follows your food rules. Payment is held safely until the job is done.', true),
    T('Cart', 'text:Promo code', 'Your cart', 'Check your dishes and the total, add a promo code, or start a group order. You pay only after FoodVerse confirms the price.', true),
    T('Orders', 'text:Past', 'Your orders', 'Follow each step, see your rider, and reorder in one tap. Food, chef and catering orders are in separate tabs.', true),
    T('Profile', 'text:Addresses', 'Addresses', 'Save home and work so checkout takes seconds.', true),
    T('Profile', 'text:Food and contact preferences', 'Allergies and preferences', 'What you cannot eat and how you like to be contacted. Dishes that clash are flagged for you.', true),
    T('Profile', 'text:Wallet', 'Wallet', 'Money you can spend on food, and your payment methods.', true),
    T('Profile', 'text:Settings', 'Settings', 'Notifications, theme, text size and language. Tap Show me to open it.', true),
    T('Profile', 'text:Voice and accessibility', 'Voice and accessibility', 'Choose a male or female voice, what it says, and how loud. Also help for using the app without looking.', true, 'text:Settings'),
  ],
  restaurant: [
    T('Orders', 'text:Mark busy', 'Your status', 'Open for orders, Busy or Paused. Busy slows new orders down, Pause stops them.'),
    T('Orders', 'text:Preparing', 'Order stages', 'New orders, Preparing, Ready and Done. Each order moves along as you work.', true),
    T('Orders', 'text:Accept', 'New orders', 'A new order arrives with a sound and a voice. Tap Accept, set the time, then mark it Ready when it is packed.'),
    T('Orders', 'text:Notifications', 'Alerts', 'Orders, couriers arriving at your kitchen, and anything that needs your attention.', true),
    T('Menu', 'text:Add a dish', 'Your menu', 'Add dishes with a photo, price and allergens. Customers see changes at once.', true),
    T('Menu', 'text:available', 'Switch a dish on or off', 'Sold out? Switch the dish off here and it disappears from customer screens.'),
    T('Analytics', null, 'Analytics', 'Sales, busy hours and your best dishes. Open this tab any time.', true),
    T('More', 'text:Last Call', 'Last Call', 'Put leftover food on sale at a lower price before closing.', true),
    T('More', 'text:Ingredients and batches', 'Ingredients and batches', 'Record what came in and when it expires, for food-safety checks.', true),
    T('More', 'text:Shift plan', 'Shifts and staff', 'Who works which day. Leave and attendance are next to it.', true),
    T('More', 'text:Attention centre', 'Attention centre', 'Deadlines, complaints and anything that needs a reply, in one list.', true),
    T('Settings', 'text:Opening hours', 'Opening hours', 'Set the hours customers can order. Outside them you show as closed.', true),
    T('Settings', 'text:Documents', 'Documents', 'Keep your certificates and inspection papers up to date here.', true),
    T('Settings', 'text:Payouts', 'Payouts', 'Your balance and when it is paid out to your bank.', true),
    T('Settings', 'text:Phone notifications', 'Phone notifications', 'Switch this on to get new-order alerts even when the app is closed.'),
    T('Settings', 'text:Voice and accessibility', 'Voice alerts', 'Choose the voice for new orders and for a courier arriving at your kitchen.', true),
  ],
  courier: [
    T('Deliveries', 'text:Online', 'Go online', 'Switch Online on to receive delivery requests that your vehicle can carry.'),
    T('Deliveries', 'text:Find jobs near me', 'Find jobs', 'See requests around you. When one arrives you will hear it and see Accept and Decline.', true),
    T('Deliveries', 'text:Notifications', 'Alerts', 'New requests and anything about your shifts and pay.', true),
    T('Earnings', 'text:7 days', 'Earnings', 'What each job paid, including your vehicle pay. Switch between 7 and 14 days.', true),
    T('Earnings', 'text:Withdraw', 'Withdraw', 'Send your balance to your bank account.'),
    T('More', 'text:Shifts', 'Shifts', 'Busy-hour slots you can plan for.', true),
    T('More', 'text:Delivery history', 'History', 'Every past delivery and what it paid.', true),
    T('More', 'text:Attention centre', 'Attention centre', 'Deadlines and anything that needs you.', true),
    T('Profile', 'text:Vehicle', 'Your vehicle', 'Bicycle, motorbike or car. It decides what jobs you are offered and how you are paid.', true),
    T('Profile', 'text:Documents', 'Documents', 'Keep your papers valid so you stay online.', true),
    T('Profile', 'text:Payouts', 'Payout account', 'The bank account your money goes to.', true),
    T('Profile', 'text:Phone notifications', 'Phone notifications', 'Switch this on to hear new requests when the app is closed.'),
    T('Profile', 'text:Voice and accessibility', 'Voice alerts', 'Choose the voice that tells you about new delivery requests.', true),
  ],
  chef: [
    T('Requests', 'text:Accepting bookings', 'Bookings on or off', 'Switch this off when you are not taking new jobs.'),
    T('Requests', 'text:Awaiting response', 'A new request', 'Open a request, read the terms, then accept or send a quote.', true),
    T('Jobs', 'text:Active', 'Your jobs', 'Accepted jobs and what is next. Past jobs are in the other tab.', true),
    T('Earnings', 'text:Withdraw', 'Earnings', 'Payment is held safely and released when the job is done. Withdraw to your bank here.'),
    T('More', 'text:Availability', 'Availability', 'The days you take bookings.', true),
    T('More', 'text:My kitchen', 'My kitchen', 'Day plan, food-safety records and pantry.', true),
    T('More', 'text:Insights', 'Insights', 'How fast you reply, how often you accept, and what you earn.', true),
    T('Profile', 'text:Edit profile and rates', 'Profile and rates', 'Your photo, dishes, price per portion and price per hour.', true),
    T('Profile', 'text:Kitchen allergen declaration', 'Allergen declaration', 'Tell customers which allergens your kitchen handles.', true),
    T('Profile', 'text:Voice and accessibility', 'Voice alerts', 'Choose the voice for new booking requests.', true),
  ],
  caterer: [
    T('Home', 'text:Ready to withdraw', 'Your money', 'Released money you can withdraw, and helper pay still to settle.'),
    T('Home', 'text:Helper slots', 'Helper slots', 'Find and book helpers for an event.', true),
    T('Events', 'text:Upcoming', 'Your events', 'Enquiries, upcoming events and finished ones.', true),
    T('Insights', null, 'Insights', 'How your catering business is doing.', true),
    T('More', 'text:Event desk', 'Event desk', 'Readiness, staff and costs for each event.', true),
    T('More', 'text:Debrief', 'Debrief', 'Write down what to improve after an event.', true),
    T('Profile', 'text:Save catering terms', 'Catering terms', 'Price per guest, smallest and largest event, notice days and delivery charge.'),
    T('Profile', 'text:My team', 'My team', 'Helpers who work your events.', true),
    T('Profile', 'text:Voice and accessibility', 'Voice alerts', 'Choose the voice for new enquiries.', true),
  ],
  partner: [
    T('Home', null, 'Home', 'Your partner figures and what needs you today.', true),
    T('Account', null, 'Account', 'Your details, payouts and settings.', true),
  ],
  crew: [
    T('Events', null, 'Your events', 'The events you are on. Open one to see the plan and talk to the crew.', true),
    T('Me', null, 'Me', 'Your details. Switch on "Available for helper work" to be invited to open slots.', true),
  ],
};
const key = r => 'fv.tour.' + r;
const get = r => { try { return localStorage.getItem(key(r)) || ''; } catch (e) { return ''; } };
const put = (r, v) => { try { localStorage.setItem(key(r), v); } catch (e) { /* private mode */ } };
export const openTour = () => window.dispatchEvent(new Event('fv-tour'));

const phoneEl = () => document.querySelector('.phone') || document.body;
const tabBtn = (root, label) => [...root.querySelectorAll('.tabbar button')].find(b => b.textContent.trim().toLowerCase().startsWith(String(label).toLowerCase()));
const labelOf = el => ((el.getAttribute('aria-label') || '') + ' ' + (el.getAttribute('placeholder') || '') + ' ' + el.textContent).replace(/\s+/g, ' ').trim().toLowerCase();
function findTarget(spec, tab) {
  const root = phoneEl(); if (!spec) return tab ? tabBtn(root, tab) || null : null;
  const [kind, ...rest] = spec.split(':'), q = rest.join(':');
  const vis = el => { const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4 && !el.closest('[data-tour-ui]'); };
  if (kind === 'css') return [...root.querySelectorAll(q)].find(vis) || null;
  if (kind === 'tab') return tabBtn(root, q) || null;
  if (kind === 'text') { const want = q.toLowerCase(), ph = root.getBoundingClientRect(), strong = el => el.matches('button, [role=button], [role=tab], [role=switch], a, input, select'), hits = [...root.querySelectorAll('button, [role=button], [role=tab], [role=switch], a, input, select, [aria-label]')].filter(el => { if (el.closest('.tabbar') || !vis(el)) return false; if (el.getBoundingClientRect().height > ph.height * 0.55) return false; return (strong(el) ? labelOf(el) : String(el.getAttribute('aria-label') || '').toLowerCase()).includes(want); }); return hits.sort((a, b) => labelOf(a).length - labelOf(b).length)[0] || null; }
  return null;
}
/* the card goes on whichever side of the spotlight has more room, and never on top of it */
function place(box, ch) {
  if (!box) return { top: Math.max(12, (typeof window === 'undefined' ? 600 : phoneEl().getBoundingClientRect().height) * 0.3) };
  const gap = 12, below = box.H - (box.y + box.h) - gap, above = box.y - gap;
  if (below >= ch + 6) return { top: box.y + box.h + gap };
  if (above >= ch + 6) return { top: box.y - gap - ch };
  return below >= above ? { top: Math.min(box.y + box.h + gap, box.H - ch - 8), tight: true } : { top: Math.max(8, box.y - gap - ch), tight: true };
}
export function TourSheet({ role, onClose }) {
  const steps = TOURS[role] || TOURS.customer, [i, setI] = useState(0), last = i === steps.length - 1, acc = useAccess(), st = steps[i];
  const [box, setBox] = useState(null), [ch, setCh] = useState(170), card = useRef(null), seen = useRef(0);
  useEffect(() => { if (acc.sr || acc.speak) say(`Step ${i + 1} of ${steps.length}. ${st.title}. ${st.text}`); }, [i]);   // eslint-disable-line
  /* open the tab this step belongs to, then follow its target while the screen settles, scrolls or changes */
  useEffect(() => {
    let alive = true, scrolled = false; seen.current = 0; setBox(null);
    const root0 = phoneEl(), wait = ms => new Promise(r => setTimeout(r, ms));
    /* "Show me" can open a full screen with no tab bar (alerts, a dish). Step back out of it, then open this step's tab. */
    (async () => {
      if (!st.tab) return;
      for (let k = 0; k < 6 && alive && !root0.querySelector('.tabbar'); k++) { const back = [...root0.querySelectorAll('button[aria-label]')].find(b => /^(go back|back|close)/i.test(b.getAttribute('aria-label') || '') && !b.closest('[data-tour-ui]')); if (!back) break; back.click(); await wait(350); }
      if (!alive) return; const b = tabBtn(root0, st.tab); if (b) b.click();
    })();
    const measure = () => {
      if (!alive) return; const rootEl = phoneEl(), root = rootEl.getBoundingClientRect(), el = findTarget(st.target, st.target ? null : st.tab);
      if (!el) { seen.current += 1; if (st.via && seen.current === 2) { const v = findTarget(st.via); if (v) v.click(); } if (seen.current > 8) setBox(null); return; }
      let r = el.getBoundingClientRect();
      const bar = rootEl.querySelector('.tabbar'), limit = bar ? bar.getBoundingClientRect().top : root.bottom, isTab = !!el.closest('.tabbar');
      if (!isTab && !scrolled && (r.top < root.top + 70 || r.bottom > limit - 8)) { scrolled = true; try { el.scrollIntoView({ block: 'center', behavior: 'instant' }); } catch (e) { /* old browser */ } r = el.getBoundingClientRect(); }
      setBox({ x: r.left - root.left, y: r.top - root.top, w: r.width, h: r.height, H: root.height, W: root.width });
    };
    const t0 = setTimeout(measure, 120); const t = setInterval(measure, 250);
    return () => { alive = false; clearTimeout(t0); clearInterval(t); };
  }, [i]);   // eslint-disable-line
  useEffect(() => { if (card.current) { const h = Math.round(card.current.getBoundingClientRect().height); if (h && Math.abs(h - ch) > 2) setCh(h); } });
  const press = () => { const el = findTarget(st.target, st.target ? null : st.tab); if (el) el.click(); setTimeout(() => { last ? onClose(true) : setI(i + 1); }, 650); };
  const pad = 6, pos = place(box, ch), canShow = st.act && box;
  return (<div role="dialog" aria-modal="true" aria-label="Quick tour" data-testid="tour-sheet" style={{ position: 'absolute', inset: 0, zIndex: 70 }}>
    <div style={{ position: 'absolute', inset: 0 }} onClick={e => e.stopPropagation()} />
    {box ? <div data-testid="tour-spot" data-tour-ui aria-hidden="true" style={{ position: 'absolute', left: box.x - pad, top: box.y - pad, width: box.w + pad * 2, height: box.h + pad * 2, borderRadius: 16, boxShadow: '0 0 0 2000px rgba(8,16,12,.62)', border: '2px solid var(--brand2, #1f9d55)', pointerEvents: 'none', transition: 'all .25s ease' }} /> : <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'rgba(8,16,12,.55)' }} />}
    <div ref={card} data-tour-ui data-testid="tour-card" className="card col" style={{ position: 'absolute', left: 12, right: 12, top: pos.top, gap: 6, padding: '12px 14px', boxShadow: '0 10px 30px rgba(0,0,0,.3)', transition: 'top .25s ease' }}>
      <div className="row between" style={{ gap: 8 }}><span className="xs muted">Step {i + 1} of {steps.length}</span><button type="button" className="link xs" data-testid="tour-skip" onClick={() => onClose(false)}>Skip tour</button></div>
      <div className="row" style={{ gap: 3 }} aria-hidden="true">{steps.map((_, k) => <i key={k} style={{ flex: 1, height: 3, borderRadius: 2, background: k <= i ? 'var(--brand2)' : 'var(--line)' }} />)}</div>
      <b className="d" style={{ fontSize: 16 }}>{st.title}</b>
      <div className="sm" style={{ lineHeight: 1.35 }}>{st.text}{!box && st.target ? ' (Not on this screen right now.)' : ''}</div>
      <div className="row" style={{ gap: 8, marginTop: 2 }}>
        {i > 0 && <button type="button" className="btn sec sm" style={{ width: 'auto' }} data-testid="tour-back" onClick={() => setI(i - 1)}>Back</button>}
        {canShow && <button type="button" className="btn sm grow" data-testid="tour-show" onClick={press}>Show me</button>}
        <button type="button" className={'btn sm ' + (canShow ? 'sec' : 'grow')} style={canShow ? { width: 'auto' } : undefined} data-testid="tour-next" onClick={() => (last ? onClose(true) : setI(i + 1))}>{last ? 'Done' : 'Next'}</button>
      </div>
      {i === 0 && <div className="xs faint" style={{ textAlign: 'center' }}>Open it again any time: Settings, Quick tour.</div>}
    </div></div>);
}

/* mounted once per signed-in app: the first-time invite, and the listener for "Quick tour" */
export function TourHost({ role, hasTabs }) {
  const s = useStore(), [open, setOpen] = useState(false), [invite, setInvite] = useState(false);
  useEffect(() => { const h = () => { setInvite(false); setOpen(true); }; window.addEventListener('fv-tour', h); return () => window.removeEventListener('fv-tour', h); }, []);
  useEffect(() => { if (!TOURS[role] || get(role) || (s.session && s.session.guest)) return undefined; const t = setTimeout(() => setInvite(true), 2500), t2 = setTimeout(() => { setInvite(false); put(role, 'skip'); }, 12500); return () => { clearTimeout(t); clearTimeout(t2); } }, [role]);
  const close = done => { setOpen(false); put(role, done === true ? 'done' : 'skip'); };
  return (<>
    {invite && !open && hasTabs && <div role="region" aria-label="Quick tour" data-testid="tour-invite" style={{ position: 'absolute', left: 12, right: 12, top: 48, zIndex: 58, background: 'var(--surface, #fff)', color: 'var(--ink)', border: '1px solid var(--line)', borderRadius: 14, padding: '8px 10px 8px 14px', display: 'flex', alignItems: 'center', gap: 8, boxShadow: '0 6px 20px rgba(0,0,0,.15)' }}>
      <Ic n="spark" s={18} /><span className="sm grow" style={{ lineHeight: 1.2 }}>New here? Quick tour.</span>
      <button type="button" className="btn sm" style={{ width: 'auto', height: 40 }} data-testid="tour-start" onClick={() => { setInvite(false); setOpen(true); }}>Show me</button>
      <button type="button" className="btn ghost sm" style={{ width: 44, height: 44, padding: 0, flex: 'none' }} data-testid="tour-no" aria-label="No thanks, close the tour invite" onClick={() => { setInvite(false); put(role, 'skip'); }}><Ic n="x" s={16} /></button>
    </div>}
    {open && <TourSheet role={role} onClose={close} />}
  </>);
}
