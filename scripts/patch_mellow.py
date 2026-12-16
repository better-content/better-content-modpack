#!/usr/bin/env python3
"""Rebuild the local shader from the unmodified Modrinth PBhzx8fG ZIP (one argument)."""
from copy import copy
from hashlib import sha512
from pathlib import Path
import re
import sys
from zipfile import ZipFile, ZIP_DEFLATED

UPSTREAM = ('62a1892563f27fc1ae66e047d52f2b9979c7a67c5dab3ad14089aac721f840d3'
            'f663e5b7903de0b21fe3c1798eb5eb698b867483cc32f405153803ee05e898c6')
OUTPUT = Path(__file__).resolve().parents[1] / 'shaderpacks/Mellow-v3.5.1.zip'
PROGRAMS = ('dh_terrain', 'dh_water', 'gbuffers_terrain', 'gbuffers_water',
            'gbuffers_entities', 'gbuffers_textured_lit', 'clrwl_gbuffers')

# The optimized release inlines the library into each program. Keep both in sync.
COVERAGE = '''// Better Content: DH runs first. Its input is the current terrain draw list;
// vanilla can instead verify what DH actually wrote at this pixel.
#ifdef DH_TERRAIN
    uniform sampler2D bcVanillaSections;
    bool bc_vanilla_ready();
#elif defined DISTANT_HORIZONS && !defined VOXY
    uniform sampler2D colortex10;
    #ifdef BC_TRANSLUCENT
        bool bc_wants_water();
    #endif
    #if TAA_MODE >= 2
        uniform vec2 taaJitter;
    #endif
#endif

float bc_live_depth(sampler2D DepthTex, vec2 Pixel) {
    if (any(notEqual(textureSize(DepthTex, 0), ivec2(round(1.0 / resolutionInv))))) return 1.0;
    return texelFetch(DepthTex, ivec2(Pixel), 0).r;
}

#if defined DISTANT_HORIZONS && !defined VOXY && !defined DH_TERRAIN
// Cleared each frame: absent, terrain, translucent, water, sole opaque surface.
int bc_layer(vec2 Pixel) {
    return int(round(texelFetch(colortex10, ivec2(Pixel), 0).r * 4.0));
}
#endif

bool bc_has_replacement(vec3 PlayerPos, vec2 Pixel, float Depth, bool OtherIsDH) {
#ifdef DH_TERRAIN
    return bc_vanilla_ready();
#elif defined DISTANT_HORIZONS && !defined VOXY
    if (!(Depth > 0.0 && Depth < 1.0)) return false;
    int Layer = bc_layer(Pixel);
    if (Layer == 0 || Layer == 4) return false;
    // Terrain uses an unjittered varying, while water reconstructs both positions.
    #if TAA_MODE >= 2 && !defined BC_TRANSLUCENT
        Pixel -= 0.5 * taaJitter / resolutionInv;
    #endif
    vec3 OtherView = screen_view(vec3(Pixel * resolutionInv, Depth), OtherIsDH);
    vec3 OtherPos = view_player(OtherView, OtherIsDH);
    #ifdef GBUFFERS_TERRAIN
        // Looking down, a lower LOD in the same column need not be this surface.
        if (Layer == 1 && OtherPos.y < PlayerPos.y - 1.0) return false;
    #endif
    #ifdef BC_TRANSLUCENT
        if (Layer != (bc_wants_water() ? 3 : 2)) return false;
        if (Layer == 3) {
            // LOD water is rounded up; tolerate a small edge crossing on the same surface.
            if (abs(OtherPos.y - PlayerPos.y) > 1.0) return false;
            if (distance(OtherPos.xz, PlayerPos.xz) < 2.0) return true;
        }
    #endif
    // A distant hillside behind a gap is not coverage for the missing column.
    vec2 Origin = mod(cameraPosition.xz, 16.0) + gbufferModelViewInverse[3].xz;
    return all(equal(floor((Origin + PlayerPos.xz) / 16.0), floor((Origin + OtherPos.xz) / 16.0)));
#else
    return false;
#endif
}

#if defined DISTANT_HORIZONS && !defined VOXY && (defined GBUFFERS_TERRAIN || defined BC_TRANSLUCENT)
bool transition_to_dh(vec3 PlayerPos, const bool IsDHPass, float Dither);

bool bc_behind_fallback(vec2 Pixel, float ViewZ) {
    // DH writes a different depth buffer. Keep later terrain and water behind
    // the opaque foreground, including pixels that just faded over to DH.
    int Layer = bc_layer(Pixel);
    if (Layer != 4 && Layer != 1) return false;
    float Depth = bc_live_depth(dhDepthTex0, Pixel);
    if (!(Depth > 0.0 && Depth < 1.0)) return false;
    vec2 UV = Pixel * resolutionInv;
    #if TAA_MODE >= 2
        UV -= 0.5 * taaJitter;
    #endif
    vec3 DHView = screen_view(vec3(UV, Depth), true);
    if (DHView.z <= ViewZ + 0.02) return false;
    // Test the foreground's fade, not the rear fragment's distance or column.
    return Layer == 4 || transition_to_dh(view_player(DHView, true), false, dither(Pixel));
}
#endif

'''

