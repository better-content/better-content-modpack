"""Compile the reviewed site assignments. No inference from chest size, biome or item value."""
from collections import defaultdict
import json
import re

from catalog import DATA, JS, chance, encode, modifier_groups, read, require, resource

SUPPLEMENTS = JS / 'policy/exploration_rewards.js'
RELICS = 'relics/loot_modifiers/relic_loot.json'
ACCESSORIES = ('relics:', 'artifacts:')


def count(low, high):
    require(type(low) is int and type(high) is int and 1 <= low <= high <= 64,
            f'invalid stack or roll count {low}..{high}')
    return low if low == high else {'type': 'minecraft:uniform', 'min': low, 'max': high}


def make_pool(name, choices, rate, index):
    entries = []
    for item, (low, high, weight) in choices.items():
        resource(item)
        require(item != 'minecraft:air' and type(weight) is int and weight > 0, f'bad choice: {item}')
        entry = {'type': 'minecraft:item', 'name': item, 'weight': weight}
        amount = count(low, high)
        if amount != 1:
            entry['functions'] = [{'function': 'minecraft:set_count', 'count': amount}]
        entries.append(entry)
    require(entries and rate > 0, f'empty reward: {name}')
    chance(rate)
    pool = {'name': f'better_content:{name}_{index}', 'rolls': 1, 'entries': entries}
    if rate < 1:
        pool['conditions'] = [{'condition': 'minecraft:random_chance', 'chance': rate}]
    return pool


def assign(key, owner, plan, design):
    role = plan['role']
    require(role in {'unique', 'normal', 'special'} and plan.keys() <= {
        'role', 'pools', 'omit', 'rolls', 'supplement', 'preserve', 'remove', 'signature', 'stock_from'},
        f'invalid reward assignment: {key}')
    require(role != 'unique' or plan.get('signature'), f'missing discovery: {key}')
    require('stock_from' not in plan or key in design['variants'], f'only variants can borrow stock: {key}')
    table = owner['table']
    original = table['pools']
    omit = plan.get('omit', [])
    rolls = plan.get('rolls', {})
    changes = omit + [int(i) for i in rolls]
    require(len(set(changes)) == len(changes) and all(0 < i <= len(original) for i in changes),
            f'unknown or conflicting pool edit: {key}')
    additions = []
    powers = 0
    tiers = design['accessories']
    for index, (name, rate) in enumerate(plan.get('pools', [])):
        choices = design['themes'][name]
        power = set(choices) & set(tiers['power'])
        if power:
            require(role == 'unique' and power == choices.keys() and not powers,
                    f'power treasure requires its own unique prize roll: {key}')
            powers += 1
        for item in choices:
            if item.startswith(ACCESSORIES):
                require(item in power or item in tiers['bonus'], f'unapproved accessory: {item}')
                require(choices[item][:2] == [1, 1], f'accessory stack: {item}')
        additions.append(make_pool(name, choices, rate, index))
    require(bool(changes or additions) != bool(plan.get('preserve')), f'unreviewed or conflicting reward: {key}')
    for item in plan.get('remove', []):
        resource(item)
    if plan.get('supplement'):
        require(not changes and additions, f'cannot rewrite raw caller: {key}')
        owner['supplement'] = additions
    elif additions or changes:
        owner['delivery'] = 'override'
        for index, bounds in rolls.items():
            original[int(index)-1]['rolls'] = count(*bounds)
        table['pools'] = [p for i, p in enumerate(original, 1) if i not in omit] + additions
        require(table['pools'], f'empty result: {key}')
    owner['reward'] = plan
    if role == 'normal' and 'preserve' not in plan:
        owner['general'] = design['general']


