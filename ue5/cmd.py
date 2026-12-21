# id: 19
# Lago integrado con el terreno (el agua talla su orilla) y capturas tras compilar shaders.
import unreal, os, sys, importlib, urllib.request
SHA = 'af92eb0d2136481ee65c7cfadbe479fd2b29bafd'
lib = os.path.join(SENDA_OUT, 'lib')
def fetch(path, dst):
    req = urllib.request.Request('https://raw.githubusercontent.com/Chocomilk22/la-senda-del-ingeniero/' + SHA + '/' + path, headers={'User-Agent': 'senda-ue5'})
    open(dst, 'wb').write(urllib.request.urlopen(req, timeout=30).read())
fetch('ue5/lib/senda_lib.py', os.path.join(lib, 'senda_lib.py'))
sys.path.insert(0, lib); import senda_lib as S; importlib.reload(S); S.init(SENDA_OUT)
lk = S.one('WaterBodyLake')
wb = lk.get_editor_property('water_body_component')
wb.set_editor_property('affects_landscape', True)
for k in ('curve_settings', 'water_heightmap_settings'):
    try:
        v = wb.get_editor_property(k); print(k, v)
    except Exception as e:
        print(k, 'err', e)
lk.set_actor_location(unreal.Vector(lk.get_actor_location().x, lk.get_actor_location().y, 40), False, False)
unreal.EditorLoadingAndSavingUtils.save_dirty_packages(True, True)
S.delay_shots(240)
for n in ('pradera', 'orilla', 'aerea'):
    S.shot(S.one('CineCameraActor', 'CAM_' + n), 'valle_%s_19' % n)
print('capturas diferidas 4 min')
