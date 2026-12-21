# id: 10
# Capas de edición: deja la base con el Valle y neutraliza las capas extra de la plantilla.
import unreal, os, sys, importlib
sys.path.insert(0, os.path.join(SENDA_OUT, 'lib')); import senda_lib as S; importlib.reload(S); S.init(SENDA_OUT)
W = S.world(); RL = unreal.RenderingLibrary; N = 2017
L = S.landscape()
layers = L.get_edit_layers_bp()
for i, ly in enumerate(layers):
    props = {}
    for p in ('name', 'visible', 'locked', 'alpha_height', 'height_alpha', 'b_visible'):
        try:
            props[p] = ly.get_editor_property(p)
        except Exception:
            pass
    print(i, type(ly).__name__, ly, props)
    print('   ', [m for m in dir(ly) if not m.startswith('_')][:50])
if len(layers) > 1:
    flat = RL.create_render_target2d(W, N, N, unreal.TextureRenderTargetFormat.RTF_RGBA8, unreal.LinearColor(128 / 255.0, 0, 0, 1), False)
    RL.clear_render_target2d(W, flat, unreal.LinearColor(128 / 255.0, 0, 0, 1))
    c = RL.read_render_target_raw_uv(W, flat, .5, .5); print('flat px', c.r, c.g)
    for i in range(1, len(layers)):
        print('capa', i, 'neutralizada', L.landscape_import_heightmap_from_render_target(flat, True, i))
for px, py, h in [(1008, 1008, 1.23), (500, 700, 54.18), (1210, 860, -6.67), (100, 1900, 124.33), (1300, 1250, 99.38), (808, 1318, 14.88)]:
    z = S.ground_z(-100800 + px * 100, -100800 + py * 100)
    print('esperado %.1f  medido %s' % (h, None if z is None else round(z / 100, 2)))
S.shot(S.one('CineCameraActor', 'CAM_cenital'), 'valle_cenital_10')
S.shot(S.one('CineCameraActor', 'CAM_aerea'), 'valle_aerea_10')
