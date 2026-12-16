#!/usr/bin/env python3
"""Check the shipped Mellow default and its ore lighting policy."""
import hashlib
from pathlib import Path
import re
import tomllib
import unittest
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
SHADER = 'shaderpacks/Mellow-v3.5.1.zip'
SETTINGS = SHADER + '.txt'


class OreGlowDisabledTests(unittest.TestCase):
    def test_only_lit_redstone_ore_gets_a_special_material(self):
        with ZipFile(ROOT / SHADER) as archive:
            self.assertIsNone(archive.testzip())
            mappings = archive.read('shaders/block.properties').decode().replace('\\\r\n', ' ').replace('\\\n', ' ')
        blocks = [block for row in mappings.splitlines() if row.startswith('block.')
                  for block in row.split('=', 1)[1].split()]
        self.assertEqual({block for block in blocks if '_ore' in block},
                         {'minecraft:redstone_ore:lit=true', 'minecraft:deepslate_redstone_ore:lit=true'})

    def test_overworld_particles_opt_out_of_dh_terrain_discard(self):
        with ZipFile(ROOT / SHADER) as archive:
            for ext in ('vsh', 'fsh'):
                wrapper = archive.read('shaders/world0/gbuffers_particles.' + ext).decode()
                base = archive.read('shaders/world0/gbuffers_textured_lit.' + ext).decode()
                flag = '#define MELLOW_PARTICLE_PASS\n'
                self.assertNotIn(flag, base)
                if ext == 'fsh':
                    self.assertIn(flag, wrapper.split('#include', 1)[0])
                    wrapper = wrapper.replace(flag, '', 1)
                self.assertEqual(wrapper, base)
            program = archive.read('shaders/program/gbuffers_textured_lit.fsh').decode()
            self.assertRegex(program, r'#if [^\n]+!defined MELLOW_PARTICLE_PASS\)\s+'
                                      r'if \(transition_to_dh\(PlayerPos, false, Dither\)\) \{\s+'
                                      r'if \(bc_has_replacement\(PlayerPos, gl_FragCoord.xy, '
                                      r'bc_live_depth\(dhDepthTex0, gl_FragCoord.xy\), true\)\) \{\s+'
                                      r'discard;\s+\}\s+\}\s+#endif')

    def test_mellow_uses_stock_dh_transition(self):
        # Preserve the stock decision and polarity; only the discard gains a coverage guard.
        stock = ('bool transition_to_dh(vec3 PlayerPos, const bool IsDHPass, float Dither) { '
                 'float Bias = float(IsDHPass) * far / 32; float Fade = Dither * 8; '
                 'return length(PlayerPos) > far - DH_CUTOFF - Bias + Fade; }')
        programs = ('dh_terrain', 'dh_water', 'gbuffers_terrain', 'gbuffers_water',
                    'gbuffers_entities', 'gbuffers_textured_lit', 'clrwl_gbuffers')
        with ZipFile(ROOT / SHADER) as archive:
            for path in ['shaders/lib/distant_horizons.glsl',
                         *(f'shaders/program/{name}.fsh' for name in programs)]:
                with self.subTest(path=path):
                    source = re.sub(r'//[^\n]*', '', archive.read(path).decode())
                    code = ' '.join(source.split())
                    self.assertEqual(code.count(stock), 1)
                    if path.endswith('.fsh'):
                        self.assertRegex(source, r'(?m)^#define DH_CUTOFF 16\b')
                        dh = Path(path).name.startswith('dh_')
                        condition = ('!transition_to_dh(PlayerPos, true, Dither)' if dh
                                     else 'transition_to_dh(PlayerPos, false, Dither)')
                        sampler = 'depthtex0' if dh else 'dhDepthTex0'
                        self.assertEqual(code.count(f'uniform sampler2D {sampler};'), 1)
                        depth = f'bc_live_depth({sampler}, gl_FragCoord.xy)'
                        if path.endswith('/dh_water.fsh'):
                            self.assertIn(f'float Depth = {depth};', code)
                            depth = 'Depth'
                        guard = f'bc_has_replacement(PlayerPos, gl_FragCoord.xy, {depth}, {str(not dh).lower()})'
                        self.assertEqual(code.count(f'if ({condition})'), 1)
                        self.assertEqual(code.count(f'if ({condition}) {{ if ({guard}) {{ discard; }} }}'), 1)
        self.assertNotRegex((ROOT / SETTINGS).read_text(), r'(?m)^\s*DH_CUTOFF\s*=')

    def test_fade_requires_live_depth_in_the_same_chunk_column(self):
        with ZipFile(ROOT / SHADER) as archive:
            lib = archive.read('shaders/lib/distant_horizons.glsl').decode()
            guard = lib[lib.index('float bc_live_depth('):lib.index('bool transition_to_dh(')]
            self.assertIn('textureSize(DepthTex, 0)', guard)
            self.assertIn('return texelFetch(DepthTex, ivec2(Pixel), 0).r;', guard)
            self.assertIn('if (!(Depth > 0.0 && Depth < 1.0)) return false;', guard)
            self.assertIn('screen_view(vec3(Pixel * resolutionInv, Depth), OtherIsDH)', guard)
            self.assertIn('view_player(OtherView, OtherIsDH)', guard)
            self.assertIn('mod(cameraPosition.xz, 16.0) + gbufferModelViewInverse[3].xz', guard)
            self.assertIn('return all(equal(floor((Origin + PlayerPos.xz) / 16.0), '
                          'floor((Origin + OtherPos.xz) / 16.0)));', guard)
            for path in archive.namelist():
                if path.startswith('shaders/program/') and path.endswith('.fsh'):
                    source = archive.read(path).decode()
                    if 'transition_to_dh(PlayerPos,' in source:
                        self.assertEqual(source.count(guard), 1, path)
            water = archive.read('shaders/program/dh_water.fsh').decode()
            self.assertNotIn('if(Depth < 1) {', water)
            self.assertIn('if (Depth > 0.0 && Depth < 1.0 && '
                          'screen_view(vec3(ScreenPos.xy, Depth), false).z >= ViewPos.z)', water)

    def test_dh_uses_the_owning_section_and_pass_not_the_seabed(self):
        with ZipFile(ROOT / SHADER) as archive:
            for program, other_layer in [('dh_terrain', 1), ('dh_water', 2)]:
                vertex = archive.read(f'shaders/program/{program}.vsh').decode()
                fragment = archive.read(f'shaders/program/{program}.fsh').decode()
                self.assertIn(f'bcLayer = dhMaterialId == DH_BLOCK_WATER ? 3 : {other_layer};', vertex)
                self.assertIn('uniform sampler2D bcVanillaSections;', fragment)
                self.assertRegex(fragment, r'bool bc_has_replacement\([^)]*\) \{\s*#ifdef DH_TERRAIN\s*'
                                           r'return bc_vanilla_ready\(\);')
                self.assertIn('view_player(ViewPos - Normal * 0.02, true)', fragment)
                self.assertIn('floor((mod(cameraPosition, 16.0) + Relative) / 16.0)', fragment)
                self.assertIn('ivec2(Cell.x, Cell.z + Side * Cell.y)', fragment)
                self.assertIn('Passes & (bcLayer == 1 ? 1 : 2)', fragment)
                self.assertIn('/* RENDERTARGETS:0,10 */', fragment)
                self.assertIn('const bool colortex10Clear = true;', fragment)
                self.assertEqual(fragment.count('bcCoverage = vec4('), 1)
            self.assertIn('if (Depth > 0.0 && Depth < 1.0 && bc_vanilla_ready()) discard;', fragment)

    def test_reverse_fade_requires_current_matching_dh_surface(self):
        with ZipFile(ROOT / SHADER) as archive:
            terrain = archive.read('shaders/program/dh_terrain.fsh').decode()
            self.assertIn('bcCoverage = vec4(float(bc_vanilla_ready() ? bcLayer : 4)', terrain)
            for name in ('gbuffers_terrain', 'gbuffers_water'):
                source = archive.read(f'shaders/program/{name}.fsh').decode()
                self.assertIn('texelFetch(colortex10, ivec2(Pixel), 0)', source)
                self.assertIn('if (Layer == 0 || Layer == 4) return false;', source)
                self.assertIn('if (bc_behind_fallback(gl_FragCoord.xy, ViewPos.z)) discard;', source)
                self.assertIn('Pixel -= 0.5 * taaJitter / resolutionInv;', source)
            self.assertIn('#define BC_TRANSLUCENT', source)
            self.assertIn('bool bc_wants_water() { return material == 10001; }', source)
            self.assertIn('if (Layer != (bc_wants_water() ? 3 : 2)) return false;', source)
            self.assertIn('if (abs(OtherPos.y - PlayerPos.y) > 1.0) return false;', source)

    def test_ascent_preserves_higher_terrain_and_occludes_rear_draws(self):
        with ZipFile(ROOT / SHADER) as archive:
            terrain = archive.read('shaders/program/gbuffers_terrain.fsh').decode()
            self.assertIn('#define GBUFFERS_TERRAIN', terrain)
            self.assertIn('if (Layer == 1 && OtherPos.y < PlayerPos.y - 1.0) return false;', terrain)
            for name in ('gbuffers_terrain', 'gbuffers_water'):
                with self.subTest(program=name):
                    source = archive.read(f'shaders/program/{name}.fsh').decode()
                    helper = source.split('bool bc_behind_fallback(', 1)[1].split('\n}', 1)[0]
                    self.assertIn('if (Layer != 4 && Layer != 1) return false;', helper)
                    self.assertIn('bc_live_depth(dhDepthTex0, Pixel)', helper)
                    self.assertIn('UV -= 0.5 * taaJitter;', helper)
                    self.assertIn('if (DHView.z <= ViewZ + 0.02) return false;', helper)
                    self.assertIn('return Layer == 4 || transition_to_dh(view_player(DHView, true), '
                                  'false, dither(Pixel));', helper)
                    self.assertLess(source.index('if (bc_behind_fallback('),
                                    source.index('if (transition_to_dh(PlayerPos, false, Dither))'))

    def test_mellow_is_only_shader_and_enabled(self):
        self.assertEqual({path.name for path in (ROOT / 'shaderpacks').iterdir()},
                         {Path(SHADER).name, Path(SETTINGS).name})
        config = (ROOT / 'config/oculus.properties').read_text().splitlines()
        self.assertEqual([row for row in config if row.startswith('shaderPack=')],
                         ['shaderPack=' + Path(SHADER).name])
        self.assertEqual([row for row in config if row.startswith('enableShaders=')],
                         ['enableShaders=true'])

    def test_shader_files_are_hash_pinned(self):
        pack = tomllib.loads((ROOT / 'pack.toml').read_text())
        index_data = (ROOT / pack['index']['file']).read_bytes()
        self.assertEqual(pack['index']['hash'], hashlib.sha256(index_data).hexdigest())
        records = tomllib.loads(index_data.decode())['files']
        for name in (SHADER, SETTINGS, 'config/oculus.properties'):
            matches = [record for record in records if record['file'] == name]
            self.assertEqual(len(matches), 1, name)
            self.assertEqual(matches[0]['hash'], hashlib.sha256((ROOT / name).read_bytes()).hexdigest())


if __name__ == '__main__':
    unittest.main()
