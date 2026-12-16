"""python3 scripts/loot {check,audit,build,show}; see README.md in this directory."""
import argparse
from collections import Counter
import json
from pathlib import Path
import subprocess
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import structure_loot_inputs as inputs
import placements
import rewards
from audit import (archive_evidence, attach_markers, closure, items, matched_inputs,
                   references, source_inputs, verify_drinks)
from catalog import (ROOT, SOURCE, apply, check_outputs, encode, load_owners, read,
                     render, require)


SOURCE_DIR = ROOT / SOURCE
REPORT_DIR = ROOT / 'build/loot'


def compare(expected, current, prefix=''):
    errors = []
    for key in sorted(expected.keys() | current.keys()):
        label = prefix + key
        if key not in expected or key not in current:
            errors.append('added or removed input: ' + label)
        elif isinstance(current[key], dict) and isinstance(expected[key], dict):
            errors.extend(compare(expected[key], current[key], label + '/'))
        elif expected[key] != current[key]:
            errors.append('changed input: ' + label)
    return errors


def observe(path, report):
    """Attach a separately identified runtime observation. Never compile a loaded table back into data."""
    doc = read(path)
    require(doc['schema'] == 'bc.loot.v1' and doc['complete'] is True and doc['error_count'] == 0
            and len(doc['tables']) == doc['table_count'] == doc['registered_table_count'],
            f'incomplete/unsupported loot dump: {path}')
    tables = doc['tables']
    known = report['tables'].keys() | report['excluded'].keys()
    discovered = {k for k, v in tables.items() if v.get('type') == 'minecraft:chest'
                  or k.split(':', 1)[-1].startswith(('chest/', 'chests/', 'structures/', 'inject/', 'injects/'))}
    observed = {}
    missing = []
    for key, row in report['tables'].items():
        if key not in tables:
            missing.append(key)
            continue
        table = tables[key]
        discovered.update(references(table))
        observed[key] = inputs.fingerprint(table)
        row['loaded'] = {'sha256': observed[key], 'pools': [p.get('name') for p in table.get('pools', [])],
                         'items': sorted(items(table)), 'nested': sorted(references(table)), 'document': table}
    # A loaded table can have additional event-injected pools. Keep this separate from
    # the archive index: Forge post-roll modifiers and LootJS aren't serialized here.
    graph = {k: references(tables[k]) for k in observed}
    loaded_items = {}
    for key in sorted(observed):
        for item in sorted(set().union(*(items(tables.get(k)) for k in closure(key, graph)))):
            loaded_items.setdefault(item, []).append(key)
    report['loaded_by_item'] = loaded_items
    report['observation'] = {'path': str(path), 'snapshot_id': doc['snapshot_id'], 'missing': missing,
                             'unclassified': sorted(discovered - known), 'observed': len(observed),
                             'tables_sha256': inputs.fingerprint(observed)}
    print('loaded:', doc['snapshot_id'], len(observed), 'table definitions; absent:', missing)
    baseline = read(SOURCE_DIR / 'loaded.lock.json')['tables']
    return (['unclassified loaded reference: ' + key for key in sorted(discovered - known)]
            + ['missing authored table in runtime: ' + key for key in missing if report['tables'][key]['document']]
            + compare(baseline, observed, 'loaded table/'))


def attach_filters(report):
    known = report['by_item'].keys() | report.get('loaded_by_item', {}).keys()
    result = subprocess.run(['node', SOURCE_DIR / 'filters.js'], cwd=ROOT,
                            input=encode(sorted(known)), text=True, stdout=subprocess.PIPE, check=True)
    filters = report['filters'] = json.loads(result.stdout)
    index = report['filter_targets'] = {}
    for scope in ('all', 'chest_context'):
        for item in filters[scope]:
            index.setdefault(item, {})[scope] = 'remove'
    for item, rule in filters['conversions'].items():
        index.setdefault(item, {})['conversion'] = rule
    for item in ('potion', 'splash_potion', 'lingering_potion', 'tipped_arrow'):
        index.setdefault('minecraft:' + item, {})['stack_check'] = 'bcIsDisabledPotionDelivery'
    for item, rules in index.items():
        for table in set(report['by_item'].get(item, [])) | set(report.get('loaded_by_item', {}).get(item, [])):
            report['tables'][table].setdefault('potential_filters', {})[item] = rules


