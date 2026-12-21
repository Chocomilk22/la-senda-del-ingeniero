# La Senda del Ingeniero · canal de órdenes para Unreal Editor (solo editor).
#
# Pega en la consola Python del editor (Output Log → "Python"):
#   import urllib.request as u;exec(u.urlopen('https://raw.githubusercontent.com/Chocomilk22/la-senda-del-ingeniero/ue5/ue5/boot.py').read())
#
# Mientras el editor esté abierto, cada ~15 s mira ue5/cmd.py del repo (rama ue5).
# Si su primera línea trae un número nuevo ("# id: N"), lo ejecuta una vez y deja
# el resultado en <Proyecto>/Saved/SendaRemote/result_N.txt.
# Para pararlo: senda_stop()   ·   No se instala nada ni queda activo al cerrar el editor.
import unreal, urllib.request, os, io, time, json, traceback, contextlib

_REPO = 'Chocomilk22/la-senda-del-ingeniero'
_API = 'https://api.github.com/repos/%s/contents/ue5/cmd.py?ref=ue5' % _REPO
SENDA_OUT = os.path.join(unreal.Paths.convert_relative_path_to_full(unreal.Paths.project_saved_dir()), 'SendaRemote')
os.makedirs(SENDA_OUT, exist_ok=True)
_LAST = os.path.join(SENDA_OUT, 'last_id.txt')

_S = globals().get('_SENDA_STATE') or {}
if _S.get('handle'):
    try:
        unreal.unregister_slate_post_tick_callback(_S['handle'])
    except Exception:
        pass
_S.update(etag=None, t=0.0, every=15.0, handle=None)
_SENDA_STATE = _S


def _last_id():
    try:
        return int(open(_LAST).read().strip() or 0)
    except Exception:
        return 0


def _status(msg):
    with open(os.path.join(SENDA_OUT, 'status.json'), 'w') as f:
        json.dump({'t': time.strftime('%Y-%m-%d %H:%M:%S'), 'msg': msg, 'last': _last_id(),
                   'project': unreal.Paths.get_project_file_path()}, f)


def _fetch():
    req = urllib.request.Request(_API, headers={'Accept': 'application/vnd.github.raw', 'User-Agent': 'senda-ue5'})
    if _S['etag']:
        req.add_header('If-None-Match', _S['etag'])
    try:
        r = urllib.request.urlopen(req, timeout=6)
    except urllib.error.HTTPError as e:
        if e.code == 304:
            return None
        raise
    _S['etag'] = r.headers.get('ETag')
    return r.read().decode('utf-8')


def _run(code, cid):
    buf = io.StringIO()
    t0 = time.time()
    ok = True
    g = {'__name__': '__senda__', 'unreal': unreal, 'SENDA_OUT': SENDA_OUT}
    with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(buf):
        try:
            exec(compile(code, 'cmd_%d.py' % cid, 'exec'), g)
        except Exception:
            ok = False
            traceback.print_exc()
    with open(os.path.join(SENDA_OUT, 'result_%d.txt' % cid), 'w', encoding='utf-8') as f:
        f.write('ok=%s secs=%.1f\n%s' % (ok, time.time() - t0, buf.getvalue()))
    with open(_LAST, 'w') as f:
        f.write(str(cid))
    unreal.log('[Senda] orden %d %s' % (cid, 'OK' if ok else 'con errores'))


def senda_poll():
    try:
        code = _fetch()
        if code is None:
            return _status('sin cambios')
        first = code.splitlines()[0] if code else ''
        if not first.startswith('# id:'):
            return _status('cmd.py sin id')
        cid = int(first.split(':', 1)[1])
        if cid <= _last_id():
            return _status('id %d ya ejecutado' % cid)
        _status('ejecutando %d' % cid)
        _run(code, cid)
        _status('hecho %d' % cid)
    except Exception as e:
        _status('error: %r' % e)


def _tick(dt):
    _S['t'] += dt
    if _S['t'] >= _S['every']:
        _S['t'] = 0.0
        senda_poll()


def senda_stop():
    if _S.get('handle'):
        unreal.unregister_slate_post_tick_callback(_S['handle'])
        _S['handle'] = None
    _status('detenido')
    unreal.log('[Senda] canal detenido')


_S['handle'] = unreal.register_slate_post_tick_callback(_tick)
_status('activo')
unreal.log('[Senda] canal activo · resultados en ' + SENDA_OUT)
senda_poll()
