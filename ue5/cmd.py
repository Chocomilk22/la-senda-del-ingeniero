# id: 3
# Activa plugins para el corte vertical y lista las herramientas de EditorToolset.
import unreal, os, json, glob
proj = unreal.Paths.convert_relative_path_to_full(unreal.Paths.get_project_file_path())
d = json.load(open(proj, encoding='utf-8'))
have = {p['Name'] for p in d.get('Plugins', [])}
add = ['ToolsetRegistry', 'EditorToolset', 'PCGToolset', 'NiagaraToolsets', 'StateTreeToolset',
       'MetaHumanCharacter', 'PoseSearch', 'MovieRenderPipeline', 'ProceduralVegetationEditor',
       'PCGGeometryScriptInterop']
for n in add:
    if n not in have:
        d.setdefault('Plugins', []).append({'Name': n, 'Enabled': True})
json.dump(d, open(proj, 'w', encoding='utf-8'), indent='\t')
print('uproject plugins:', [p['Name'] for p in d['Plugins']])

eng = unreal.Paths.convert_relative_path_to_full(unreal.Paths.engine_dir())
for plug in ('ToolsetRegistry', 'Toolsets/EditorToolset'):
    base = os.path.join(eng, 'Plugins', 'Experimental', plug)
    for p in sorted(glob.glob(os.path.join(base, '**', '*.py'), recursive=True))[:80]:
        print('py', os.path.relpath(p, base))
    for p in sorted(glob.glob(os.path.join(base, 'Source', '**', '*.h'), recursive=True)):
        n = os.path.basename(p)
        if 'Tool' in n:
            print('h', os.path.relpath(p, base))