def show(name):
    path = REPORT_DIR / 'report.json'
    require(path.exists(), 'run audit first to create build/loot/report.json')
    report = read(path)
    if report['errors']:
        print('Warning: this report has unresolved check failures; see report.json', file=sys.stderr)
    matches = report['tables'].get(name) or report['excluded'].get(name)
    if name in report['tables']:
        matches = dict(matches, provider_rules={k: report['providers'][k] for k in matches['contributors']},
                       hook_notes={k: report['hooks'][k]['note'] for k in matches['hooks']},
                       shared_rules={k: report['mixed_or_inverted'][k] for k in matches['external_conditions']})
    if matches is None and any(name in report.get(index, {}) for index in
                               ('by_item', 'loaded_by_item', 'prefilled_by_item', 'filter_targets')):
        matches = {'static_references': report['by_item'].get(name, []),
                   'potential_filters': report['filter_targets'].get(name, {}),
                   'prefilled': [report['prefilled'][i] for i in report['prefilled_by_item'].get(name, [])]}
        if 'loaded_by_item' in report:
            matches['loaded_definitions'] = report['loaded_by_item'].get(name, [])
    if matches is None:
        matches = [key for key, row in report['tables'].items()
                   if name in key or name in row['owner'] or name in str(row['placements'])
                   or name in str(row['placement']) or name in str(row['contributors'])
                   or name in str(row.get('possible_markers', []))]
    require(matches, f'no static reference for {name}')
    print(encode(matches))


