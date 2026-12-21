# Material del terreno del Valle + hierba automática (LandscapeGrassType) · por script.
import unreal
MEL = unreal.MaterialEditingLibrary
AT = unreal.AssetToolsHelpers.get_asset_tools()
EAL = unreal.EditorAssetLibrary
DIR = '/Game/Senda/Terrain'

ROCK = '/Game/Fab/Megascans/Surfaces/Rock_Cliff_xccibbi/Medium/xccibbi_tier_2/Textures/T_xccibbi_2K_'
SURF = {  # ranura -> prefijo de texturas Megascans (B, N, ORM). Se cambian en la instancia cuando lleguen.
    'G': ROCK, 'F': ROCK, 'S': ROCK, 'R': ROCK,
}


def _new(cls, name, factory):
    p = DIR + '/' + name
    if EAL.does_asset_exist(p):
        EAL.delete_asset(p)
    return AT.create_asset(name, DIR, cls, factory)


def _tex(p):
    return unreal.load_asset(p)


def build_material(biome_tex, grass_types):
    m = _new(unreal.Material, 'M_Valle_Terreno', unreal.MaterialFactoryNew())
    X = [0]

    def nd(cls, x, y, **kw):
        e = MEL.create_material_expression(m, cls, x, y)
        for k, v in kw.items():
            e.set_editor_property(k, v)
        return e

    def con(a, ao, b, bi):
        if not MEL.connect_material_expressions(a, ao, b, bi):
            print('  conexión fallida', a.get_name(), ao, '->', b.get_name(), bi)

    shared = unreal.SamplerSourceMode.SSM_WRAP_WORLD_GROUP_SETTINGS
    uv = {}
    for k, sc in (('G', 3.0), ('F', 2.5), ('S', 2.0), ('R', 7.0), ('M', 2017.0)):
        uv[k] = nd(unreal.MaterialExpressionLandscapeLayerCoords, -2200, {'G': -900, 'F': -300, 'S': 300, 'R': 900, 'M': 1500}[k], mapping_scale=sc)

    samp = {}
    y = -1000
    for k in ('G', 'F', 'S', 'R'):
        for ch, st in (('B', unreal.MaterialSamplerType.SAMPLERTYPE_COLOR), ('N', unreal.MaterialSamplerType.SAMPLERTYPE_NORMAL),
                       ('ORM', unreal.MaterialSamplerType.SAMPLERTYPE_MASKS)):
            t = _tex(SURF[k] + ch)
            s = nd(unreal.MaterialExpressionTextureSampleParameter2D, -1800, y, parameter_name=k + '_' + ch, texture=t,
                   sampler_type=st, sampler_source=shared, group=k)
            con(uv[k], '', s, 'UVs')
            samp[k + ch] = s
            y += 200
    # máscaras
    bio = nd(unreal.MaterialExpressionTextureSampleParameter2D, -1800, 1500, parameter_name='Biomas', texture=biome_tex,
             sampler_type=unreal.MaterialSamplerType.SAMPLERTYPE_MASKS, sampler_source=shared)
    con(uv['M'], '', bio, 'UVs')
    vn = nd(unreal.MaterialExpressionVertexNormalWS, -1800, 1750)
    wp = nd(unreal.MaterialExpressionWorldPosition, -1800, 1850)
    tint = {}
    for k, c in (('G', (1, 1, 1)), ('F', (1, 1, 1)), ('S', (0.62, 0.6, 0.58)), ('R', (1, 1, 1))):
        tint[k] = nd(unreal.MaterialExpressionVectorParameter, -1500, {'G': -1100, 'F': -500, 'S': 100, 'R': 700}[k],
                     parameter_name=k + '_Tinte', default_value=unreal.LinearColor(c[0], c[1], c[2], 1), group=k)

    def custom(x, y, name, inputs, code, otype=unreal.CustomMaterialOutputType.CMOT_FLOAT4):
        c = nd(unreal.MaterialExpressionCustom, x, y, code=code, output_type=otype, description=name)
        ins = []
        for n, _, _ in inputs:
            ci = unreal.CustomInput(); ci.set_editor_property('input_name', n); ins.append(ci)
        c.set_editor_property('inputs', ins)
        for n, e, o in inputs:
            con(e, o, c, n)
        return c

    masks = custom(-1300, 1600, 'Mascaras', [('Nrm', vn, ''), ('Bio', bio, ''), ('WP', wp, '')], '''
float nz = Nrm.z;
float h = WP.z / 100.0;
float rock = saturate((0.80 - nz) / 0.12);
rock = saturate(rock + saturate((h - 150.0) / 50.0) * saturate((0.93 - nz) / 0.1));
float forest = Bio.r * (1 - rock);
float shore = Bio.g * (1 - rock);
return float4(rock, forest, shore, Bio.b);''')
    gw = custom(-1300, 1900, 'PesosHierba', [('Msk', masks, ''), ('WP', wp, '')], '''
float h = WP.z / 100.0;
float rock = Msk.r, forest = Msk.g, shore = Msk.b, flw = Msk.a;
float dry = 1 - saturate((h - 0.2) / 0.6);           // bajo el agua no crece nada
float meadow = (1 - rock) * (1 - forest * 0.75) * (1 - shore) * (1 - dry) * (1 - saturate((h - 160.0) / 40.0));
float reeds = shore * saturate(1 - abs(h - 0.55) / 0.9);
float under = forest * (1 - rock) * (1 - dry);
return float4(meadow, flw * (1 - rock) * (1 - dry), reeds, under);''')

    def mask(e, ch, x, y):
        cm = nd(unreal.MaterialExpressionComponentMask, x, y, r=ch == 'r', g=ch == 'g', b=ch == 'b', a=ch == 'a')
        con(e, '', cm, '')
        return cm
    mR, mF, mS = mask(masks, 'r', -1000, 1500), mask(masks, 'g', -1000, 1600), mask(masks, 'b', -1000, 1700)

    def mul(a, ao, b, bo, x, y):
        e = nd(unreal.MaterialExpressionMultiply, x, y); con(a, ao, e, 'A'); con(b, bo, e, 'B'); return e

    def chain(ch, x0, y0, tinted):
        cur = None
        srcs = {}
        for k in ('G', 'F', 'S', 'R'):
            s = samp[k + ch]
            srcs[k] = mul(s, 'RGB', tint[k], '', x0 - 200, y0 + 100 * len(srcs)) if tinted else s
        out = srcs['G']
        for k, msk in (('F', mF), ('S', mS), ('R', mR)):
            l = nd(unreal.MaterialExpressionLinearInterpolate, x0, y0 + {'F': 0, 'S': 150, 'R': 300}[k])
            con(out, '' if (tinted or out is not srcs['G']) else 'RGB', l, 'A')
            con(srcs[k], '' if tinted else 'RGB', l, 'B')
            con(msk, '', l, 'Alpha')
            out = l
        return out
    bc = chain('B', -500, -900, True)
    nm = chain('N', -500, -300, False)
    orm = chain('ORM', -500, 300, False)
    # variación macro (dos escalas) sobre el color
    noise_t = unreal.load_asset('/Engine/EngineMaterials/Good64x64TilingNoiseHighFreq')
    if noise_t:
        u1 = nd(unreal.MaterialExpressionLandscapeLayerCoords, -900, -1300, mapping_scale=37.0)
        u2 = nd(unreal.MaterialExpressionLandscapeLayerCoords, -900, -1200, mapping_scale=210.0)
        n1 = nd(unreal.MaterialExpressionTextureSample, -700, -1300, texture=noise_t, sampler_source=shared,
                sampler_type=unreal.MaterialSamplerType.SAMPLERTYPE_LINEAR_GRAYSCALE)
        n2 = nd(unreal.MaterialExpressionTextureSample, -700, -1150, texture=noise_t, sampler_source=shared,
                sampler_type=unreal.MaterialSamplerType.SAMPLERTYPE_LINEAR_GRAYSCALE)
        con(u1, '', n1, 'UVs'); con(u2, '', n2, 'UVs')
        bc = custom(-200, -1100, 'VariacionMacro', [('C', bc, ''), ('A', n1, 'R'), ('B', n2, 'R')],
                    'return C * lerp(0.82, 1.12, A * 0.5 + B * 0.5);', unreal.CustomMaterialOutputType.CMOT_FLOAT3)
    MEL.connect_material_property(bc, '', unreal.MaterialProperty.MP_BASE_COLOR)
    MEL.connect_material_property(nm, '', unreal.MaterialProperty.MP_NORMAL)
    for ch, prop in (('r', unreal.MaterialProperty.MP_AMBIENT_OCCLUSION), ('g', unreal.MaterialProperty.MP_ROUGHNESS)):
        MEL.connect_material_property(mask(orm, ch, -200, 400 + (0 if ch == 'r' else 100)), '', prop)
    # hierba automática
    go = nd(unreal.MaterialExpressionLandscapeGrassOutput, -200, 1900)
    gis = []
    for n, g in grass_types:
        gi = unreal.GrassInput(); gi.set_editor_property('name', n); gi.set_editor_property('grass_type', g); gis.append(gi)
    go.set_editor_property('grass_types', gis)
    for (n, g), ch in zip(grass_types, 'rgba'):
        con(mask(gw, ch, -600, 2000 + 'rgba'.index(ch) * 100), '', go, n)
    MEL.recompile_material(m)
    EAL.save_asset(m.get_path_name())
    return m


