#!/usr/bin/env python3
"""Pack-level guard for disabling non-geology Overworld ore generators.

This is a static packaging contract, not a substitute for fresh-world runtime sampling.
"""
import hashlib
import json
import re
from pathlib import Path
import tomllib
import unittest
import zipfile

ROOT = Path(__file__).resolve().parents[1]
SUBWILD = "config/subwild-common.toml"
VEIN_TOGGLE = (
    "datapacks/worldgen_compat_fixes/data/minecraft/worldgen/"
    "density_function/overworld/noise_router/vein_toggle.json"
)
WORLDGEN = Path('datapacks/worldgen_compat_fixes/data/minecraft/worldgen')
OVERWORLD_SETTINGS = WORLDGEN / 'noise_settings/overworld.json'
COAL_FOSSIL = WORLDGEN / 'processor_list/fossil_coal.json'
GEM_FEATURES = ['minecraft:ore_' + name for name in
                ('diamond', 'diamond_large', 'diamond_buried', 'lapis', 'lapis_buried')]
ADLODS = 'config/adlods-common.toml'
GEMS = ('diamond', 'lapis', 'sapphire', 'nether_quartz')
SAPPHIRE_REMOVAL = 'kubejs/data/kubejs/forge/biome_modifier/remove_iceandfire_sapphire_ore.json'
BIOME_TAGS = 'kubejs/data/kubejs/tags/worldgen/biome/'
NETHER_ORES = {'nether_gold': 'nether_gold_ore',
               'ancient_debris': 'ancient_debris'}
REMOVAL = (
    "datapacks/worldgen_compat_fixes/data/kubejs/forge/biome_modifier/"
    "remove_vanilla_overworld_ores.json"
)


# Calibrated against saved blocks, not a quota of successful writes per chunk.
HOME_ATTEMPTS = {'black_shale': 9, 'brassroot': 14, 'coal_measures': 29, 'copper_bloom': 25,
                 'evaporite_beds': 14, 'hotstone': 6, 'ironstone': 25, 'tin_quartz': 14}
PLACED = Path('kubejs/data/better_ore_geology/worldgen/placed_feature')


