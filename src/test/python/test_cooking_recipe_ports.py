"""Pure source-only regressions for the two independently approved KC fixed wok ports."""
import copy
import importlib.util
import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[3]
SPEC = importlib.util.spec_from_file_location('pack_cooking_recipes', ROOT / 'scripts/check_cooking_recipes.py')
checker = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(checker)


class CookingFixedPortTest(unittest.TestCase):
    # Frozen from pack-originals-20261117T1139Z, before the two approved ports.
    # Only the original definitions are pinned; unrelated retained source/tag
    # resources are deliberately not a new global recipe gate.
    ORIGINAL_DEFINITIONS_SHA256 = '1e7ed28c6014f7718222d4117f1f803dcd212d50b6fa334aa85c303b99abbc39'

    @classmethod
    def setUpClass(cls):
        cls.plan = json.loads((ROOT / 'kubejs/config/cooking_recipes.json').read_text())

    def test_exact_distinct_source_cost_bowl_feast_and_preserved_chopping_assets(self):
        self.assertEqual(checker.validate(self.plan, ROOT), 2)
        (first, _), (second, _) = checker.PORTS.values()
        self.assertNotEqual(first, second)
        self.assertEqual(first.count({'tag': 'forge:grain/rice'}), 3)
        self.assertEqual(second.count({'tag': 'forge:grain/rice'}), 1)

    def test_82_prior_definitions_preserved_except_native_lumpia_first_slot(self):
        original = sorted((copy.deepcopy(row) for row in self.plan['definitions'] if row['id'] not in checker.PORTS),
                          key=lambda row: row['id'])
        self.assertEqual(len(original), 82)
        self.assertEqual(len(self.plan['definitions']), 84)
        # Assert Ube's Delight 0.4.15's exact alternatives before reconstructing
        # the historical first slot for the unchanged 82-definition checksum.
        lumpia = next(row for row in original if row['id'] ==
                      'ubesdelight:farmersdelight/cooking/lumpia_from_cooking_pot')
        slots = lumpia['json']['ingredients']
        self.assertEqual(slots[0], [{'tag': 'forge:' + tag} for tag in
                                    ('raw_meat', 'raw_fishes', 'vegetables', 'mushrooms')])
        slots[0] = {'tag': 'farmersdelight:cabbage_roll_ingredients'}
        self.assertEqual(checker.fingerprint(original), self.ORIGINAL_DEFINITIONS_SHA256)
        changed = copy.deepcopy(original)
        changed[0]['json']['time'] = 999
        self.assertNotEqual(checker.fingerprint(changed), self.ORIGINAL_DEFINITIONS_SHA256)

    def test_paid_carrier_or_yield_drift_fails(self):
        plan = copy.deepcopy(self.plan)
        port = plan['definitions'][next(i for i, d in enumerate(plan['definitions']) if d['id'] == 'kubejs:food_eras/market_fried_rice')]['json']
        port.pop('carrier')
        with self.assertRaisesRegex(ValueError, 'divergent rice definition|rice carrier/input/yield'):
            checker.validate(plan, ROOT)

    def test_repeated_rice_and_native_quality_scope_do_not_silently_change(self):
        plan = copy.deepcopy(self.plan)
        recipe = plan['routes']['fruitsdelight:cooking/pineapple_fried_rice']['definitions'][0]['json']
        recipe['ingredients'].pop(2)
        with self.assertRaisesRegex(ValueError, 'divergent rice definition|rice carrier/input/yield'):
            checker.validate(plan, ROOT)

    def test_old_queued_fd_route_cannot_coexist_with_new_market_port(self):
        plan = copy.deepcopy(self.plan)
        plan['pending_source_ids'].append('kubejs:food_eras/market_fried_rice')
        with self.assertRaisesRegex(ValueError, 'old queued market'):
            checker.validate(plan, ROOT)


if __name__ == '__main__':
    unittest.main()
