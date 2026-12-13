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
                 'ironstone': 25, 'tin_quartz': 14}
PLACED = Path('kubejs/data/better_ore_geology/worldgen/placed_feature')
SKARN_HOME = 'highland_skarn_home.json'
DEPOSITS = Path('config/adlods/Deposits')
GHOSTPITCH_CFG = DEPOSITS / 'ghostpitch.cfg'
EMBERCROWN_HOME = 'embercrown_home.json'


class OreWorldgenContractTests(unittest.TestCase):
    def test_ghostpitch_is_the_only_split_adlods_deposit(self):
        cfg = (ROOT / GHOSTPITCH_CFG).read_text()
        fields = {
            'enabled': 'true', 'rarity': '2690',
            'strictBounds': 'false', 'strictStart': 'false', 'exposed': 'true',
            'continuity': '75.0', 'distortion': '2', 'threshold': '20.0',
        }
        for name, value in fields.items():
            self.assertRegex(cfg, rf'(?m)^\s*[BIS]:{name}={re.escape(value)}\s*$')
        for section, low, high in [('Altitude', -120, -72), ('Size', 25000, 60000)]:
            self.assertRegex(cfg, rf'{section}\s*\{{\s*I:max={high}\s+I:min={low}\s*\}}')
        self.assertRegex(cfg, r'Dimensions\s*\{\s*S:blackList\s*<\s*>\s*'
                              r'S:whiteList\s*<\s*minecraft:overworld\s*>\s*\}')
        self.assertRegex(cfg, r'S:ores\s*<\s*better_ore_geology:ghostpitch\s*>')
        self.assertRegex(cfg, r'S:circles\s*<\s*better_ore_geology:surface_sample_ghostpitch, 6\s*>')
        for host, variant in [('stone', 'ghostpitch'), ('deepslate', 'deepslate_ghostpitch')]:
            self.assertIn(f'#minecraft:{host}_ore_replaceables -> better_ore_geology:{variant}', cfg)
        for path in (ROOT / DEPOSITS).rglob('*.cfg'):
            if path != ROOT / GHOSTPITCH_CFG:
                self.assertNotRegex(path.read_text(), r'ghostpitch|embercrown|hotstone', path)
                self.assertNotRegex(path.name, r'ghostpitch|embercrown|hotstone')

    def test_pack_does_not_override_split_family_placements(self):
        for root in ('kubejs/data', 'datapacks', 'defaultresources', 'globalresources'):
            for path in (ROOT / root).rglob('*.json'):
                if not any(part in ('worldgen', 'biome_modifier') for part in path.parts):
                    continue
                self.assertNotRegex(path.name, r'ghostpitch|embercrown|hotstone')
                # A generically named override must not reintroduce a route.
                if path.parent.name in ('configured_feature', 'placed_feature', 'biome_modifier'):
                    self.assertNotRegex(path.read_text(), r'ghostpitch|embercrown|hotstone', path)

    def assert_split_family_worldgen(self, names, read):
        base = 'data/better_ore_geology/'
        configured = base + 'worldgen/configured_feature/embercrown.json'
        placed = base + 'worldgen/placed_feature/' + EMBERCROWN_HOME
        modifier = base + 'forge/biome_modifier/add_embercrown_home.json'
        features = {name for name in names if '/worldgen/' in name
                    and name.endswith('.json') and '/tags/' not in name}
        self.assertEqual({configured, placed},
                         {name for name in features if re.search(r'ghostpitch|embercrown|hotstone', name)})
        for name in features - {configured, placed}:
            self.assertNotRegex(read(name).decode(), r'ghostpitch|embercrown|hotstone', name)
        self.assertEqual(json.loads(read(placed)), {
            'feature': 'better_ore_geology:embercrown',
            'placement': [
                {'type': 'minecraft:rarity_filter', 'chance': 2},
                {'type': 'minecraft:in_square'},
                {'type': 'minecraft:height_range', 'height': {
                    'type': 'minecraft:trapezoid', 'min_inclusive': {'absolute': 52},
                    'max_inclusive': {'absolute': 64}, 'plateau': 4}},
                {'type': 'minecraft:biome'},
            ],
        })
        feature = json.loads(read(configured))
        self.assertEqual(feature['type'], 'better_ore_geology:geological_deposit')
        body = feature['config']
        self.assertEqual((body['deposit_class'], body['block_budget'], body['budget_spread']), ('home', 16, 4))
        self.assertEqual(body['morphology'], 'shoreline_strand_lenses')
        self.assertEqual(body['discard_chance_on_air_exposure'], 0)
        self.assertEqual([(target['target']['tag'], target['state']['Name']) for target in body['targets']], [
            ('minecraft:stone_ore_replaceables', 'better_ore_geology:embercrown'),
            ('minecraft:deepslate_ore_replaceables', 'better_ore_geology:deepslate_embercrown'),
            ('better_ore_geology:embercrown_sediments', 'better_ore_geology:embercrown'),
        ])
        sediments = json.loads(read(base + 'tags/blocks/embercrown_sediments.json'))
        self.assertEqual(sediments['values'], ['minecraft:' + host for host in
                         ('sand', 'red_sand', 'gravel', 'sandstone', 'red_sandstone')])
        related_modifiers = {name for name in names if '/forge/biome_modifier/' in name
                             and name.endswith('.json')
                             and re.search(rb'ghostpitch|embercrown|hotstone', read(name))}
        self.assertEqual({modifier}, related_modifiers)
        self.assertEqual(json.loads(read(modifier)), {
            'type': 'forge:add_features', 'biomes': '#better_ore_geology:embercrown_shores',
            'features': 'better_ore_geology:embercrown_home', 'step': 'underground_ores',
        })
        shores = json.loads(read(base + 'tags/worldgen/biome/embercrown_shores.json'))
        self.assertEqual(shores['values'], ['#minecraft:is_beach', {'id': '#forge:is_beach', 'required': False},
                                            'minecraft:stony_shore'])

    def test_shipping_split_family_worldgen_is_exclusive(self):
        jar, = (ROOT / 'mods').glob('better-ore-geology-*.jar')
        with zipfile.ZipFile(jar) as geology:
            self.assert_split_family_worldgen(geology.namelist(), geology.read)

    def test_overworld_frequency_only(self):
        """Fail on stale pack overrides when the ore mod changes a shape, band or rate."""
        names = {f'{family}_{profile}.json' for family in HOME_ATTEMPTS for profile in ('home', 'echo')}
        self.assertEqual(names | {SKARN_HOME}, {p.name for p in (ROOT / PLACED).glob('*.json')})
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

    def test_skarn_pack_placement_is_rare_high_and_home_only(self):
        skarn = json.loads((ROOT / PLACED / SKARN_HOME).read_text())
        self.assertEqual(skarn, {
            'feature': 'better_ore_geology:highland_skarn',
            'placement': [
                {'type': 'minecraft:rarity_filter', 'chance': 8},
                {'type': 'minecraft:in_square'},
                {'type': 'minecraft:height_range', 'height': {
                    'type': 'minecraft:trapezoid', 'min_inclusive': {'absolute': 121},
                    'max_inclusive': {'absolute': 192}, 'plateau': 23}},
                {'type': 'minecraft:biome'},
            ],
        })
        for root in ('kubejs/data', 'datapacks', 'globalresources', 'config/adlods/Deposits'):
            self.assertEqual([], sorted((ROOT / root).rglob('*evaporite*')))
            self.assertEqual([], sorted((ROOT / root).rglob('*highland_skarn*echo*')))
        self.assertEqual([], sorted((ROOT / 'config/adlods/Deposits').glob('*highland_skarn*')))

    def test_shipping_skarn_has_one_mountain_biome_modifier_and_no_echo(self):
        jar, = (ROOT / 'mods').glob('better-ore-geology-*.jar')
        with zipfile.ZipFile(jar) as geology:
            base = 'data/better_ore_geology/'
            features = [name for name in geology.namelist() if name.startswith(base + 'worldgen/placed_feature/')]
            self.assertEqual([base + 'worldgen/placed_feature/' + SKARN_HOME],
                             [name for name in features if 'highland_skarn' in name])
            self.assertFalse(any('evaporite' in name for name in features))
            self.assertEqual(json.loads((ROOT / PLACED / SKARN_HOME).read_text()),
                             json.loads(geology.read(base + 'worldgen/placed_feature/' + SKARN_HOME)))
            body = json.loads(geology.read(base + 'worldgen/configured_feature/highland_skarn.json'))['config']
            self.assertEqual((body['deposit_class'], body['block_budget'], body['budget_spread']),
                             ('home', 32, 8))
            adders = [json.loads(geology.read(name)) for name in geology.namelist()
                      if name.startswith(base + 'forge/biome_modifier/') and name.endswith('.json')
                      and b'highland_skarn' in geology.read(name)]
            self.assertEqual([{'type': 'forge:add_features', 'biomes': '#minecraft:is_mountain',
                               'features': 'better_ore_geology:highland_skarn_home',
                               'step': 'underground_ores'}], adders)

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
        self.assertFalse(any(re.search(r'evaporite_beds|hotstone', record['file']) for record in records))
        for path in [SUBWILD, VEIN_TOGGLE, REMOVAL, str(OVERWORLD_SETTINGS), ADLODS, str(COAL_FOSSIL),
                     str(GHOSTPITCH_CFG),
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
