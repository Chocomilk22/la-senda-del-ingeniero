# id: 6
# Esculpe el Valle: descarga el heightmap (16 bits en R/G), lo pasa a un render
# target verificado píxel a píxel, lo importa al Landscape, comprueba ida y vuelta
# y saca dos capturas (pradera y vista aérea).
import unreal, os, urllib.request, json
W = unreal.EditorLevelLibrary.get_editor_world()
RL = unreal.RenderingLibrary
N = 2017
SAMPLES = [[1008, 1008, 128, 29], [500, 700, 154, 151], [1500, 300, 128, 44], [1210, 860, 124, 42], [100, 1900, 189, 170],
           [1700, 1600, 152, 218], [808, 1318, 134, 241], [1300, 1250, 177, 49], [30, 30, 202, 148]]
png = os.path.join(SENDA_OUT, 'valle_h_v1.png')
if not os.path.exists(png):
    urllib.request.urlretrieve('https://raw.githubusercontent.com/Chocomilk22/la-senda-del-ingeniero/ue5/ue5/data_valle_h_v1.png', png)
print('png', os.path.getsize(png))

at = unreal.AssetToolsHelpers.get_asset_tools()
t = unreal.AssetImportTask()
t.filename = png; t.destination_path = '/Game/Senda/Terrain'; t.destination_name = 'T_ValleH_v1'
t.automated = True; t.replace_existing = True; t.save = False
at.import_asset_tasks([t])
tex = unreal.load_asset('/Game/Senda/Terrain/T_ValleH_v1')
tex.set_editor_property('srgb', False)
tex.set_editor_property('compression_settings', unreal.TextureCompressionSettings.TC_VECTOR_DISPLACEMENTMAP)
tex.set_editor_property('filter', unreal.TextureFilter.TF_NEAREST)
tex.set_editor_property('mip_gen_settings', unreal.TextureMipGenSettings.TMGS_NO_MIPMAPS)
tex.set_editor_property('never_stream', True)
tex.set_editor_property('power_of_two_mode', unreal.TexturePowerOfTwoSetting.NONE)
tex.post_edit_change()
print('textura', tex.blueprint_get_size_x(), tex.blueprint_get_size_y())

def rt_new():
    return RL.create_render_target2d(W, N, N, unreal.TextureRenderTargetFormat.RTF_RGBA8, unreal.LinearColor(0, 0, 0, 1), False)

def check(rt, tag):
    bad = 0
    for x, y, r, g in SAMPLES:
        c = RL.read_render_target_raw_uv(W, rt, (x + .5) / N, (y + .5) / N)
        if (c.r, c.g) != (r, g):
            bad += 1
        print('  %s (%d,%d) esperado %d,%d leido %d,%d' % (tag, x, y, r, g, c.r, c.g))
    return bad == 0

rt = rt_new()
canvas, size, ctx = RL.begin_draw_canvas_to_render_target(W, rt)
canvas.draw_texture(tex, unreal.Vector2D(0, 0), unreal.Vector2D(N, N), unreal.Vector2D(0, 0), unreal.Vector2D(1, 1),
                    unreal.LinearColor(1, 1, 1, 1), unreal.BlendMode.BLEND_OPAQUE, 0.0, unreal.Vector2D(.5, .5))
RL.end_draw_canvas_to_render_target(W, ctx)
ok = check(rt, 'canvas')
if not ok:
    MEL = unreal.MaterialEditingLibrary
    m = at.create_asset('M_CopiaAltura', '/Game/Senda/Terrain', unreal.Material, unreal.MaterialFactoryNew())
    m.set_editor_property('shading_model', unreal.MaterialShadingModel.MSM_UNLIT)
    ts = MEL.create_material_expression(m, unreal.MaterialExpressionTextureSample, -300, 0)
    ts.set_editor_property('texture', tex)
    ts.set_editor_property('sampler_type', unreal.MaterialSamplerType.SAMPLERTYPE_LINEAR_COLOR)
    MEL.connect_material_property(ts, 'RGB', unreal.MaterialProperty.MP_EMISSIVE_COLOR)
    MEL.recompile_material(m)
    rt = rt_new()
    RL.draw_material_to_render_target(W, rt, m)
    ok = check(rt, 'material')
print('render target correcto:', ok)
if ok:
    L = [a for a in unreal.EditorLevelLibrary.get_all_level_actors() if a.get_class().get_name() == 'Landscape'][0]
    L.landscape_import_heightmap_from_render_target(rt, True)
    rt2 = rt_new()
    L.landscape_export_heightmap_to_render_target(rt2, True)
    print('ida y vuelta correcta:', check(rt2, 'landscape'))
    shots = os.path.join(SENDA_OUT, 'shots')
    def cam(name, loc, rot):
        c = unreal.EditorLevelLibrary.spawn_actor_from_class(unreal.CineCameraActor, loc, rot)
        c.set_actor_label('CAM_' + name)
        cc = c.get_cine_camera_component()
        cc.set_editor_property('current_focal_length', 24.0)
        fs = cc.get_editor_property('focus_settings'); fs.focus_method = unreal.CameraFocusMethod.DISABLE
        cc.set_editor_property('focus_settings', fs)
        unreal.AutomationLibrary.take_high_res_screenshot(1920, 1080, os.path.join(shots, name + '.png'), camera=c)
        return c
    cam('valle_pradera_6', unreal.Vector(-15000, 12000, 1500), unreal.Rotator(0, -4, -40))
    cam('valle_aerea_6', unreal.Vector(-75000, 70000, 32000), unreal.Rotator(0, -20, -43))
    unreal.EditorLoadingAndSavingUtils.save_dirty_packages(True, True)
    print('capturas pedidas y nivel guardado')