def run(args):
    if args.command == 'show':
        require(args.name, 'show needs a table ID, item ID or search string')
        show(args.name)
        return 0
    require(not args.name, 'unexpected argument')
    require(args.command != 'check' or not (args.fetch or args.loaded), 'use audit for native inputs')
    owners, files, excluded = load_owners(SOURCE_DIR)
    forge, actions, hooks, providers = [read(SOURCE_DIR / (name + '.json'))
                                       for name in ('forge', 'actions', 'hooks', 'providers')]
    design = read(SOURCE_DIR / 'rewards.json')
    sites = read(SOURCE_DIR / 'placements.json')
    rewards.expand_variants(design, owners, files, excluded)
    placements.validate(sites, owners, design['variants'])
    templates = {placements.template_path(key) for key in sites}
    outputs = render(ROOT, owners, actions, forge, providers)
    outputs.update(rewards.projections(SOURCE_DIR, owners, design))
    fast = source_inputs(ROOT, owners, providers, outputs)
    fast['placement_rules'] = inputs.fingerprint(sites)
    fast['bindings'] = inputs.fingerprint({k: [v['kind'], v.get('native'), v.get('calls')] for k, v in owners.items()})
    fast['matched'] = matched_inputs(owners, files, providers)
    fast['excluded'] = inputs.fingerprint(excluded)
    fast['providers'] = inputs.fingerprint({k: v['targets'] for k, v in providers.items()})
    markers = read(SOURCE_DIR / 'markers.json')
    fast['hooks'] = inputs.fingerprint(hooks)
    fast['marker_rules'] = inputs.fingerprint(markers)
    fast['forge_order'] = inputs.fingerprint(forge)
    lock_path = SOURCE_DIR / 'inputs.lock.json'
    locked = read(lock_path) if lock_path.exists() else {}
    errors = compare(locked.get('source', {}), fast)
    for key, row in owners.items():
        for child in references(row.get('table', {})):
            if child not in owners or owners[child]['kind'] == 'unresolved':
                errors.append(f'{key}: unknown/unresolved nested table {child}')
    if args.command == 'check':
        placements.verify_outputs(ROOT, sites)
    if args.command in ('audit', 'build'):
        verify_drinks(ROOT, design['general'])
        details = {}
        scan = inputs.load(ROOT, fetch=args.fetch, pack_tables=False, details=details, registry=forge,
                           generated_providers=providers.keys() | templates | {rewards.RELICS},
                           template_inputs=templates)
        foreign, report, issues = archive_evidence(scan, details, owners, files, excluded, actions, hooks, providers)
        errors += issues + compare(locked.get('archives', {}), foreign)
        outputs.update(placements.compile_templates(ROOT, sites, details['template_inputs'], report))
        require(report['forge'].get('relics:relic_loot') == {'type': 'relics:relic_loot', 'conditions': []},
                'native Relics modifier changed')
        report['forge']['relics:relic_loot'] = rewards.relic_override(design, owners)
        report['forge_without_table_selector'].remove('relics:relic_loot')
        for key in design['native_relic_matches']:
            report['tables'][key]['native_relics_excluded'] = True
        for key in design['omit_workshop_injections']:
            report['tables'][key]['workshop_injections_removed'] = True
        report['unresolved_markers'] = attach_markers(report['tables'], details['markers'], markers)
        if report['unresolved_markers']:
            errors.append('unmapped loot-like placement markers: see report.json')
        for file, lines in fast['config_references'].items():
            if isinstance(lines, list):
                for key, row in report['tables'].items():
                    if any(key in line for line in lines):
                        row['config_uses'].append(file)
        if args.loaded:
            errors.extend(observe(args.loaded, report))
        attach_filters(report)
        for item in design['accessories']['power']:
            for key in set(report['by_item'].get(item, [])) | set(report.get('loaded_by_item', {}).get(item, [])):
                plan = report['tables'][key].get('reward')
                if plan and plan['role'] != 'unique' and item not in plan.get('remove', []):
                    errors.append(f'{key}: power treasure outside unique loot: {item}')
        for name, choices in design['themes'].items():
            for item in choices.keys() & report['filter_targets'].keys():
                errors.append(f'{name}: new reward has a progression filter or conversion: {item}')
        report['config_references'] = fast['config_references']
        REPORT_DIR.mkdir(parents=True, exist_ok=True)
        candidate = {'source': fast, 'archives': foreign}
        (REPORT_DIR / 'inputs.lock.json').write_text(encode(candidate))
        print('source graph:', REPORT_DIR / 'report.json')
        print('routes:', dict(Counter(row['status'] for row in report['tables'].values())))
        print('unresolved:', ', '.join(k for k, row in owners.items() if row['kind'] == 'unresolved'))
    stale = check_outputs(ROOT, owners, outputs, providers)
    if args.command == 'build' and not errors and not any(s.startswith('unowned') for s in stale):
        apply(ROOT, outputs)
        stale = check_outputs(ROOT, owners, outputs, providers)
    errors.extend(stale)
    if args.command in ('audit', 'build'):
        report['errors'] = errors
        (REPORT_DIR / 'report.json').write_text(encode(report))
    if errors:
        for error in errors:
            print(error, file=sys.stderr)
        return 1
    print(f'{args.command}: {len(owners)} owners, {len(excluded)} exclusions, {len(providers)} provider bindings, '
          f'{len(outputs) + (len(sites) if args.command == "check" else 0)} projections match. '
          'Not a gameplay or generated-site test.')
    return 0


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('command', choices=['check', 'audit', 'build', 'show'])
    parser.add_argument('name', nargs='?')
    parser.add_argument('--fetch', action='store_true', help='allow downloading missing hash-pinned inputs')
    parser.add_argument('--loaded', type=Path, help='compare against an existing complete bc.loot.v1 dump')
    try:
        sys.exit(run(parser.parse_args()))
    except (KeyError, ValueError, TypeError, OSError, subprocess.CalledProcessError) as error:
        sys.exit(f'loot: {error}')