# Defined after the varyings. Use the interpolated position, not main's jittered
# screen-space reconstruction. Step inside the owning face past DH's 0.01 offset.
DH_INPUT = '''flat in int bcLayer;
bool bc_vanilla_ready() {
    ivec2 Size = textureSize(bcVanillaSections, 0);
    int Side = Size.x;
    // Without the client bridge use Mellow's stock near discard, never ghost LODs.
    if (Side < 8 || Side > 72 || Size.y != Side * Side) return true;
    vec3 Relative = view_player(ViewPos - Normal * 0.02, true) + gbufferModelViewInverse[3].xyz;
    ivec3 Cell = ivec3(floor((mod(cameraPosition, 16.0) + Relative) / 16.0)) + Side / 2;
    if (any(lessThan(Cell, ivec3(0))) || any(greaterThanEqual(Cell, ivec3(Side)))) return false;
    ivec2 Index = ivec2(Cell.x, Cell.z + Side * Cell.y);
    int Passes = int(round(texelFetch(bcVanillaSections, Index, 0).r * 255.0));
    return (Passes & (bcLayer == 1 ? 1 : 2)) != 0;
}

/* RENDERTARGETS:0,10 */
/*
const int colortex10Format = R8;
*/
const bool colortex10Clear = true;
const vec4 colortex10ClearColor = vec4(0.0, 0.0, 0.0, 0.0);
layout(location = 1) out vec4 bcCoverage;'''


def patch_dh_vertex(name, source):
    # DH can submit water in the opaque pass when transparency is disabled.
    layer = 1 if name == 'dh_terrain' else 2
    return source.replace('void main() {', 'flat out int bcLayer;\nvoid main() {').replace(
        '    init_generic();', f'    init_generic();\n    bcLayer = dhMaterialId == DH_BLOCK_WATER ? 3 : {layer};')


