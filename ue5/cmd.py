# id: 11
# Lago (Water Body Lake con la orilla trazada del heightmap) y primera luz de tarde.
import unreal, os, sys, importlib
sys.path.insert(0, os.path.join(SENDA_OUT, 'lib')); import senda_lib as S; importlib.reload(S); S.init(SENDA_OUT)
def setp(o, k, v):
    try:
        o.set_editor_property(k, v); return True
    except Exception as e:
        print('  no', type(o).__name__, k, e); return False
LAKE = {"center": [15062, -15086], "pts": [[12938, -414], [11238, -3414], [5538, -8114], [4438, -8514], [2438, -8114], [1038, -8214], [-1762, -7514], [-5462, -5514], [-6962, -4314], [-8562, -2514], [-9662, -514], [-9762, 3186], [-9562, 3786], [-7962, 5086], [-5362, 5686], [-1962, 8086], [-462, 8786], [538, 8786], [6438, 6986], [10238, 5186], [12638, 1586]]}
lk = S.one('WaterBodyLake')
if not lk:
    lk = unreal.EditorLevelLibrary.spawn_actor_from_class(unreal.WaterBodyLake, unreal.Vector(LAKE['center'][0], LAKE['center'][1], 30), unreal.Rotator(0, 0, 0))
    lk.set_actor_label('Lago_Valle')
print('lago', lk)
wb = lk.get_editor_property('water_body_component') if hasattr(lk, 'get_editor_property') else None
print('comp', wb)
for k in ('affects_landscape', 'b_affects_landscape'):
    if wb and setp(wb, k, False):
        print('  sin tallar el terreno:', k); break
sp = lk.get_water_spline() if hasattr(lk, 'get_water_spline') else lk.get_component_by_class(unreal.WaterSplineComponent)
print('spline', sp)
sp.clear_spline_points(False)
for x, y in LAKE['pts']:
    sp.add_spline_point(unreal.Vector(x, y, 0), unreal.SplineCoordinateSpace.LOCAL, False)
sp.set_closed_loop(True, False)
sp.update_spline()
print('puntos', sp.get_number_of_spline_points())
# Sol de tarde (dorado, bajo, a la espalda de la cámara de la pradera)
sun = S.one('DirectionalLight')
sun.set_actor_rotation(unreal.Rotator(0, -14, 150), False)
lc = sun.light_component
setp(lc, 'use_temperature', True); setp(lc, 'temperature', 4700.0); setp(lc, 'intensity', 9.0)
setp(lc, 'atmosphere_sun_light', True)
sky = S.one('SkyLight'); slc = sky.light_component
setp(slc, 'real_time_capture', True)
fog = S.one('ExponentialHeightFog'); fc = fog.component if hasattr(fog, 'component') else fog.get_component_by_class(unreal.ExponentialHeightFogComponent)
setp(fc, 'fog_density', 0.012); setp(fc, 'fog_height_falloff', 0.08); setp(fc, 'volumetric_fog', True)
setp(fc, 'volumetric_fog_scattering_distribution', 0.6)
fog.set_actor_location(unreal.Vector(0, 0, -500), False, False)
ppv = S.one('PostProcessVolume')
if not ppv:
    ppv = unreal.EditorLevelLibrary.spawn_actor_from_class(unreal.PostProcessVolume, unreal.Vector(0, 0, 0), unreal.Rotator(0, 0, 0))
    ppv.set_actor_label('PP_Valle')
setp(ppv, 'unbound', True)
pp = ppv.settings
for k, v in (('override_auto_exposure_min_brightness', True), ('auto_exposure_min_brightness', 1.0),
             ('override_auto_exposure_max_brightness', True), ('auto_exposure_max_brightness', 1.0),
             ('override_auto_exposure_bias', True), ('auto_exposure_bias', 0.6),
             ('override_bloom_intensity', True), ('bloom_intensity', 0.35),
             ('override_vignette_intensity', True), ('vignette_intensity', 0.25),
             ('override_white_temp', True), ('white_temp', 6200.0)):
    setp(pp, k, v)
setp(ppv, 'settings', pp)
unreal.EditorLoadingAndSavingUtils.save_dirty_packages(True, True)
S.shot(S.one('CineCameraActor', 'CAM_pradera'), 'valle_pradera_11')
S.shot(S.one('CineCameraActor', 'CAM_aerea'), 'valle_aerea_11')