def grass_type(name, entries):
    """entries: [(mesh_path, densidad por 10 m², cull_cm, (smin, smax))]"""
    fac = getattr(unreal, 'LandscapeGrassTypeFactory', None)
    if fac is None:
        raise RuntimeError('no hay LandscapeGrassTypeFactory en Python')
    g = _new(unreal.LandscapeGrassType, name, fac())
    vs = []
    for mesh, dens, cull, sc in entries:
        v = unreal.GrassVariety()
        v.set_editor_property('grass_mesh', unreal.load_asset(mesh))
        v.set_editor_property('grass_density', unreal.PerPlatformFloat(default=dens))
        v.set_editor_property('start_cull_distance', unreal.PerPlatformInt(default=int(cull * 0.6)))
        v.set_editor_property('end_cull_distance', unreal.PerPlatformInt(default=int(cull)))
        v.set_editor_property('random_rotation', True)
        v.set_editor_property('align_to_surface', True)
        v.set_editor_property('scaling', unreal.GrassScaling.UNIFORM)
        v.set_editor_property('scale_x', unreal.FloatInterval(sc[0], sc[1]))
        v.set_editor_property('placement_jitter', 1.0)
        vs.append(v)
    g.set_editor_property('grass_varieties', vs)
    EAL.save_asset(g.get_path_name())
    return g
