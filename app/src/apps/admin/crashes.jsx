import React, { useState, useEffect } from 'react';
import { A } from '../../store';
import { Card, Table } from './ui';
import * as D from './data';

/* Screens that crashed on real phones (last 100, newest first). Only shown when the console is linked to the server. */
export function CrashReports() {
  const [d, setD] = useState(null), [er, setEr] = useState('');
  useEffect(() => { if (!(A.acct && A.acct.on && A.acct.on()) || !A.acct.crashes) return; let live = true; A.acct.crashes().then(r => { if (!live) return; if (r && r.error) setEr(r.error); else setD(r); }).catch(() => {}); return () => { live = false; }; }, []);
  if (!d && !er) return null;
  return (<Card title="Phone crashes" sub={er || (d.count ? d.count + ' reported since the server last started. No names, emails or phone numbers are sent.' : 'None reported since the server last started.')} pad={false}>
    {d && d.count > 0 && <Table rows={d.errors.map((e, i) => ({ ...e, id: i }))} empty="" cols={[{ k: 'at', h: 'When', r: e => D.age(e.at) }, { k: 'screen', h: 'Screen', r: e => (e.role || '') + ' ' + (e.screen || '') }, { k: 'msg', h: 'Problem', r: e => e.msg }, { k: 'stack', h: 'Where', r: e => <span className="xs faint">{(e.stack || '').slice(0, 120)}</span> }]} />}
  </Card>);
}
