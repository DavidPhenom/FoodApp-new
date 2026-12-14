import React from 'react';
import { A } from '../../store';
import { FONTS, useFont } from '../../core/themes';
import { loadAllFonts } from '../../core/fontload';
import { Card } from './ui';

/* The one place the console's font is chosen. */
export default function AppearancePage() {
  loadAllFonts(); const now = useFont(), cur = FONTS.find(f => f.id === now) || FONTS[0];
  return (<Card title="Font" sub="Applies to this console on this device. It does not change what customers, restaurants or couriers see.">
    <label className="xs" style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 360 }}>Choose a font
      <select className="av-select" data-testid="admin-font" aria-label="Font" value={now} onChange={e => A.ui({ font: e.target.value })}>{FONTS.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}</select>
    </label>
    <p className="xs" style={{ margin: '8px 0 0' }}>{cur.blurb}</p>
    <div style={{ marginTop: 12, padding: 14, borderRadius: 12, background: 'var(--surface2, #F1ECE0)' }}>
      <div style={{ fontFamily: cur.head, fontSize: 22, fontWeight: 700 }}>Orders, payouts and approvals</div>
      <div style={{ fontFamily: cur.body, marginTop: 4 }}>The quick brown fox jumps over the lazy dog. ₦1,234,567.89</div>
    </div>
  </Card>);
}
