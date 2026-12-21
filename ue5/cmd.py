# id: 9
# Diagnóstico: capas de edición del Landscape y firma de la importación.
import unreal, pydoc
L = [a for a in unreal.EditorLevelLibrary.get_all_level_actors() if a.get_class().get_name() == 'Landscape'][0]
print(pydoc.render_doc(L.landscape_import_heightmap_from_render_target, renderer=pydoc.plaintext)[:1500])
print([m for m in dir(L) if 'layer' in m.lower() or 'edit' in m.lower()])
for m in ('get_edit_layers_count', 'get_layer_count', 'get_edit_layer_names'):
    if hasattr(L, m):
        try:
            print(m, getattr(L, m)())
        except Exception as e:
            print(m, 'err', e)
for p in ('edit_layers', 'landscape_edit_layers', 'can_have_layers_content'):
    try:
        v = L.get_editor_property(p); print(p, v)
        for it in (v or []):
            print('  ', it)
    except Exception as e:
        print(p, 'err', e)
