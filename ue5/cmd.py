# id: 8
# Verifica alturas del Valle por trazado y saca capturas en cola (pradera, cenital, aérea).
import unreal, os, sys, urllib.request, importlib
lib = os.path.join(SENDA_OUT, 'lib'); os.makedirs(lib, exist_ok=True)
req = urllib.request.Request('https://api.github.com/repos/Chocomilk22/la-senda-del-ingeniero/contents/ue5/lib/senda_lib.py?ref=ue5',
                             headers={'Accept': 'application/vnd.github.raw', 'User-Agent': 'senda-ue5'})
open(os.path.join(lib, 'senda_lib.py'), 'wb').write(urllib.request.urlopen(req, timeout=10).read())
if lib not in sys.path:
    sys.path.insert(0, lib)
import senda_lib as S
importlib.reload(S); S.init(SENDA_OUT)

# (pixel x, pixel y, altura esperada m)
for px, py, h in [(1008, 1008, 1.23), (500, 700, 54.18), (1210, 860, -6.67), (100, 1900, 124.33), (1300, 1250, 99.38), (808, 1318, 14.88)]:
    x, y = -100800 + px * 100, -100800 + py * 100
    z = S.ground_z(x, y)
    print('suelo en (%d,%d) m: esperado %.1f m  medido %s' % (x / 100, y / 100, h, None if z is None else round(z / 100, 2)))

z0 = S.ground_z(-1500, 1200) or 0
c1 = S.camera('pradera', (-1500, 1200, z0 + 170), target=(20200, -14800, 600), focal=28)
c2 = S.camera('cenital', (0, 0, 250000), rot=unreal.Rotator(0, -90, 0), focal=12)
c3 = S.camera('aerea', (-75000, 70000, 32000), target=(0, 0, 0), focal=24)
for c, n in ((c1, 'valle_pradera_8'), (c2, 'valle_cenital_8'), (c3, 'valle_aerea_8')):
    S.shot(c, n)
print('3 capturas en cola')
