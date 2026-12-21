# id: 14
# Inventario de lo descargado de Fab (sin los materiales base), con tamaño y texturas.
import unreal
ar = unreal.AssetRegistryHelpers.get_asset_registry()
base = ('/Game/Fab/MaterialFunctions', '/Game/Fab/Textures/Standard', '/Game/Fab/Textures/VT', '/Game/Fab/Materials',
        '/Game/Fab/MaterialParameterCollection')
for a in sorted(ar.get_assets_by_path('/Game', recursive=True), key=lambda a: str(a.package_name)):
    pn = str(a.package_name); cl = str(a.asset_class_path.asset_name)
    if pn.startswith('/Game/Senda') or '__External' in pn or pn.startswith(base):
        continue
    extra = ''
    if cl == 'StaticMesh':
        m = unreal.load_asset(pn)
        b = m.get_bounding_box()
        nan = m.get_editor_property('nanite_settings').enabled if hasattr(m, 'get_editor_property') else '?'
        extra = 'size_cm=(%.0f,%.0f,%.0f) nanite=%s mats=%s' % (b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z, nan,
                                                              [str(s.material_interface.get_name()) if s.material_interface else None for s in m.static_materials][:3])
    if cl == 'Texture2D':
        t = unreal.load_asset(pn); extra = '%dx%d' % (t.blueprint_get_size_x(), t.blueprint_get_size_y())
    print(cl, pn, extra)
