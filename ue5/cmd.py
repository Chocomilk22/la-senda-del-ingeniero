# id: 12
# Recarga la librería (cola de capturas robusta), niebla más limpia, capturas, e inventario de assets de Fab.
import unreal, os, sys, importlib, urllib.request
lib = os.path.join(SENDA_OUT, 'lib')
req = urllib.request.Request('https://api.github.com/repos/Chocomilk22/la-senda-del-ingeniero/contents/ue5/lib/senda_lib.py?ref=ue5',
                             headers={'Accept': 'application/vnd.github.raw', 'User-Agent': 'senda-ue5'})
open(os.path.join(lib, 'senda_lib.py'), 'wb').write(urllib.request.urlopen(req, timeout=10).read())
sys.path.insert(0, lib); import senda_lib as S; importlib.reload(S); S.init(SENDA_OUT)
q = unreal._senda_shotq
if q.get('h'):
    try:
        unreal.unregister_slate_post_tick_callback(q['h'])
    except Exception:
        pass
q.update(items=[], cur=None, h=None)
fog = S.one('ExponentialHeightFog'); fc = fog.get_component_by_class(unreal.ExponentialHeightFogComponent)
print([p for p in dir(fc) if 'volumetric' in p.lower()][:10])
for k, v in (('fog_density', 0.006), ('fog_height_falloff', 0.12), ('enable_volumetric_fog', True)):
    try:
        fc.set_editor_property(k, v)
    except Exception as e:
        print('no', k, e)
z0 = S.ground_z(-1500, 1200) or 0
print('suelo pradera', z0)
cp = S.camera('pradera', (-1500, 1200, z0 + 170), target=(15000, -15000, 400), focal=28)
S.shot(cp, 'valle_pradera_12')
S.shot(S.one('CineCameraActor', 'CAM_aerea'), 'valle_aerea_12')
ar = unreal.AssetRegistryHelpers.get_asset_registry()
for a in ar.get_assets_by_path('/Game', recursive=True):
    pn = str(a.package_name)
    if not pn.startswith('/Game/Senda'):
        print('asset', str(a.asset_class_path.asset_name), pn)
