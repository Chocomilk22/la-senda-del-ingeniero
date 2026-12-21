# id: 21
# Suelo con texturas CC0 de Poly Haven, árboles (haya) y rocas grandes; capturas tras compilar.
import unreal, os, sys, importlib, urllib.request, json
SHA = 'e8d25cd91dd26cb3a17c1da97a20bd99c4f8a33f'
lib = os.path.join(SENDA_OUT, 'lib')
def fetch(path, dst):
    req = urllib.request.Request('https://raw.githubusercontent.com/Chocomilk22/la-senda-del-ingeniero/' + SHA + '/' + path, headers={'User-Agent': 'senda-ue5'})
    open(dst, 'wb').write(urllib.request.urlopen(req, timeout=30).read())
for n in ('senda_lib.py', 'valle_dress.py'):
    fetch('ue5/lib/' + n, os.path.join(lib, n))
fetch('ue5/data_valle_scatter_v1.json', os.path.join(SENDA_OUT, 'scatter_v1.json'))
sys.path.insert(0, lib)
import senda_lib as S, valle_dress as VD
importlib.reload(S); importlib.reload(VD); S.init(SENDA_OUT)
dl = os.path.join(SENDA_OUT, 'dl'); os.makedirs(dl, exist_ok=True)
slots = {}
for k, pid in (('G', 'brown_mud_leaves_01'), ('F', 'leaves_forest_ground'), ('S', 'forest_ground_04')):
    try:
        slots[k] = VD.polyhaven(dl, pid); print('poly haven ok', pid)
    except Exception as e:
        print('poly haven FALLO', pid, repr(e))
parent = unreal.load_asset('/Game/Senda/Terrain/M_Valle_Terreno')
mi = VD.material_instance(parent, 'MI_Valle_Terreno', slots, {'G': (0.78, 0.92, 0.6), 'F': (1, 1, 1), 'S': (0.7, 0.68, 0.64)})
L = S.landscape(); L.set_editor_property('landscape_material', mi)
for p in S.actors('LandscapeStreamingProxy'):
    p.set_editor_property('landscape_material', mi)
print('instancia aplicada')
D = json.load(open(os.path.join(SENDA_OUT, 'scatter_v1.json')))
tree = VD.nanite_on('/Game/Fab/Realistic_Beech_Tree_3D_Vegetation/fbx/StaticMeshes/fbx')
rock = VD.nanite_on('/Game/Fab/Mossy_Beach_Boulder_Photoscan/mossy_beach_boulder_photoscan/StaticMeshes/mossy_beach_boulder_photoscan')
for a in S.actors('StaticMeshActor'):
    if a.get_actor_label().startswith(('Haya_', 'Roca_')):
        a.destroy_actor()
trees = D['trees'][::4]
print('hayas', VD.plant(S, tree, trees, 'Haya', 'Valle/Bosque', sink=40))
print('rocas', VD.plant(S, rock, D['rocks'], 'Roca', 'Valle/Rocas', sink=120))
unreal.EditorLoadingAndSavingUtils.save_dirty_packages(True, True)
S.delay_shots(300)
for n in ('pradera', 'orilla', 'aerea'):
    S.shot(S.one('CineCameraActor', 'CAM_' + n), 'valle_%s_21' % n)
print('capturas diferidas 5 min')