def apply_design(source, owners):
    design = read(source / 'rewards.json')
    sites = design['locations']
    drinks = design['general']['drinks']
    require(drinks and len(set(drinks)) == len(drinks) and all(re.fullmatch('[a-z0-9_]+', d) for d in drinks),
            'invalid general drink catalogue')
    require(sites.keys() == {k for k, v in owners.items() if v['kind'] == 'container'},
            'reward assignments must cover exactly the container catalogue')
    tiers = design['accessories']
    require(tiers.keys() == {'power', 'bonus'}, 'expected two accessory tiers')
    all_ids = [x for ids in tiers.values() for x in ids]
    require(len(all_ids) == len(set(all_ids)), 'duplicate accessory classification')
    require(not set(all_ids).intersection(read(source.parents[1] / 'kubejs/config/quarantined_items.json')['items']),
            'quarantined accessory')
    require(not sites.keys() & design['variants'].keys(), 'duplicate variant owner')
    for name in design['themes']:
        require(re.fullmatch('[a-z0-9_]+', name), f'invalid theme: {name}')
    used = {name for plan in [*sites.values(), *design['variants'].values()] for name, _ in plan.get('pools', [])}
    require(used == design['themes'].keys(), f'unbound themes: {used ^ design["themes"].keys()}')
    for key, plan in sites.items():
        assign(key, owners[key], plan, design)
    # Raw nested stock includes authored pools but not root-only LootJS effects.
    # Do not re-export the prize of a borrowed table to an ordinary room.
    from audit import closure, items, references
    graph = {k: references(v.get('table')) for k, v in owners.items()}
    for key, plan in {**sites, **design['variants']}.items():
        if plan['role'] == 'unique':
            continue
        stock = plan.get('stock_from', key)
        for table in closure(stock, graph):
            if table in owners:
                leaked = items(owners[table].get('table')) & set(tiers['power'])
                require(not leaked, f'{key}: borrowed power treasure from {table}: {leaked}')


def expand_variants(design, owners, files, excluded):
    # Variants have no native/migration counterpart. They are independent table IDs, not aliases.
    for key, plan in design['variants'].items():
        resource(key)
        require(key.startswith('better_content:expeditions/') and key not in owners and key not in excluded,
                f'invalid placement variant: {key}')
        row = {'kind': 'container', 'table': {'type': 'minecraft:chest', 'random_sequence': key, 'pools': []}}
        if 'stock_from' in plan:
            base = plan['stock_from']
            require(base in design['locations'], f'unknown base stock: {base}')
            row['table']['pools'].append({'name': 'better_content:site_stock', 'rolls': 1,
                                          'entries': [{'type': 'minecraft:loot_table', 'name': base}]})
        require(not plan.get('supplement') and not plan.get('omit') and not plan.get('rolls'),
                f'variant must own its prize directly: {key}')
        assign(key, row, plan, design)
        require(row['table']['pools'], f'no prize at {key}')
        owners[key] = row
        files[key] = 'rewards.json'


def relic_override(design, owners):
    # Native Relics is an unconditional Forge modifier. Keep it active for every other consumer.
    ids = design['native_relic_matches']
    require(ids and len(set(ids)) == len(ids) and all(owners[k]['kind'] == 'container' for k in ids),
            'invalid native Relics exclusions')
    return {'type': 'relics:relic_loot', 'conditions': [{'condition': 'minecraft:inverted', 'term': {
        'condition': 'minecraft:any_of', 'terms': [
            {'condition': 'forge:loot_table_id', 'loot_table_id': key} for key in ids]}}]}


def projections(source, owners, design):
    remove = defaultdict(list)
    additions = []
    for key, owner in sorted(owners.items()):
        plan = owner.get('reward', {})
        if plan.get('remove'):
            remove[tuple(plan['remove'])].append(key)
        if 'supplement' in owner:
            rolls = []
            for name, rate in plan['pools']:
                choices = design['themes'][name]
                total = sum(v[2] for v in choices.values())
                entries = [[item, *values] for item, values in choices.items()]
                rolls.append(f'        roll(ctx, {rate}, {total}, {json.dumps(entries)})')
            additions += [f"    event.addLootTableModifier('{key}').apply(ctx => {{", *rolls, '    })']
    # The named cache/flux additions are shared by many helpers. Filter once on the final root,
    # never on the helper itself, a backpack's raw draw, or an unrelated mob/block drop.
    affixes = design['omit_workshop_injections']
    require(len(set(affixes)) == len(affixes) and all(owners[k]['kind'] == 'container' for k in affixes),
            'invalid workshop exclusions')
    remove[tuple('better_tinkers_loot_affixes:' + item for item in (
        'affixed_part_cache', 'recasting_flux', 'shearing_flux', 'grafting_flux', 'ruinous_flux'))] = affixes
    lines = []
    for items, keys in remove.items():
        for group in modifier_groups(keys):
            lines.append(group)
            lines += [f"        .removeLoot('{item}')" for item in items]
    general = design['general']
    keys = sorted(k for k, row in owners.items() if 'general' in row)
    drinks = ',\n'.join(f"        'better_drinking_water:{name}'" for name in general['drinks'])
    js = (source / 'rewards.js.in').read_text().replace('@assignments@', '\n'.join(lines + additions))
    js = js.replace('@drinks@', drinks).replace('@drink_chance@', chance(general['drink_chance']))
    js = js.replace('@general@', '\n'.join(group + '.apply(addDrink)' for group in modifier_groups(keys)))
    return {SUPPLEMENTS: js, DATA / RELICS: encode(relic_override(design, owners))}
