/* Zero-dependency source guard, run by full-build.sh. Fails the build on things that should never ship. */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
const bad = [];
const walk = d => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.(jsx?|mjs)$/.test(f)) scan(p); } };
const scan = p => readFileSync(p, 'utf8').split('\n').forEach((l, i) => {
  if (/\bdebugger\b/.test(l)) bad.push(`${p}:${i + 1} debugger statement`);
  if (/console\.log\(/.test(l) && !/FV-MONEY-LOCAL/.test(l)) bad.push(`${p}:${i + 1} console.log`);
  if (/\$\{(pl|plural)\(/.test(l) && !/`[^`]*\$\{(pl|plural)\([^`]*`/.test(l)) bad.push(`${p}:${i + 1} template placeholder outside a template string`);
  if (/dangerouslySetInnerHTML/.test(l) && !/note\.map|\/\* safe/.test(l)) bad.push(`${p}:${i + 1} dangerouslySetInnerHTML needs a reviewed reason (add /* safe: why */)`);
});
walk('src');
const tmp = readdirSync('.').filter(f => /\.tmp\.mjs$/.test(f)); tmp.forEach(f => bad.push(`${f} scratch file in the package root`));
if (bad.length) { console.error('SOURCE CHECK FAILED\n' + bad.join('\n')); process.exit(1); }
console.log('source check ok');
