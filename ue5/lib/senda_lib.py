# La Senda del Ingeniero · utilidades para las órdenes del canal UE5 (solo editor).
import unreal, os, time, math

OUT = None


def init(out):
    global OUT
    OUT = out
    os.makedirs(os.path.join(OUT, 'shots'), exist_ok=True)


def world():
    return unreal.EditorLevelLibrary.get_editor_world()


def actors(cls_name=None, label=None):
    r = []
    for a in unreal.EditorLevelLibrary.get_all_level_actors():
        if cls_name and a.get_class().get_name() != cls_name:
            continue
        if label and a.get_actor_label() != label:
            continue
        r.append(a)
    return r


def one(cls_name=None, label=None):
    a = actors(cls_name, label)
    return a[0] if a else None


def look_rot(src, dst):
    d = [dst[0] - src[0], dst[1] - src[1], dst[2] - src[2]]
    yaw = math.degrees(math.atan2(d[1], d[0]))
    pitch = math.degrees(math.atan2(d[2], math.hypot(d[0], d[1])))
    return unreal.Rotator(0, pitch, yaw)


def camera(name, loc, target=None, rot=None, focal=24.0):
    """Cámara de revisión CAM_<name> (se reutiliza si existe). loc/target en cm."""
    c = one('CineCameraActor', 'CAM_' + name)
    r = rot or look_rot(loc, target)
    if not c:
        c = unreal.EditorLevelLibrary.spawn_actor_from_class(unreal.CineCameraActor, unreal.Vector(*loc), r)
        c.set_actor_label('CAM_' + name)
    c.set_actor_location_and_rotation(unreal.Vector(*loc), r, False, False)
    cc = c.get_cine_camera_component()
    cc.set_editor_property('current_focal_length', focal)
    fs = cc.get_editor_property('focus_settings')
    fs.focus_method = unreal.CameraFocusMethod.DISABLE
    cc.set_editor_property('focus_settings', fs)
    return c


# ---- cola de capturas: una por vez; mueve también la vista del editor a la cámara ----
_Q = getattr(unreal, '_senda_shotq', None)
if _Q is None:
    _Q = {'items': [], 'cur': None, 'h': None, 'log': []}
    unreal._senda_shotq = _Q


def _log(msg):
    try:
        with open(os.path.join(OUT, 'shots', 'queue_log.txt'), 'a', encoding='utf-8') as f:
            f.write(time.strftime('%H:%M:%S ') + msg + '\n')
    except Exception:
        pass


def _tick(dt):
    q = unreal._senda_shotq
    if q.get('busy'):
        return   # la captura puede volver a llamar al tick desde dentro: no reentrar
    q['busy'] = True
    try:
        if q['cur']:
            path, t0, stage = q['cur']
            if stage == 0 and time.time() - t0 > 0.6:   # la vista ya se movió: disparar
                cam = q['cam']
                q['cur'] = (path, time.time(), 1); _log('disparo ' + os.path.basename(path))
                unreal.AutomationLibrary.take_high_res_screenshot(q['w'], q['h_'], path, camera=cam)
            elif stage == 1:
                if os.path.exists(path) and time.time() - t0 > 1.5:
                    _log('ok ' + os.path.basename(path)); q['cur'] = None
                elif time.time() - t0 > 400:
                    _log('TIMEOUT ' + os.path.basename(path)); q['cur'] = None
            return
        if q['items'] and time.time() < q.get('not_before', 0):
            return
        if q['items']:
            cam, path, w, h = q['items'].pop(0)
            if os.path.exists(path):
                os.remove(path)
            ues = unreal.get_editor_subsystem(unreal.UnrealEditorSubsystem)
            ues.set_level_viewport_camera_info(cam.get_actor_location(), cam.get_actor_rotation())
            q.update(cam=cam, w=w, h_=h); q['cur'] = (path, time.time(), 0)
            _log('vista ' + cam.get_actor_label() + ' -> ' + os.path.basename(path))
        else:
            unreal.unregister_slate_post_tick_callback(q['h']); q['h'] = None; _log('cola vacia')
    except Exception as e:
        _log('ERROR %r' % e); q['cur'] = None
    finally:
        q['busy'] = False


def delay_shots(seconds):
    """Las capturas en cola esperan (p. ej. a que terminen de compilarse los shaders)."""
    _Q['not_before'] = time.time() + seconds


def shot(cam, name, w=1920, h=1080):
    path = os.path.join(OUT, 'shots', name + '.png')
    _Q['items'].append((cam, path, w, h))
    _log('en cola ' + name)
    if not _Q['h']:
        _Q['h'] = unreal.register_slate_post_tick_callback(_tick)
    return path


def landscape():
    return one('Landscape')


def ground_z(x, y, start=60000.0):
    """Altura del suelo (cm) en x,y por trazado de línea."""
    hit = unreal.SystemLibrary.line_trace_single(world(), unreal.Vector(x, y, start), unreal.Vector(x, y, -60000.0),
                                                 unreal.TraceTypeQuery.TRACE_TYPE_QUERY1, True, [],
                                                 unreal.DrawDebugTrace.NONE, True)
    if hit:
        t = hit.to_tuple()
        for v in t:
            if isinstance(v, unreal.Vector):
                return v.z
    return None
