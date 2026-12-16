"""Dry, single-biome baseline regression; does not simulate equipment, elevation or weather."""
import tomllib
import unittest
from pathlib import Path

CONFIG = Path(__file__).resolve().parents[1] / 'config'


def config(name):
    with (CONFIG / name).open('rb') as stream:
        return tomllib.load(stream)


class SeasonalWindowTest(unittest.TestCase):
    def test_regions_unexplored_extremes_with_shade(self):
        world = config('coldsweat/world.toml')
        limits = config('coldsweat/main.toml')['Difficulty']
        shade, unit = world['Misc']['Shade Temperature Offset']
        self.assertEqual(unit, 'c')
        # Interpolated seasonal offsets stay between the configured anchors.
        offsets = []
        for *temps, unit in world['Compatibility']['Seasons'].values():
            self.assertEqual(unit, 'C')
            offsets.extend(temps)
        expected = {
            'cold_boreal_taiga', 'cold_deciduous_forest', 'frozen_pine_taiga',
            'frozen_tundra', 'icy_heights', 'spires', 'arid_mountains',
            'ashen_woodland', 'dry_bushland', 'joshua_desert', 'outback', 'saguaro_desert',
        }
        checked = []
        for names, lo, hi, unit in world['Biomes']['Biome Temperatures']:
            if unit == 'mc':
                continue  # Standard bands covered by test_full_calendar.
            self.assertEqual(unit, 'c')
            checked.extend(names.split(','))
            self.assertLess(lo, hi)
            self.assertGreater(lo + min(offsets) + min(0, shade),
                               limits['Minimum Habitable Temperature'] * 25, names)
            self.assertLess(hi + max(offsets) + max(0, shade),
                            limits['Maximum Habitable Temperature'] * 25, names)
        self.assertCountEqual(checked, ['regions_unexplored:' + name for name in expected])

    def test_full_calendar(self):
        world = config('coldsweat/world.toml')
        limits = config('coldsweat/main.toml')['Difficulty']
        lower = limits['Minimum Habitable Temperature']
        upper = limits['Maximum Habitable Temperature']
        calendar = config('sereneseasons/seasons.toml')['time_settings']
        days = calendar['sub_season_duration']
        anchors = []
        for season in ('Spring', 'Summer', 'Autumn', 'Winter'):
            *temps, unit = world['Compatibility']['Seasons'][season]
            self.assertEqual(unit, 'C')
            anchors.extend(t / 25 for t in temps)
        offsets = [start + (anchors[(i + 1) % 12] - start) * d / days
                   for i, start in enumerate(anchors) for d in range(days)]
        bands = {biome: (lo, hi) for names, lo, hi, unit in world['Biomes']['Biome Temperatures']
                 for biome in names.split(',') if unit == 'mc'}
        self.assertEqual(len(set(bands.values())), 5)
        for biome, peak, cold in [('minecraft:taiga', 10, True), ('minecraft:savanna', 4, False)]:
            lo, hi = bands[biome]
            extreme = [d for d, offset in enumerate(offsets)
                       if (lo + offset < lower if cold else hi + offset > upper)]
            # Only nights (cold) or afternoons (hot), never an unsafe full day.
            self.assertTrue(all(hi + offset > lower and lo + offset < upper for offset in offsets))
            self.assertIn(peak * days, extreme)
            self.assertEqual(extreme, list(range(min(extreme), max(extreme) + 1)))
            # Seasonal Daylight defaults to 50,000 ticks per sunrise-to-sunrise cycle.
            cycles = len(extreme) * calendar['day_duration'] / 50_000
            self.assertLessEqual(3, cycles)
            self.assertLessEqual(cycles, 5)
        lo, hi = bands['minecraft:plains']
        self.assertTrue(all(lower < lo + offset <= hi + offset < upper for offset in offsets))


if __name__ == '__main__':
    unittest.main()
