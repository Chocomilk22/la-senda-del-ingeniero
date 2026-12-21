# id: 20
# Inventario de lo nuevo: superficies y árboles (Hornbeam).
import unreal
ar = unreal.AssetRegistryHelpers.get_asset_registry()
for a in sorted(ar.get_assets_by_path('/Game', recursive=True), key=lambda a: str(a.package_name)):
    pn = str(a.package_name); cl = str(a.asset_class_path.asset_name)
    if not any(k in pn for k in ('Surfaces', 'Hornbeam', 'hornbeam', 'Tree', 'tree', 'Megaplant')) or 'Bracken' in pn:
        continue
    if cl in ('Skeleton', 'MaterialInstanceConstant') :
        continue
    extra = ''
    if cl == 'StaticMesh':
        m = unreal.load_asset(pn); b = m.get_bounding_box()
        extra = 'size_cm=(%.0f,%.0f,%.0f) nanite=%s lods=%d' % (b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z,
                                                             m.get_editor_property('nanite_settings').enabled, m.get_num_lods())
    print(cl, pn, extra)
