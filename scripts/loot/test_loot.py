"""Offline regression checks for the exploration-loot compiler and source graph."""
from copy import deepcopy
import gzip
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import expeditions
import placements
import rewards
from audit import items
from audit import (archive_evidence, attach_markers, bind_providers, closure, forge_links,
                   matched_inputs, references, sidecar_targets, verify_coverage)
from catalog import (BEETLES, HOOKS, PNCR, REGISTRY, ROOT, SOURCE, apply, check_outputs,
                     config_projection, load_owners, provider_path, read, render, table_path)

MINE = 'minecraft:chests/abandoned_mineshaft'
SHIP = 'minecraft:chests/shipwreck_supply'


class Projections(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        source = ROOT / SOURCE
        cls.owners, cls.files, cls.excluded = load_owners(source)
        cls.actions = read(source / 'actions.json')
        cls.registry = read(source / 'forge.json')
        cls.providers = read(source / 'providers.json')
        cls.projected = cls.owners.copy()
        rewards.expand_variants(read(source / 'rewards.json'), cls.projected, cls.files.copy(), cls.excluded)
        cls.outputs = render(ROOT, cls.projected, cls.actions, cls.registry, cls.providers)

    def test_checked_in_projections_and_external_sources(self):
        subprocess.run([sys.executable, str(ROOT / SOURCE), 'check'], check=True)
        self.assertEqual([], check_outputs(ROOT, self.owners, self.outputs, self.providers))
        self.assertNotIn(table_path(MINE), self.outputs)  # Native loading path must remain intact.
        self.assertEqual(['creatingspace:chests/ground_mars_outpost', 'rats:chest/dutchrat_ship'],
                         sorted(k for k, v in self.owners.items() if 'table' not in v))
        # Historical loaded snapshots are immutable. Account for the exact upstream delta,
        # without claiming that the new tables have been observed in a loaded world.
        historical = set(read(ROOT / SOURCE / 'loaded.lock.json')['tables'])
        moved = {'creatingspace:abandoned_moon_base_loot', 'creatingspace:crashed_rocket_loot'}
        self.assertTrue(moved <= historical)
        retired = {'natures_spirit:chests/village/village_adobe_house', 'natures_spirit:chests/village/village_coconut'}
        self.assertTrue(retired <= historical)
        self.assertTrue(retired.isdisjoint(self.owners))
        current = historical - moved - retired | {key.replace(':', ':chests/') for key in moved}
        current.add('creatingspace:chests/underground_mars_outpost')
        current.update('goety:chests/' + name for name in
                       ('crypt_tomb_respawn', 'ruined_monastery_barrel', 'ruined_monastery_urn'))
        for root, names in {
            'pillager_campsite': ('abandoned', 'supply', 'tent'),
            'pillager_temple': ('ritual_brewing', 'ritual_conversion', 'ritual_enchant', 'ritual_nether',
                                'ritual_undying', 'shrine'),
            'villager_campsite': ('abandoned', 'market', 'storage', 'tent', 'tradepost'),
        }.items():
            current.update('takesapillage:chests/' + root + '/' + name for name in names)
        self.assertEqual(current, {k for k, v in self.owners.items() if 'table' in v})
        self.assertTrue(all(v['definition'] for v in self.providers.values()))
        self.assertIn('minecraft:entities/cow', self.excluded)
        self.assertNotIn('wares:gameplay/empty_package', self.owners)
        self.assertEqual('unresolved', self.owners['rats:chest/dutchrat_ship']['kind'])
        self.assertNotIn(table_path('rats:chest/dutchrat_ship'), self.outputs)
        self.assertIn('minecraft:chests/shipwreck_treasure', self.owners)
        for name in ('exterior', 'interior', 'farming', 'burial_chamber'):
            self.assertEqual('container', self.owners['forgottenruins:chest/' + name]['kind'])

    def test_representative_roles_keep_map_functions_trims_and_special_rewards(self):
        for role in ('map', 'supply', 'treasure'):
            table = self.owners['minecraft:chests/shipwreck_' + role]['table']
            self.assertIn('minecraft:coast_armor_trim_smithing_template', json.dumps(table))
            if role == 'map':
                self.assertIn('minecraft:exploration_map', json.dumps(table))
        burial = self.owners['forgottenruins:chest/burial_chamber']['table']
        for piece in ('head', 'chest', 'legs', 'feet'):
            self.assertIn('armoroftheages:anubis_armor_' + piece, json.dumps(burial))
        self.assertEqual([], self.owners['artifacts:inject/chests/abandoned_mineshaft']['table']['pools'])
        failure = self.owners['the_bumblezone:structures/sempiternal_sanctum/sudoku_failed']
        self.assertEqual('failure', failure['kind'])
        self.assertIn('minecraft:strong_poison', json.dumps(failure['table']))

    def test_compiler_can_replace_a_whole_table_without_mutating_others(self):
        # Exercise authoring with the existing supply data in memory. Never write to the checkout.
        owners = deepcopy(self.projected)
        owners[MINE]['table'] = owners[SHIP]['table']
        owners[MINE]['delivery'] = 'override'
        rendered = render(ROOT, owners, self.actions, self.registry, self.providers)
        self.assertEqual(self.outputs[table_path(SHIP)], rendered.pop(table_path(MINE)))
        self.assertEqual(self.outputs, rendered)

    def test_matched_sources_cannot_silently_inherit_or_diverge(self):
        owners = {MINE: deepcopy(self.owners[MINE])}
        base = {MINE: self.owners[MINE]['table']}
        sources = {MINE: 'vanilla!table'}
        before = matched_inputs(owners, self.files, self.providers)
        self.assertEqual([], verify_coverage(owners, {}, {MINE}, sources, base))
        owners[MINE]['table']['pools'][0]['rolls'] = 999
        self.assertNotEqual(before, matched_inputs(owners, self.files, self.providers))
        self.assertIn('no longer matches', verify_coverage(owners, {}, {MINE}, sources, base)[0])
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root / 'locations').mkdir()
            (root / 'excluded.json').write_text('{}')
            (root / 'locations/a.json').write_text('{"x:y": {"kind":"container","native":"jar"}}')
            with self.assertRaisesRegex(ValueError, 'missing authored table'):
                load_owners(root)

    def test_filter_inventory_observes_separate_progression_rules(self):
        ids = ['minecraft:wheat_seeds', 'ae2:sky_stone_block', 'minecraft:raw_gold', 'minecraft:bread']
        captured = json.loads(subprocess.check_output(['node', ROOT / SOURCE / 'filters.js'], cwd=ROOT,
                                                      input=json.dumps(ids), text=True))
        self.assertIn(ids[0], captured['chest_context'])
        self.assertNotIn(ids[0], captured['all'])
        self.assertIn(ids[1], captured['all'])
        self.assertNotIn(ids[3], captured['all'])
        self.assertEqual({'to': 'minecraft:gold_nugget', 'preserve': True}, captured['conversions'][ids[2]])
        self.assertIn('BC_LOOT_POTIONS.WATER', captured['potion_predicate'])

    def test_native_guards_and_independent_lootjs_actions(self):
        js = r'''
const vm = require('node:vm'), fs = require('node:fs')
const scripts = JSON.parse(fs.readFileSync(0, 'utf8'))
function run(loaded, missing) {
  const calls = []
  const ctx = { Platform: {isLoaded: () => loaded},
    Item: {exists: id => id !== missing, of: (id, tag) => ({id, tag, withCount(n) {this.n = n; return this}})},
    LootJS: {modifiers: fn => fn({ addLootTableModifier(...tables) {
      return {addLoot(item) {this.item = item; return this},
        randomChance(chance) { for (const table of tables) calls.push([table,this.item.id,chance,this.item.tag,this.item.n]) },
        removeLoot(item) { for (const table of tables) calls.push([table,item]); return this }}
    }})} }
  for (const code of scripts) vm.runInNewContext(code, ctx)
  return calls
}
console.log(JSON.stringify([run(true), run(false), run(true, 'better_rehooked_grappling:grapnel_bundle')]))
'''
        programs = [self.outputs[BEETLES], self.outputs[HOOKS], self.outputs[PNCR][self.outputs[PNCR].index('LootJS.modifiers'):]]
        active, absent, missing = json.loads(subprocess.check_output(
            ['node', '-e', js], input=json.dumps(programs), text=True))
        self.assertEqual([[MINE, 'better_rail_beetle:better_rail_beetle', .08, '{RailBeetleStarterPackage:1b}', None],
                          ['minecraft:chests/village/village_toolsmith', 'better_rail_beetle:better_rail_beetle', .04,
                           '{RailBeetleStarterPackage:1b}', None]], active[:2])
        self.assertEqual([[MINE, 'better_rehooked_grappling:' + key, .035, None, 1]
                          for key in ['soap_on_a_rope', 'block_and_tackle', 'grapnel_bundle']],
                         [a for a in active[2:] if a[0] == MINE])
        rates = {MINE: .035, SHIP: .03, 'minecraft:chests/simple_dungeon': .03,
                 'minecraft:chests/ruined_portal': .025, 'minecraft:chests/village/village_toolsmith': .03,
                 'minecraft:chests/village/village_taiga_house': .025}
        self.assertEqual(21, sum(a[0] in rates for a in active[2:-2]))
        self.assertEqual(2 + 21 + 174 * 6 + 2, len(active))
        for key, row in self.projected.items():
            plan = row.get('reward', {})
            eligible = plan.get('role') == 'normal' and 'preserve' not in plan
            names = row['hooks']['items'] if key in rates else self.actions['hook_order']
            self.assertCountEqual([[key, 'better_rehooked_grappling:' + name, rates.get(key, .03), None, 1]
                                   for name in names] if eligible else [],
                                  [a for a in active[2:-2] if a[0] == key], key)
        self.assertEqual([a for a in active if not a[1].endswith(':grapnel_bundle')], missing)
        self.assertEqual([['pneumaticcraft:chests/mechanic_house', 'pneumaticcraft:' + item]
                          for item in ('amadron_tablet', 'advanced_pressure_tube')], absent)
        self.assertEqual(absent, active[-2:])

    def test_config_projection_does_not_own_other_settings(self):
        self.assertEqual('[a]\nx = false\n[b]\nx = true\n',
                         config_projection('[a]\nx = true\n[b]\nx = true\n', {'[a]/x': False}))
        with self.assertRaises(ValueError):
            config_projection('[b]\nx = true\n', {'[a]/x': False})

    def test_reject_hand_edits_missing_and_double_writers(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            outputs = {p: self.outputs[p] for p in (HOOKS, REGISTRY, table_path(SHIP))}
            apply(root, outputs)
            self.assertEqual([], check_outputs(root, self.owners, outputs, self.providers))
            (root / HOOKS).write_text('unexpected')
            (root / REGISTRY).unlink()
            (root / table_path(MINE)).write_text('{}')
            self.assertEqual(3, len(check_outputs(root, self.owners, outputs, self.providers)))

    def test_invalid_sources_fail_closed(self):
        for key in ('../bad:table', 'bad:/absolute', 'bad:chests/../x', 'bad:../x', 'bad:x//y'):
            with self.assertRaises(ValueError):
                table_path(key)
        with self.assertRaises(ValueError):
            provider_path('forge/loot_modifiers/global_loot_modifiers.json')
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            locations = root / 'locations'
            locations.mkdir()
            (root / 'excluded.json').write_text('{}')
            one = locations / 'a.json'
            one.write_text('{"x:y": {},"x:y": {}}')
            with self.assertRaisesRegex(ValueError, 'duplicate JSON key'):
                load_owners(root)
            one.write_text('{"x:y": {"kind":"container","table":{"pools":[]}}}')
            with self.assertRaisesRegex(ValueError, 'empty placeholder'):
                load_owners(root)
            for file in [one, locations / 'b.json']:
                file.write_text('{"x:y": {"kind":"container","native":"x"}}')
            with self.assertRaisesRegex(ValueError, 'duplicate owner'):
                load_owners(root)


class Rewards(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        source = ROOT / SOURCE
        cls.base = {k: v for f in (source / 'locations').rglob('*.json') for k, v in read(f).items()}
        cls.design = read(source / 'rewards.json')
        cls.sites = read(source / 'placements.json')
        cls.owners, files, excluded = load_owners(source)
        rewards.expand_variants(cls.design, cls.owners, files, excluded)

    def test_site_roles_power_gates_and_native_exclusions(self):
        self.assertEqual(315, len(self.design['locations']))
        self.assertFalse(any(k.startswith('natures_spirit:') for k in self.design['locations']))
        self.assertEqual('unresolved', self.owners['creatingspace:chests/ground_mars_outpost']['kind'])
        for site in ('abandoned_moon_base_loot', 'crashed_rocket_loot', 'underground_mars_outpost'):
            self.assertEqual('matched', self.owners['creatingspace:chests/' + site]['delivery'])
        self.assertEqual(24, len(self.design['variants']))
        self.assertEqual(56, len(self.design['native_relic_matches']))
        self.assertFalse(any(k.startswith('natures_spirit:') for k in self.design['native_relic_matches']))
        terms = read(ROOT / rewards.DATA / rewards.RELICS)['conditions'][0]
        self.assertEqual('minecraft:inverted', terms['condition'])
        self.assertEqual('minecraft:any_of', terms['term']['condition'])
        excluded = {x['loot_table_id'] for x in terms['term']['terms']}
        self.assertEqual(set(self.design['native_relic_matches']), excluded)
        self.assertTrue({MINE, SHIP, 'twilightforest:chests/labyrinth_dead_end',
                         'the_deep_void:chests/cult_temple', 'minecraft:chests/village/village_snowy_house'} <= excluded)
        self.assertNotIn('artifacts:entities/mimic', excluded)
        graph = {k: references(v.get('table')) for k, v in self.owners.items()}
        power = set(self.design['accessories']['power'])
        for key, row in self.owners.items():
            if row['kind'] != 'container':
                self.assertEqual(self.base[key], row)
                continue
            if row['reward']['role'] != 'unique':
                for child in closure(key, graph):
                    self.assertFalse(items(self.owners[child]['table']) & power, (key, child))
                self.assertFalse(items(row.get('supplement')) & power, key)
        for role in ('normal', 'special'):
            with self.assertRaisesRegex(ValueError, 'power treasure'):
                rewards.assign('test:bad', {'table': {'pools': []}},
                               {'role': role, 'pools': [['camp_power', .05]]}, self.design)
        with self.assertRaisesRegex(ValueError, 'power treasure'):
            rewards.assign('test:twice', {'table': {'pools': []}}, {'role': 'unique', 'signature': 'test',
                           'pools': [['camp_power', .05], ['drowned', .10]]}, self.design)

    def test_puzzle_outputs_and_protected_branches(self):
        sanctum = 'the_bumblezone:structures/sempiternal_sanctum/'
        for name, item in [('puzzle_treasure', 'minecraft:diamond'), ('sentry_puzzle_treasure',
                            'the_bumblezone:honey_crystal'), ('sudoku_success', 'minecraft:emerald')]:
            key = sanctum + name
            table = self.owners[key]['table']
            self.assertEqual(self.base[key]['table']['random_sequence'], table['random_sequence'])
            self.assertEqual({item}, items(table))
            self.assertEqual(1, len(table['pools']))
            self.assertEqual(1, table['pools'][0]['rolls'])
            self.assertNotIn('conditions', table['pools'][0])
        for key in [sanctum + 'sudoku_failed', 'minecraft:chests/shipwreck_map', 'goety:gameplay/void_spawner_key',
                    'artifacts:artifact', 'the_bumblezone:structures/pirate_ship/storage_compass',
                    'twilightforest:chests/troll_vault_with_lamp', 'bloodmagic:chests/simple_dungeon/entrance_chest']:
            self.assertEqual(self.base[key]['table'], self.owners[key]['table'])
        for key in ['twilightforest:chests/troll_garden', 'twilightforest:chests/stronghold_boss']:
            for pool in self.base[key]['table']['pools'][1:]:
                self.assertIn(pool, self.owners[key]['table']['pools'])
        self.assertNotIn('artifacts:artifact', references(self.owners['artifacts:chests/campsite_chest']['table']))
        self.assertEqual(17, len(items(self.owners['artifacts:artifact']['table'])))
        for key, row in self.owners.items():
            if row.get('supplement'):
                self.assertEqual(self.base[key]['table'], row['table'], key)

    def test_generated_post_roll_uses_exact_roots_and_separate_draws(self):
        js = r'''
const vm = require('node:vm'), fs = require('node:fs')
const rules = {}
const event = { addLootTableModifier(...ids) {
  const actions = []
  for (const id of ids) (rules[id] ??= []).push(actions)
  return { removeLoot(id) {actions.push(id); return this}, apply(fn) {actions.push(fn); return this} }
} }
vm.runInNewContext(fs.readFileSync(0, 'utf8'), {
  LootJS: {modifiers: fn => fn(event)},
  Item: {of: (id,n) => [id,n], exists: id => id !== 'better_drinking_water:apple_juice'}
})
function run(groups, high) {
  const added = [], removed = []
  const ctx = {getRandom: () => ({nextFloat: () => high ? .999999 : 0, nextInt: n => high ? n-1 : 0}),
    getLoot: () => ({add: stack => added.push(stack)})}
  for (const action of groups.flat()) typeof action === 'string' ? removed.push(action) : action(ctx)
  return {added, removed}
}
console.log(JSON.stringify(Object.fromEntries(Object.entries(rules).map(([id,g]) => [id,[run(g,false),run(g,true)]]))))
'''
        rules = json.loads(subprocess.check_output(['node', '-e', js], input=(ROOT / rewards.SUPPLEMENTS).read_text(), text=True))
        self.assertTrue(rules.keys() <= {k for k,v in self.owners.items() if v['kind'] == 'container'})
        self.assertEqual(119, len(self.design['general']['drinks']))
        for key, row in self.owners.items():
            plan = row.get('reward', {})
            general = plan.get('role') == 'normal' and 'preserve' not in plan
            if not (general or row.get('supplement') or key in rules):
                continue
            for high, actual in enumerate(rules[key]):
                expected = []
                for name, probability in (plan['pools'] if row.get('supplement') else []):
                    if high and probability < 1:
                        continue
                    item, bounds = list(self.design['themes'][name].items())[-high]
                    expected.append([item, bounds[high]])
                if general and not high:
                    expected.append(['better_drinking_water:bayberry_juice', 1])
                self.assertEqual(expected, actual['added'], key)
        for root in ('simple_dungeon', 'bastion_other', 'bastion_treasure'):
            self.assertIn('minecraft:chests/' + root, rules)
        self.assertNotIn('moreartifacts:', json.dumps(rules))
        self.assertNotIn('moreartifacts:', json.dumps(self.design))
        self.assertNotIn('moreartifacts:', (ROOT / rewards.SUPPLEMENTS).read_text())
        self.assertFalse(any(p.is_file() for p in (ROOT / 'kubejs/assets/moreartifacts').rglob('*')))
        cache = 'better_tinkers_loot_affixes:affixed_part_cache'
        self.assertIn(cache, rules['alexscaves:chests/underground_cabin_candy_cavity'][0]['removed'])
        self.assertNotIn(cache, rules['minecraft:chests/village/village_toolsmith'][0]['removed'])

    def test_placement_roundtrip_rejects_wrong_or_duplicate_sites(self):
        placements.validate(self.sites, self.owners, self.design['variants'])
        self.assertEqual(123, sum(len(spec['changes']) for spec in self.sites.values()))
        # Deep Void 1.99.6 retired workshop.nbt. Its four positions survive in workshop_new.
        self.assertNotIn('the_deep_void:workshop', self.sites)
        self.assertEqual({(9, 1, 23), (10, 1, 10), (5, 6, 38), (11, 11, 42), (8, 16, 45)},
                         {tuple(site['pos']) for site in self.sites['the_deep_void:workshop_new']['changes']})
        key = 'cataclysm:sunken_city_upper_treasureroom'
        spec = self.sites[key]
        self.assertEqual([[45, 15, 25]], [s['pos'] for s in spec['changes']])
        data = gzip.decompress((ROOT / placements.DATA / placements.template_path(key)).read_bytes())
        base = placements.patch(data, spec, reverse=True)
        self.assertEqual(data, placements.patch(base, spec))
        self.assertEqual(spec['sha256'], placements.digest(base))
        for field, value in [('pos', [-1, -1, -1]), ('block', 'minecraft:barrel'), ('from', MINE)]:
            bad = deepcopy(spec)
            bad['changes'][0][field] = value
            with self.assertRaises(ValueError):
                placements.patch(base, bad)
        with self.assertRaisesRegex(ValueError, 'duplicate'):
            placements.patch(base, {'changes': spec['changes'] * 2})
        tower = 'minecraft:pillager_outpost/watchtower'
        self.assertEqual(self.sites[tower]['changes'], self.sites[tower + '_overgrown']['changes'])
        self.assertEqual(1, len(self.sites[tower]['changes']))

    def test_repeated_ingredient_progress(self):
        for item, (goal, _) in expeditions.CASES.items():
            old = expeditions.visit(self.base, item)
            new = expeditions.visit(self.owners, item)
            self.assertLess(new[0], old[0], item)
            if goal > 1:
                enough = sum(p for n, p in new.items() if n >= goal)
                self.assertLess(enough, .25, item)
                twice = expeditions.combine(new, new)
                self.assertGreater(sum(p for n, p in twice.items() if n >= goal), enough, item)


class Discovery(unittest.TestCase):
    def test_consumer_and_provider_drift(self):
        self.assertEqual({'minecraft:chests/a'}, references({'type': 'loot_table', 'name': 'chests/a'}))
        errors = verify_coverage({MINE: {'native': 'vanilla'}}, {}, {MINE, 'new:box'},
                                 {MINE: 'mod!other'}, {MINE: {'type': 'loot_table', 'name': 'gone:x'}})
        self.assertEqual(3, len(errors))
        self.assertEqual({MINE, SHIP}, sidecar_targets({'selector': {'type': 'names', 'config': [MINE, SHIP]}}))
        self.assertEqual({MINE}, sidecar_targets({'name': MINE}))
        self.assertEqual(({MINE}, set()), forge_links({'conditions': [{'condition': 'minecraft:inverted',
            'term': {'condition': 'forge:loot_table_id', 'loot_table_id': 'chests/abandoned_mineshaft'}}]}))

    def test_only_active_modifier_contributes_and_nested_items_are_searchable(self):
        child, helper = 'test:pool', 'test:injected'
        tables = {MINE: {'pools': [{'entries': [{'type': 'loot_table', 'name': child}]}]},
                  child: {'type': 'item', 'name': 'bread'}, helper: {'type': 'item', 'name': 'test:rare'}}
        owners = {key: {'native': 'jar', 'kind': 'container', 'delivery': 'matched', 'table': doc}
                  for key, doc in tables.items()}
        provider = 'test/loot_modifiers/active.json'
        modifiers = {'kubejs!data/forge/loot_modifiers/global_loot_modifiers.json': {'replace': True, 'entries': ['test:active']},
                     'jar!data/' + provider: {'type': 'test:add', 'lootTable': helper,
                         'conditions': [{'condition': 'forge:loot_table_id', 'loot_table_id': MINE}]},
                     'jar!data/test/loot_modifiers/inactive.json': {'lootTable': 'bad:wrong'}}
        scan = (tables, {k: 'jar!data' for k in tables}, {}, set(tables), {}, modifiers, [])
        details = {k: {} for k in ['table_layers', 'sidecars', 'placements', 'worldgen_consumers', 'markers', 'inventories']}
        bindings = {provider: {'targets': [MINE], 'delivery': 'matched',
                               'definition': deepcopy(modifiers['jar!data/' + provider])}}
        _, report, errors = archive_evidence(scan, details, owners, {k: 'test' for k in owners}, {}, {}, {}, bindings)
        self.assertEqual([], errors)
        self.assertEqual(['test:active'], report['tables'][MINE]['forge'])
        self.assertIn(MINE, report['by_item']['minecraft:bread'])
        self.assertIn(MINE, report['by_item']['test:rare'])
        self.assertNotIn('test:inactive', report['forge'])
        bindings[provider]['definition'] = {'type': 'test:add', 'conditions': []}
        drift = []
        bind_providers(modifiers, {}, bindings, owners, drift)
        self.assertIn('no longer matches', drift[0])
        bindings[provider]['delivery'] = 'override'
        with self.assertRaisesRegex(ValueError, 'untargeted'):
            bind_providers(modifiers, {}, bindings, owners, [])
        bindings[provider]['definition']['conditions'] = [{'condition': 'minecraft:any_of', 'terms': [
            {'condition': 'forge:loot_table_id', 'loot_table_id': MINE},
            {'condition': 'minecraft:random_chance', 'chance': 1.0}]}]
        with self.assertRaisesRegex(ValueError, 'broadened'):
            bind_providers(modifiers, {}, bindings, owners, [])

    def test_cyclic_calls_cannot_hide_under_a_shared_helper(self):
        self.assertEqual({'a', 'b', 'c'}, closure('a', {'a': ['b', 'c'], 'b': ['c']}))
        with self.assertRaisesRegex(ValueError, 'recursive loot'):
            closure('a', {'a': ['b'], 'b': ['a']})

    def test_marker_is_not_a_confirmed_placement(self):
        marker = {'template': 'vanilla!data/minecraft/structures/shipwreck/test.nbt', 'marker': 'supply_chest'}
        rows = {SHIP: {}}
        rules = read(ROOT / SOURCE / 'markers.json')
        self.assertEqual([], attach_markers(rows, [marker], rules))
        self.assertEqual([marker], rows[SHIP]['possible_markers'])
        self.assertEqual([marker], attach_markers({}, [marker], {}))


if __name__ == '__main__':
    unittest.main()
