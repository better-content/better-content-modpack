#!/usr/bin/env python3
"""Pack-level guard for disabling non-geology Overworld ore generators.

This is a static packaging contract, not a substitute for fresh-world runtime sampling.
"""
import hashlib
import json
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
FOSSIL_OVERLAYS = [WORLDGEN / f'processor_list/fossil_{ore}.json' for ore in ('coal', 'diamonds')]
ADLODS = 'config/adlods-common.toml'
GEMS = {'diamond': (-60, -24, 48, 4, 8), 'lapis': (-16, 48, 16, 5, 10),
        'sapphire': (-16, 112, 20, 4, 8)}
SAPPHIRE_REMOVAL = 'kubejs/data/kubejs/forge/biome_modifier/remove_iceandfire_sapphire_ore.json'
BIOME_TAGS = 'kubejs/data/kubejs/tags/worldgen/biome/'
NETHER_ORES = {'nether_gold': 'nether_gold_ore', 'nether_quartz': 'nether_quartz_ore',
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
                        "minecraft:ore_copper", "minecraft:ore_diamond"):
            self.assertIn(feature, modifier["features"])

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

    def test_fossils_skip_ore_overlays(self):
        # Both vanilla templates contain coal ore; the lower overlay normally converts it to diamond.
        for overlay in FOSSIL_OVERLAYS:
            processors = json.loads((ROOT / overlay).read_text())['processors']
            self.assertEqual(processors[0], {'processor_type': 'minecraft:block_ignore',
                                             'blocks': [{'Name': 'minecraft:coal_ore'}]})

    def test_nether_uses_deposits_not_vanilla_clusters(self):
        for deposit, ore in NETHER_ORES.items():
            base = ROOT / 'config/adlods'
            self.assertRegex((base / f'VanillaOres/{ore}.cfg').read_text(), r'(?m)^\s*S:generation=none\s*$')
            self.assertRegex((base / f'Deposits/{deposit}.cfg').read_text(), r'(?m)^\s*B:enabled=true\s*$')

    def test_gems_have_scoped_native_block_deposits(self):
        for gem, (low, high, rarity, small, large) in GEMS.items():
            with self.subTest(gem=gem):
                cfg = (ROOT / f'config/adlods/Deposits/{gem}.cfg').read_text()
                lines = [line.strip() for line in cfg.splitlines() if line.strip()]
                for setting in ('B:enabled=true', 'B:vanilla=false', 'B:strictBounds=true', f'I:rarity={rarity}'):
                    self.assertIn(setting, lines)
                block = 'iceandfire:sapphire_ore' if gem == 'sapphire' else f'minecraft:{gem}_ore'
                self.assertIn(f'S:ores < {block} >', ' '.join(lines))
                self.assertIn('Dimensions { S:whiteList < minecraft:overworld > }', ' '.join(lines))
                self.assertIn(f'Altitude {{ I:min={low} I:max={high} }}', ' '.join(lines))
                self.assertIn(f'Size {{ I:min={small} I:max={large} }}', ' '.join(lines))
                if gem == 'sapphire':
                    self.assertIn('Biomes { S:whiteList < #kubejs:sapphire_deposit > }', ' '.join(lines))
                    self.assertIn('#minecraft:stone_ore_replaceables', lines)
                else:
                    self.assertIn(f'#minecraft:deepslate_ore_replaceables -> minecraft:deepslate_{gem}_ore', lines)
                    self.assertIn('#better_ore_geology:overworld_ore_replaceables', lines)
                    self.assertIn('S:generation=none', (ROOT / f'config/adlods/VanillaOres/{gem}_ore.cfg').read_text())
                    self.assertIn(f'minecraft:ore_{gem}', json.loads((ROOT / REMOVAL).read_text())['features'])

    def test_sapphire_habitat_and_single_placer(self):
        self.assertEqual(json.loads((ROOT / SAPPHIRE_REMOVAL).read_text()), {
            'type': 'forge:remove_features', 'biomes': '#minecraft:is_overworld',
            'features': 'iceandfire:sapphire_ore', 'steps': 'underground_ores'})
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
        for path in [SUBWILD, VEIN_TOGGLE, REMOVAL, str(OVERWORLD_SETTINGS), ADLODS, *map(str, FOSSIL_OVERLAYS),
                     *(f'config/adlods/VanillaOres/{ore}.cfg' for ore in NETHER_ORES.values()),
                     *(f'config/adlods/Deposits/{gem}.cfg' for gem in GEMS), SAPPHIRE_REMOVAL,
                     *(BIOME_TAGS + name + '.json' for name in ('sapphire_deposit', 'sapphire_snowy_dry')),
                     *(str(p.relative_to(ROOT)) for p in (ROOT / PLACED).glob('*.json'))]:
            matches = [record for record in records if record["file"] == path]
            self.assertEqual(len(matches), 1, path)
            self.assertEqual(matches[0]["hash"],
                             hashlib.sha256((ROOT / path).read_bytes()).hexdigest())


if __name__ == "__main__":
    unittest.main()
