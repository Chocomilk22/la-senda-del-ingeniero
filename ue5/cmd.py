# id: 22
# Recompila el material del terreno (ORM como Masks), rehace la instancia con las texturas CC0 y vuelve a capturar.
import unreal, os, sys, importlib, urllib.request
SHA = '135bed049b1e2b2185e1d5ec8360914e02e6cfb7'
lib = os.path.join(SENDA_OUT, 'lib')
def fetch(path, dst):
    req = urllib.request.Request('https://raw.githubusercontent.com/Chocomilk22/la-senda-del-ingeniero/' + SHA + '/' + path, headers={'User-Agent': 'senda-ue5'})
    open(dst, 'wb').write(urllib.request.urlopen(req, timeout=30).read())
for n in ('senda_lib.py', 'valle_mat.py', 'valle_dress.py'):
    fetch('ue5/lib/' + n, os.path.join(lib, n))
sys.path.insert(0, lib)
import senda_lib as S, valle_mat as VM, valle_dress as VD
for m in (S, VM, VD):
    importlib.reload(m)
S.init(SENDA_OUT)
q = unreal._senda_shotq; q.update(items=[], cur=None)
L = S.landscape()
gts = []
for n in ('Pradera', 'Flores', 'Juncos', 'Sotobosque'):
    gts.append((n, unreal.load_asset('/Game/Senda/Terrain/LGT_' + n)))
# libera el material anterior antes de recrearlo
L.set_editor_property('landscape_material', None)
bio = unreal.load_asset('/Game/Senda/Terrain/T_ValleBiomas_v1')
m = VM.build_material(bio, gts)
slots = {k: VD.polyhaven(os.path.join(SENDA_OUT, 'dl'), pid) for k, pid in (('G', 'brown_mud_leaves_01'), ('F', 'leaves_forest_ground'), ('S', 'forest_ground_04'))}
mi = VD.material_instance(m, 'MI_Valle_Terreno', slots, {'G': (0.78, 0.92, 0.6), 'F': (1, 1, 1), 'S': (0.7, 0.68, 0.64)})
L.set_editor_property('landscape_material', mi)
for p in S.actors('LandscapeStreamingProxy'):
    p.set_editor_property('landscape_material', mi)
unreal.EditorLoadingAndSavingUtils.save_dirty_packages(True, True)
S.delay_shots(360)
for n in ('pradera', 'orilla', 'aerea'):
    S.shot(S.one('CineCameraActor', 'CAM_' + n), 'valle_%s_22' % n)
print('ok; capturas diferidas 6 min')
