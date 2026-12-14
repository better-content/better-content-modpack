"""Compare zero-luck selections for specific direct ingredients, not whole game payouts."""
from collections import Counter
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from catalog import ROOT, SOURCE, load_owners, read, require

# Count only the named opportunities. In particular a roost may have several caches.
CASES = {
    'alexscaves:disc_fragment_tasty': (9, {'alexscaves:chests/licowitch_tower': 5,
                                          'alexscaves:chests/licowitch_tower_secret': 1}),
    'cataclysm:amethyst_crab_shell': (8, {'cataclysm:chests/amethyst_nest_chest': 2}),
    'iceandfire:manuscript': (3, {'iceandfire:chest/ice_dragon_roost': 1}),
    'the_bumblezone:pollen_puff': (1, {'the_bumblezone:structures/pirate_ship/storage': 2,
                                       'the_bumblezone:structures/pirate_ship/storage_compass': 1}),
}


def integers(value):
    if isinstance(value, dict):
        require(value.get('type', 'minecraft:uniform') == 'minecraft:uniform', 'unsupported number provider')
        return range(int(value['min']), int(value['max']) + 1)
    return [int(value)]


def combine(a, b):
    result = Counter()
    for i, x in a.items():
        for j, y in b.items():
            result[i + j] += x * y
    return result


def selection(pool, item):
    matches = [entry for entry in pool['entries'] if entry.get('name') == item]
    if not matches:
        return {0: 1}
    require(not pool.get('functions') and all(e['type'].removeprefix('minecraft:') == 'item'
            and not e.get('conditions') for e in pool['entries']), f'not a simple item pool: {item}')
    probability = 1.0
    for condition in pool.get('conditions', []):
        require(condition['condition'] == 'minecraft:random_chance', f'unsupported condition: {item}')
        probability *= condition['chance']
    total = sum(e.get('weight', 1) for e in pool['entries'])
    draw = Counter({0: 1.0})
    for entry in matches:
        chance = entry.get('weight', 1) / total
        functions = entry.get('functions', [])
        require(len(functions) == 1 and functions[0]['function'].removeprefix('minecraft:') == 'set_count'
                and not functions[0].get('add') and not functions[0].get('conditions'), f'check quantity: {item}')
        counts = integers(functions[0]['count'])
        draw[0] -= chance
        for count in counts:
            draw[count] += chance / len(counts)
    rolls = integers(pool['rolls'])
    result = Counter({0: 1.0 - probability})
    subtotal = {0: 1}
    for n in range(max(rolls) + 1):
        if n in rolls:
            for count, mass in subtotal.items():
                result[count] += probability * mass / len(rolls)
        subtotal = combine(subtotal, draw)
    return result


def visit(owners, item):
    result = {0: 1}
    for key, number in CASES[item][1].items():
        for pool in owners[key]['table']['pools']:
            distribution = selection(pool, item)
            for _ in range(number):
                result = combine(result, distribution)
    require(abs(1 - sum(result.values())) < 1e-9, 'incomplete distribution')
    return result


def describe(distribution, goal):
    mean = sum(i * p for i, p in distribution.items())
    def enough(d):
        return sum(p for i, p in d.items() if i >= goal)
    return (f'none {distribution[0]:.1%}, mean {mean:.2f}, >= {goal}: {enough(distribution):.2%}, '
            f'>= {goal} across two visits: {enough(combine(distribution, distribution)):.2%}')


if __name__ == '__main__':
    source = ROOT / SOURCE
    base = {key: row for file in (source / 'locations').rglob('*.json') for key, row in read(file).items()}
    current, _, _ = load_owners(source)
    for item, (goal, _) in CASES.items():
        print(item)
        for label, inputs in [('base', base), ('plan', current)]:
            print(' ', label, describe(visit(inputs, item), goal))
