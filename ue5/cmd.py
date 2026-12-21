# id: 4
# Comprueba motor (copia del launcher), plugins cargados y herramientas registradas.
import unreal, os, glob
eng = unreal.Paths.convert_relative_path_to_full(unreal.Paths.engine_dir())
print('engine_dir', eng)
en = set(unreal.PluginBlueprintLibrary.get_enabled_plugin_names())
for k in ('Fab', 'Bridge', 'MegascansPlugin', 'ToolsetRegistry', 'EditorToolset', 'PCGToolset', 'NiagaraToolsets',
          'StateTreeToolset', 'MetaHumanCharacter', 'PoseSearch', 'MovieRenderPipeline', 'ProceduralVegetationEditor',
          'PCGGeometryScriptInterop', 'PythonScriptPlugin', 'Water', 'PCG'):
    print('plugin %-28s %s' % (k, k in en))
try:
    import toolset_registry
    print('toolset_registry', [n for n in dir(toolset_registry) if not n.startswith('_')][:40])
except Exception as e:
    print('toolset_registry NO', e)
sub = None
if hasattr(unreal, 'ToolsetRegistrySubsystem'):
    for get in (unreal.get_editor_subsystem, unreal.get_engine_subsystem):
        try:
            sub = get(unreal.ToolsetRegistrySubsystem)
            if sub:
                break
        except Exception as e:
            print('subsystem err', e)
print('subsystem', sub)
if sub:
    print([m for m in dir(sub) if not m.startswith('_')][:60])
names = sorted(n for n in dir(unreal) if n.endswith('Tools') or n.endswith('Toolset'))
print('clases *Tools/*Toolset en unreal:', len(names))
print(', '.join(names))
print('Fab.uplugin', glob.glob(os.path.join(eng, 'Plugins', '**', 'Fab.uplugin'), recursive=True))
