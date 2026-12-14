"""Route scanner: every route, with no sign-in and with an ordinary customer's sign-in. Flags 500s, open admin/other-role routes, and public routes that answer 200 when they should not."""
import json, os, re, subprocess, sys, tempfile, time, urllib.request, urllib.error
PORT = 8794; BASE = f'http://localhost:{PORT}'
HERE = os.path.dirname(os.path.abspath(__file__)); src = open(HERE + '/../server/src/server.mjs').read()
routes = sorted(set(re.findall(r"route\('(\w+)', '([^']+)'", src)))
DD = tempfile.mkdtemp()
env = dict(os.environ, PORT=str(PORT), FV_SECRET='pen-secret-1234567890abcdef', FV_ADMIN_EMAIL='root@x.ng', FV_ADMIN_PASSWORD='rootpass-12345', FV_CORS='*', FV_ALLOW_MOCK_PAYMENTS='1', FV_RATE_LIMIT='1000000', FV_DATA=DD)
srv = subprocess.Popen(['node', HERE + '/../server/dist/server.mjs'], env=env, cwd=HERE + '/../server', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.5)
def call(m, p, tok=None, body=None):
    if isinstance(tok, dict): tok, body = body, tok
    h = {'Content-Type': 'application/json'}
    if tok: h['Authorization'] = 'Bearer ' + tok
    rq = urllib.request.Request(BASE + p, data=(json.dumps(body).encode() if m != 'GET' else None), headers=h, method=m)
    try:
        r = urllib.request.urlopen(rq, timeout=10); return r.status, r.read()
    except urllib.error.HTTPError as e: return e.code, e.read()
    except Exception as e: return 0, str(e).encode()
try:
    s, b = call('POST', '/auth/register', body={'name': 'Pen A', 'email': 'pen.a@t.ng', 'password': 'Passw0rd!pen1', 'role': 'admin'})
    print('register', s, b[:120]); tokA = json.loads(b).get('token')
    PUBLIC = set(f'{m} {p}' for m, p in re.findall(r"route\('(\w+)', '([^']+)', async \((?!\{[^)]*actor)", src))
    st, b = call('POST', '/auth/login', body={'email': 'root@x.ng', 'password': 'rootpass-12345'}); adm = json.loads(b); print('admin login', st, list(adm)[:4])
    toks = {'customer': tokA}
    if adm.get('token'):
        toks['admin'] = adm['token']
        for role, pid in (('restaurant', 'royal-taste'), ('courier', None), ('chef', 'tunde'), ('caterer', 'cater1'), ('crew', None), ('partner', 'p1')):
            em = f'pen.{role}@t.ng'; st, b = call('POST', '/admin/users', adm['token'], {'role': role, 'providerId': pid, 'name': 'Pen ' + role, 'email': em, 'password': 'Passw0rd!pen1'})
            st, b = call('POST', '/auth/login', None, {'email': em, 'password': 'Passw0rd!pen1'}); j = json.loads(b) if b[:1] == b'{' else {}
            if j.get('token'): toks[role] = j['token']
    print('tokens for', list(toks))
    bad = []
    for m, p in routes:
        path = re.sub(r':\w+', 'abc123', p)
        for who, tok in [('anon', None)] + list(toks.items()):
            key = f'{m} {p}'
            bodies = [{}] if m == 'GET' else [{}, {'amount': -5, 'qty': 1e308, 'id': None, 'items': 'x', 'lines': {'a': 1}, 'to': [], 'reference': {'$ne': 1}}, {'amount': 'NaN', 'items': [None, 1, 'x', {'id': {}}], 'q': -1, 'name': 'x' * 5000, 'email': 5, 'role': ['admin']}, {'__proto__': {'admin': 1}, 'constructor': {'prototype': {'x': 1}}, 'a': {'b': {'c': {'d': {'e': {}}}}}}, {'amount': 100, 'ref': '../../etc/passwd', 'phone': '0803', 'code': 1, 'days': 'all', 'lat': 'x', 'lng': 999}]
            s, b = 0, b''
            for body in bodies:
                s, b = call(m, path, tok, body)
                if s == 500 or s == 0: break
            if s == 500 or s == 0: bad.append((who, key, s, b[:100]))
            elif who == 'anon' and s == 200 and key not in PUBLIC: bad.append((who, key, s, b[:100]))
            elif who not in ('admin',) and s == 200 and re.search(r'^/admin', p) and key not in PUBLIC: bad.append((who, key, s, b[:100]))
    for x in bad: print(x)
    print('scanned', len(routes), 'routes; findings', len(bad))
finally: srv.terminate()
