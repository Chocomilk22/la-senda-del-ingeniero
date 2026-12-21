# id: 5
# Guarda el nivel como /Game/Senda/Maps/L_Valle e inspecciona el Landscape.
import unreal
w = unreal.EditorLevelLibrary.get_editor_world()
print('mundo', w.get_path_name())
if w.get_path_name().startswith('/Temp/'):
    ok = unreal.EditorLoadingAndSavingUtils.save_map(w, '/Game/Senda/Maps/L_Valle')
    print('guardado L_Valle', ok)
w = unreal.EditorLevelLibrary.get_editor_world()
print('mundo ahora', w.get_path_name())
acts = unreal.EditorLevelLibrary.get_all_level_actors()
for a in acts:
    c = a.get_class().get_name()
    if c in ('Landscape', 'DirectionalLight', 'SkyLight', 'ExponentialHeightFog', 'SkyAtmosphere', 'VolumetricCloud', 'PlayerStart', 'StaticMeshActor', 'WorldPartitionMiniMap'):
        o, e = a.get_actor_bounds(False)
        print(c, a.get_actor_label(), 'loc', a.get_actor_location(), 'ext', e, 'scale', a.get_actor_scale3d())
    if c == 'Landscape':
        L = a
for n in ('landscape_import_heightmap_from_render_target', 'landscape_export_heightmap_to_render_target',
          'get_landscape_guid', 'has_layers_content', 'can_have_layers_content'):
    print('Landscape.' + n, hasattr(L, n))
for n in ('has_layers_content', 'can_have_layers_content'):
    try:
        print(n, getattr(L, n)())
    except Exception as e:
        print(n, 'err', e)
for p in ('component_size_quads', 'subsection_size_quads', 'num_subsections', 'landscape_material', 'static_lighting_lod'):
    try:
        print(p, L.get_editor_property(p))
    except Exception as e:
        print(p, 'err', e)
print('landscape comps', len(L.get_components_by_class(unreal.LandscapeComponent)))
proxies = [a for a in acts if a.get_class().get_name() == 'LandscapeStreamingProxy']
mn = [1e9, 1e9]; mx = [-1e9, -1e9]
for p in proxies:
    o, e = p.get_actor_bounds(False)
    mn = [min(mn[0], o.x - e.x), min(mn[1], o.y - e.y)]
    mx = [max(mx[0], o.x + e.x), max(mx[1], o.y + e.y)]
print('proxies', len(proxies), 'xy min', mn, 'max', mx)
RL = unreal.RenderingLibrary
for n in ('import_file_as_texture2d', 'create_render_target2d', 'draw_material_to_render_target',
          'begin_draw_canvas_to_render_target', 'export_render_target', 'read_render_target_raw_uv'):
    print('RenderingLibrary.' + n, hasattr(RL, n))
print('LandscapeEditorSubsystem', hasattr(unreal, 'LandscapeEditorSubsystem'))
if hasattr(unreal, 'LandscapeEditorSubsystem'):
    print([m for m in dir(unreal.LandscapeEditorSubsystem) if not m.startswith('_')])
print('WaterBodyLake', hasattr(unreal, 'WaterBodyLake'), 'WaterBodyRiver', hasattr(unreal, 'WaterBodyRiver'))
