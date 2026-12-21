# id: 18
# Material del terreno + hierba automática, aplicado al Landscape; capturas.
import unreal, os, sys, importlib, urllib.request
lib = os.path.join(SENDA_OUT, 'lib')
SHA = 'd51727c20bad89bbcd9cfe55b2767a3bdebe894c'  # commit fijo: sin cachés viejas
def fetch(path, dst):
    req = urllib.request.Request('https://raw.githubusercontent.com/Chocomilk22/la-senda-del-ingeniero/' + SHA + '/' + path,
                                 headers={'User-Agent': 'senda-ue5'})
    open(dst, 'wb').write(urllib.request.urlopen(req, timeout=30).read())
for n in ('senda_lib.py', 'valle_mat.py'):
    fetch('ue5/lib/' + n, os.path.join(lib, n))
sys.path.insert(0, lib)
import senda_lib as S, valle_mat as VM
importlib.reload(S); importlib.reload(VM); S.init(SENDA_OUT)
print('LandscapeGrassTypeFactory', hasattr(unreal, 'LandscapeGrassTypeFactory'), 'GrassInput', hasattr(unreal, 'GrassInput'))
# máscara de biomas
png = os.path.join(SENDA_OUT, 'valle_biomas_v1.png')
fetch('ue5/data_valle_biomas_v1.png', png)
t = unreal.AssetImportTask(); t.filename = png; t.destination_path = VM.DIR; t.destination_name = 'T_ValleBiomas_v1'
t.automated = True; t.replace_existing = True; t.save = True
unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([t])
bio = unreal.load_asset(VM.DIR + '/T_ValleBiomas_v1')
bio.set_editor_property('srgb', False)
bio.set_editor_property('compression_settings', unreal.TextureCompressionSettings.TC_MASKS)
P = '/Game/Fab/Megascans/Plants/'
WG = P + 'Wild_Grass_sjliZ/Medium/sjliZ_tier_2/StaticMeshes/SM_sjliZ_Var'
SG = P + 'Wild_Grass_vlkhcbxia/Medium/vlkhcbxia_tier_2/StaticMeshes/SM_vlkhcbxia_Var'
RD = P + 'Giant_Reed_sjllX/Medium/sjllX_tier_2/StaticMeshes/SM_sjllX_Var'
FL = '/Game/Fab/Yellow_coneflowers_cluster/Yellow_Less_Branches_Shape_Rudbeckia_02_glb/StaticMeshes/Yellow_Less_Branches_Shape_Rudbeckia_02_glb'
gts = [
    ('Pradera', VM.grass_type('LGT_Pradera', [(SG + v, 260, 4500, (0.8, 1.3)) for v in 'ABCDEFGH'] +
                                            [(WG + v, 14, 6000, (0.7, 1.1)) for v in 'ABCDE'])),
    ('Flores', VM.grass_type('LGT_Flores', [(FL, 3, 5000, (0.35, 0.6))] + [(WG + v, 20, 5000, (0.8, 1.2)) for v in 'AE'])),
    ('Juncos', VM.grass_type('LGT_Juncos', [(RD + v, 45, 6000, (0.8, 1.25)) for v in 'ABCDE'])),
    ('Sotobosque', VM.grass_type('LGT_Sotobosque', [(SG + v, 90, 3500, (0.7, 1.1)) for v in 'ABCDEFGH'])),
]
m = VM.build_material(bio, gts)
L = S.landscape()
L.set_editor_property('landscape_material', m)
for p in S.actors('LandscapeStreamingProxy'):
    try:
        p.set_editor_property('landscape_material', m)
    except Exception as e:
        print('proxy', e); break
print('material aplicado', m.get_path_name())
unreal.EditorLoadingAndSavingUtils.save_dirty_packages(True, True)
cl = S.camera('orilla', (9000, -6500, 300), target=(15000, -15000, 0), focal=30)
S.shot(S.one('CineCameraActor', 'CAM_pradera'), 'valle_pradera_18')
S.shot(cl, 'valle_orilla_18')
S.shot(S.one('CineCameraActor', 'CAM_aerea'), 'valle_aerea_18')
