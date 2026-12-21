# id: 2
# Plugins disponibles en el motor, GPU, y prueba de captura del viewport.
import unreal, os, glob, json, re
eng = unreal.Paths.convert_relative_path_to_full(unreal.Paths.engine_dir())
print('engine_dir', eng)
want = re.compile(r'fab|metahuman|vegetation|movierender|toolset|assistant|mcp|pcg|water|geometryscript|scripting|landmass|chaosvehicle|motionmatch|poseSearch|animtoolkit|gameplaycamera|mover|statetree|smartobject|niagara', re.I)
found = []
for p in glob.glob(os.path.join(eng, 'Plugins', '**', '*.uplugin'), recursive=True):
    n = os.path.splitext(os.path.basename(p))[0]
    if want.search(n):
        found.append((n, os.path.relpath(p, eng)))
en = set(unreal.PluginBlueprintLibrary.get_enabled_plugin_names())
for n, rel in sorted(found):
    print('%s %-42s %s' % ('ON ' if n in en else 'off', n, rel))
# GPU / RHI desde el log
logs = glob.glob(os.path.join(unreal.Paths.convert_relative_path_to_full(unreal.Paths.project_log_dir()), '*.log'))
logs.sort(key=os.path.getmtime)
if logs:
    for line in open(logs[-1], encoding='utf-8', errors='ignore'):
        if re.search(r'Adapter Name|RHI.*D3D|Chosen D3D|DedicatedVideoMemory|Driver Version|GPU', line):
            print('LOG', line.strip()[:200])
# Módulos Python de herramientas de edición
for m in ('toolset_registry',):
    try:
        __import__(m); print('py-mod', m, 'OK')
    except Exception as e:
        print('py-mod', m, 'NO', e)
print('BlueprintEditorLibrary', hasattr(unreal, 'BlueprintEditorLibrary'))
print('SubobjectDataSubsystem', hasattr(unreal, 'SubobjectDataSubsystem'))
# Captura de prueba
shots = os.path.join(SENDA_OUT, 'shots'); os.makedirs(shots, exist_ok=True)
unreal.AutomationLibrary.take_high_res_screenshot(1920, 1080, os.path.join(shots, 'prueba_2.png'))
print('captura pedida', shots)
