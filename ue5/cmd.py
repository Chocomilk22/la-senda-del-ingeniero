# id: 1
# Inventario: proyecto, motor, GPU, plugins clave y contenido existente.
import unreal
print('motor', unreal.SystemLibrary.get_engine_version())
print('proyecto', unreal.Paths.get_project_file_path())
print('rhi', unreal.SystemLibrary.get_rendering_device_name() if hasattr(unreal.SystemLibrary, 'get_rendering_device_name') else '?')
for n in ('r.DynamicGlobalIlluminationMethod', 'r.ReflectionMethod', 'r.Nanite', 'r.Shadow.Virtual.Enable', 'r.RayTracing'):
    try:
        print(n, unreal.SystemLibrary.get_console_variable_int_value(n))
    except Exception as e:
        print(n, 'err', e)
ar = unreal.AssetRegistryHelpers.get_asset_registry()
assets = ar.get_assets_by_path('/Game', recursive=True)
by = {}
for a in assets:
    c = str(a.asset_class_path.asset_name)
    by.setdefault(c, []).append(str(a.package_name))
print('assets /Game:', len(assets))
for c, l in sorted(by.items(), key=lambda x: -len(x[1])):
    print(' %-28s %4d  %s' % (c, len(l), ', '.join(l[:4])))
w = unreal.EditorLevelLibrary.get_editor_world()
print('nivel abierto', w.get_path_name() if w else None)
acts = unreal.EditorLevelLibrary.get_all_level_actors()
print('actores', len(acts))
cnt = {}
for a in acts:
    cnt[a.get_class().get_name()] = cnt.get(a.get_class().get_name(), 0) + 1
print(sorted(cnt.items(), key=lambda x: -x[1])[:25])
pm = unreal.PluginBlueprintLibrary if hasattr(unreal, 'PluginBlueprintLibrary') else None
if pm:
    en = pm.get_enabled_plugin_names()
    for k in ('PythonScriptPlugin', 'MetaHuman', 'MetaHumanCharacter', 'Water', 'PCG', 'Fab', 'Bridge', 'ModelingToolsEditorMode', 'GameplayAbilities', 'EnhancedInput', 'MovieRenderPipeline', 'ProceduralVegetationEditor', 'Landmass', 'Text3D'):
        print('plugin', k, k in en)
