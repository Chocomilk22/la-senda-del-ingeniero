# Vestido del Valle: texturas de suelo CC0 (Poly Haven), instancia del material, árboles y rocas.
import unreal, os, urllib.request, json, math
EAL = unreal.EditorAssetLibrary
AT = unreal.AssetToolsHelpers.get_asset_tools()
TDIR = '/Game/Senda/Terrain/PolyHaven'
PH = 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/{id}/{id}_{m}_2k.jpg'


def polyhaven(out, pid):
    """Descarga diff / nor_dx / arm 2K e importa con los ajustes correctos. Devuelve {B,N,ORM}."""
    res = {}
    for m, key in (('diff', 'B'), ('nor_dx', 'N'), ('arm', 'ORM')):
        name = 'T_%s_%s' % (pid, key)
        path = TDIR + '/' + name
        if not EAL.does_asset_exist(path):
            f = os.path.join(out, '%s_%s.jpg' % (pid, m))
            if not os.path.exists(f):
                req = urllib.request.Request(PH.format(id=pid, m=m), headers={'User-Agent': 'senda-ue5'})
                open(f, 'wb').write(urllib.request.urlopen(req, timeout=60).read())
            t = unreal.AssetImportTask(); t.filename = f; t.destination_path = TDIR; t.destination_name = name
            t.automated = True; t.replace_existing = True; t.save = True
            AT.import_asset_tasks([t])
        tex = unreal.load_asset(path)
        if key == 'N':
            tex.set_editor_property('compression_settings', unreal.TextureCompressionSettings.TC_NORMALMAP)
            tex.set_editor_property('srgb', False)
        elif key == 'ORM':
            tex.set_editor_property('compression_settings', unreal.TextureCompressionSettings.TC_MASKS)
            tex.set_editor_property('srgb', False)
        EAL.save_asset(path)
        res[key] = tex
    return res


def material_instance(parent, name, slots, tints):
    path = '/Game/Senda/Terrain/' + name
    if EAL.does_asset_exist(path):
        EAL.delete_asset(path)
    mi = AT.create_asset(name, '/Game/Senda/Terrain', unreal.MaterialInstanceConstant, unreal.MaterialInstanceConstantFactoryNew())
    MEL = unreal.MaterialEditingLibrary
    MEL.set_material_instance_parent(mi, parent)
    for k, tx in slots.items():
        for ch, t in tx.items():
            MEL.set_material_instance_texture_parameter_value(mi, k + '_' + ch, t)
    for k, c in tints.items():
        MEL.set_material_instance_vector_parameter_value(mi, k + '_Tinte', unreal.LinearColor(c[0], c[1], c[2], 1))
    MEL.update_material_instance(mi)
    EAL.save_asset(path)
    return mi


def ground_z(S, x, y):
    z = S.ground_z(x, y)
    return z


def nanite_on(mesh_path):
    m = unreal.load_asset(mesh_path)
    ns = m.get_editor_property('nanite_settings')
    if not ns.enabled:
        ns.enabled = True
        m.set_editor_property('nanite_settings', ns)
        EAL.save_asset(mesh_path)
    return m


def plant(S, mesh, items, label, folder, sink=30.0, max_slope_ok=True):
    """items: [x, y, yaw, escala]. Un StaticMeshActor por elemento, en una carpeta del Outliner."""
    n = 0
    for x, y, yaw, sc in items:
        z = S.ground_z(x, y)
        if z is None or z < 40:
            continue
        a = unreal.EditorLevelLibrary.spawn_actor_from_object(mesh, unreal.Vector(x, y, z - sink * sc), unreal.Rotator(0, 0, yaw))
        a.set_actor_scale3d(unreal.Vector(sc, sc, sc))
        a.set_actor_label('%s_%03d' % (label, n))
        a.set_folder_path(folder)
        n += 1
    return n