class OreWorldgenContractTests(unittest.TestCase):
    def test_overworld_frequency_only(self):
        """Fail on stale pack overrides when the ore mod changes a shape, band or rate."""
        names = {f'{family}_{profile}.json' for family in HOME_ATTEMPTS for profile in ('home', 'echo')}
        self.assertEqual(names, {p.name for p in (ROOT / PLACED).glob('*.json')})
        jar, = (ROOT / 'mods').glob('better-ore-geology-*.jar')
        with zipfile.ZipFile(jar) as geology:
            for name in sorted(names):
                with self.subTest(name=name):
                    expected = json.loads(geology.read(f'data/better_ore_geology/worldgen/placed_feature/{name}'))
                    placement = expected['placement']
                    if name.endswith('_home.json'):
                        self.assertEqual(placement[0]['type'], 'minecraft:count')
                        placement[0]['count'] = HOME_ATTEMPTS[name.removesuffix('_home.json')]
                    elif placement[0]['type'] == 'minecraft:count':
                        placement[0]['count'] *= 3
                    else:
                        self.assertEqual(placement[0]['type'], 'minecraft:rarity_filter')
                        # Roll rarity independently three times, not one roll for a cluster of three.
                        placement.insert(0, {'type': 'minecraft:count', 'count': 3})
                    self.assertEqual(expected, json.loads((ROOT / PLACED / name).read_text()))

    def test_biome_ore_removal_remains_active(self):
        modifier = json.loads((ROOT / REMOVAL).read_text())
        self.assertEqual(modifier["type"], "forge:remove_features")
        self.assertEqual(modifier["biomes"], "#minecraft:is_overworld")
        self.assertEqual(modifier["step"], "underground_ores")
        for feature in ("minecraft:ore_coal_upper", "minecraft:ore_iron_middle",
                        "minecraft:ore_copper", "minecraft:ore_redstone"):
            self.assertIn(feature, modifier["features"])
        self.assertTrue(set(modifier['features']).isdisjoint(GEM_FEATURES + ['minecraft:ore_emerald']))

    def test_only_subwild_ores_are_disabled_not_cave_decoration(self):
        config = tomllib.loads((ROOT / SUBWILD).read_text())
        self.assertEqual(config["Dimension Whitelist"], ["minecraft:overworld"])
        features = config["Features"]
        self.assertIs(features["Generate SubWild Ores"], False)
        for decoration in ("Generate Pebbles", "Generate Speleothems",
                           "Generate Stairs", "Generate Foxfires"):
            self.assertIs(features[decoration], True)

    def test_only_noise_vein_toggle_is_zeroed(self):
        value = json.loads((ROOT / VEIN_TOGGLE).read_text())
        self.assertIs(type(value), float)
        self.assertEqual(value, 0.0)

    def test_large_veins_disabled_even_with_inline_noise_router(self):
        self.assertIs(json.loads((ROOT / OVERWORLD_SETTINGS).read_text())['ore_veins_enabled'], False)
        self.assertIs(tomllib.loads((ROOT / ADLODS).read_text())['Veins']['disableVanillaLargeVeins'], True)

    def test_only_lower_diamond_fossil_uses_vanilla_processor(self):
        self.assertFalse((ROOT / WORLDGEN / 'processor_list/fossil_diamonds.json').exists())
        processors = json.loads((ROOT / COAL_FOSSIL).read_text())['processors']
        self.assertEqual(processors[0], {'processor_type': 'minecraft:block_ignore',
                                         'blocks': [{'Name': 'minecraft:coal_ore'}]})

    def test_nether_uses_deposits_not_vanilla_clusters(self):
        for deposit, ore in NETHER_ORES.items():
            base = ROOT / 'config/adlods'
            self.assertRegex((base / f'VanillaOres/{ore}.cfg').read_text(), r'(?m)^\s*S:generation=none\s*$')
            self.assertRegex((base / f'Deposits/{deposit}.cfg').read_text(), r'(?m)^\s*B:enabled=true\s*$')

    def test_gems_use_native_generation_without_replacement_deposits(self):
        for gem in GEMS:
            cfg = ROOT / f'config/adlods/Deposits/{gem}.cfg'
            self.assertRegex(cfg.read_text(), r'(?m)^\s*B:enabled=false\s*$')
        for gem in ('diamond', 'lapis', 'emerald', 'nether_quartz'):
            cfg = ROOT / f'config/adlods/VanillaOres/{gem}_ore.cfg'
            self.assertRegex(cfg.read_text(), r'(?m)^\s*S:generation=vanilla\s*$')

    def test_original_gem_features_in_replaced_biomes(self):
        for pack, expected in [('dt_forest_worldgen_fix', 10), ('fallout_wasteland_biome_fix', 5)]:
            biomes = list((ROOT / 'datapacks' / pack).glob('data/*/worldgen/biome/*.json'))
            self.assertEqual(len(biomes), expected)
            for biome in biomes:
                step = json.loads(biome.read_text())['features'][6]
                for feature in GEM_FEATURES:
                    self.assertEqual(step.count(feature), 1, biome)
                self.assertEqual(step.count('minecraft:ore_emerald'), int(biome.stem == 'windswept_forest'))

    def test_fonts_no_longer_replaces_four_native_ore_adders(self):
        root = ROOT / 'datapacks/better_dimension_fonts_ore_relocation/data'
        for ore in ('jade_ore', 'natural_quartz_ore', 'brilliant_ore', 'blazing_quartz_ore'):
            native = 'goety/forge/biome_modifier/add_' if ore == 'jade_ore' else 'malum/forge/biome_modifier/'
            self.assertFalse((root / (native + ore + '.json')).exists())
            self.assertFalse((root / f'kubejs/forge/biome_modifier/better_dimension_fonts_{ore}.json').exists())

    def test_shipping_geology_rules_preserve_gems_only(self):
        jar, = (ROOT / 'mods').glob('better-ore-geology-*.jar')
        with zipfile.ZipFile(jar) as geology:
            for scope in ('vanilla', 'fallout_wasteland'):
                path = f'data/better_ore_geology/disabled_placed_features/{scope}.json'
                removed = json.loads(geology.read(path))['features']
                self.assertTrue(set(removed).isdisjoint(GEM_FEATURES + ['minecraft:ore_emerald']))
                self.assertIn('minecraft:ore_redstone', removed)
            path, = (p for p in geology.namelist() if p.endswith('better_ore_geology_vanilla_blacklist.json5'))
            self.assertEqual(set(re.findall(r"'ore:([^']+)'", geology.read(path).decode())),
                             {'coal_ore', 'iron_ore', 'gold_ore', 'nether_gold_ore', 'redstone_ore', 'copper_ore'})
            for mask in ('brilliance', 'blazing_quartz'):
                self.assertIn(f'assets/better_ore_geology/textures/block/gem_overlays/{mask}.png', geology.namelist())

    def test_modded_ev_gem_bindings(self):
        resources = ROOT / 'globalresources/better_dimension_fonts/excavated_variants/better_dimension_fonts/variants'
        definitions = (resources / 'better_dimension_fonts_modded_ores.json5').read_text()
        for block in ('iceandfire:sapphire_ore', 'goety:jade_ore', 'malum:natural_quartz_ore', 'malum:deepslate_quartz_ore'):
            self.assertEqual(definitions.count(repr(block)), 1, block)
        for root in ('defaultresources', 'globalresources'):
            for config in (ROOT / root).rglob('configs/*.json5'):
                for ore in ('brilliant_stone', 'blazing_quartz_ore'):
                    self.assertNotIn(repr('ore:' + ore), config.read_text(), config)

    def test_sapphire_habitat_and_single_placer(self):
        self.assertFalse((ROOT / SAPPHIRE_REMOVAL).exists())
        silver = json.loads((ROOT / SAPPHIRE_REMOVAL.replace('sapphire', 'silver')).read_text())
        self.assertIn('iceandfire:silver_ore', silver['features'])
        dry = json.loads((ROOT / BIOME_TAGS / 'sapphire_snowy_dry.json').read_text())
        self.assertEqual(dry['values'], ['#forge:is_snowy'])
        self.assertEqual(dry['remove'], ['#forge:is_wet/overworld'])
        target = json.loads((ROOT / BIOME_TAGS / 'sapphire_deposit.json').read_text())
        self.assertEqual(target['values'], ['#kubejs:sapphire_snowy_dry',
                         {'id': 'terralith:wintry_forest', 'required': False},
                         {'id': 'terralith:wintry_lowlands', 'required': False}])

    def test_files_and_index_are_hash_pinned(self):
        pack = tomllib.loads((ROOT / "pack.toml").read_text())
        index_bytes = (ROOT / pack["index"]["file"]).read_bytes()
        self.assertEqual(pack["index"]["hash-format"], "sha256")
        self.assertEqual(pack["index"]["hash"], hashlib.sha256(index_bytes).hexdigest())
        records = tomllib.loads(index_bytes.decode())["files"]
        for path in [SUBWILD, VEIN_TOGGLE, REMOVAL, str(OVERWORLD_SETTINGS), ADLODS, str(COAL_FOSSIL),
                     *(f'config/adlods/VanillaOres/{ore}.cfg' for ore in NETHER_ORES.values()),
                     *(f'config/adlods/Deposits/{gem}.cfg' for gem in GEMS),
                     *(f'config/adlods/VanillaOres/{gem}_ore.cfg' for gem in ('diamond', 'emerald', 'lapis', 'nether_quartz')),
                     *(BIOME_TAGS + name + '.json' for name in ('sapphire_deposit', 'sapphire_snowy_dry')),
                     *(str(p.relative_to(ROOT)) for p in (ROOT / PLACED).glob('*.json'))]:
            matches = [record for record in records if record["file"] == path]
            self.assertEqual(len(matches), 1, path)
            self.assertEqual(matches[0]["hash"],
                             hashlib.sha256((ROOT / path).read_bytes()).hexdigest())


if __name__ == "__main__":
    unittest.main()
