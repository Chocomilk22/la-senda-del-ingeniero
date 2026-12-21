# id: 13
# Cola de capturas sin reentrada; capturas pradera/aérea; assets de Fab presentes.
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
q.update(items=[], cur=None, h=None, busy=False)
S.shot(S.one('CineCameraActor', 'CAM_pradera'), 'valle_pradera_13')
S.shot(S.one('CineCameraActor', 'CAM_aerea'), 'valle_aerea_13')
ar = unreal.AssetRegistryHelpers.get_asset_registry()
for a in ar.get_assets_by_path('/Game', recursive=True):
    pn = str(a.package_name)
    if not pn.startswith('/Game/Senda') and '__External' not in pn:
        print('asset', str(a.asset_class_path.asset_name), pn)