def patch(name, source):
    marker = 'bool transition_to_dh('
    source = source.replace(marker, COVERAGE + marker)
    if name == 'distant_horizons':
        return source

    dh = name.startswith('dh_')
    if dh:
        source = source.replace('/* DRAWBUFFERS:0 */', DH_INPUT)
        # Alpha one replaces the marker even when the color output is blended.
        # A sole opaque surface owns depth even in and beyond the dither band.
        layer = 'bc_vanilla_ready() ? bcLayer : 4' if name == 'dh_terrain' else 'bcLayer'
        anchor = '    float Dither = dither(gl_FragCoord.xy);'
        source = source.replace(anchor, anchor + f'\n    bcCoverage = vec4(float({layer}) / 4.0, 0.0, 0.0, 1.0);')
    elif name == 'gbuffers_water':
        source = '#define BC_TRANSLUCENT\n' + source.replace(
            'void main() {', 'bool bc_wants_water() { return material == 10001; }\nvoid main() {')
    sampler = 'depthtex0' if dh else 'dhDepthTex0'
    if f'uniform sampler2D {sampler};' not in source:
        opaque = f'uniform sampler2D {sampler[:-1]}1;'
        source = source.replace(opaque, f'uniform sampler2D {sampler};\n    {opaque}')

    if name in ('gbuffers_terrain', 'gbuffers_water'):
        anchor = '    if (transition_to_dh(PlayerPos, false, Dither)) {'
        source = source.replace(anchor, '    if (bc_behind_fallback(gl_FragCoord.xy, ViewPos.z)) discard;\n' + anchor)

    if name == 'gbuffers_textured_lit':
        # DH has no replacement for Weather2 cloud particles.
        gate = '#if (defined DISTANT_HORIZONS) && (!defined VOXY)'
        source = source.replace(gate, gate + ' && (!defined MELLOW_PARTICLE_PASS)')

    # The DH solid variant uses only the section signal (the unused depth argument folds away).
    depth = f'bc_live_depth({sampler}, gl_FragCoord.xy)'
    if name == 'dh_water':
        # Stock rejects water over any vanilla depth. If no vanilla water is
        # scheduled, only a true foreground occluder may hide the sole surface.
        source = source.replace('    if (!transition_to_dh(', f'    float Depth = {depth};\n    if (!transition_to_dh(')
        source = source.replace('    float Depth = texture(depthtex0, ScreenPos.xy).x;\n\n    if(Depth < 1) {',
                                '    if (Depth > 0.0 && Depth < 1.0 && bc_vanilla_ready()) discard;\n'
                                '    if (Depth > 0.0 && Depth < 1.0 && screen_view(vec3(ScreenPos.xy, Depth), false).z >= ViewPos.z) {')
        depth = 'Depth'
    guard = f'bc_has_replacement(PlayerPos, gl_FragCoord.xy, {depth}, {str(not dh).lower()})'
    source, count = re.subn(r'(if \(!?transition_to_dh\(PlayerPos, \w+, Dither\)\) \{\n)([ \t]+)discard;',
                            rf'\g<1>\g<2>if ({guard}) {{\n\g<2>    discard;\n\g<2>}}', source)
    if count != 1:
        raise ValueError(f'Expected one DH discard in {name}')
    return source


def build(upstream):
    if sha512(upstream.read_bytes()).hexdigest() != UPSTREAM:
        raise ValueError('Expected the original Mellow 3.5.1 archive from Modrinth PBhzx8fG')
    paths = {f'shaders/program/{name}.fsh' for name in PROGRAMS} | {'shaders/lib/distant_horizons.glsl'}
    with ZipFile(upstream) as src, ZipFile(OUTPUT, 'w', ZIP_DEFLATED, compresslevel=9) as out:
        for entry in src.infolist():
            data = src.read(entry)
            if entry.filename in paths:
                data = patch(Path(entry.filename).stem, data.decode()).encode()
            elif entry.filename in ('shaders/program/dh_terrain.vsh', 'shaders/program/dh_water.vsh'):
                data = patch_dh_vertex(Path(entry.filename).stem, data.decode()).encode()
            out.writestr(copy(entry), data)
        for ext in ('vsh', 'fsh'):
            base = copy(src.getinfo('shaders/world0/gbuffers_textured_lit.' + ext))
            wrapper = src.read(base)
            if ext == 'fsh':
                wrapper = wrapper.replace(b'#include', b'#define MELLOW_PARTICLE_PASS\n#include')
            base.filename = 'shaders/world0/gbuffers_particles.' + ext
            out.writestr(base, wrapper)


if __name__ == '__main__':
    build(Path(sys.argv[1]))
