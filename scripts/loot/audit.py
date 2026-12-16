"""Static source graph. Reference, condition and class hits are not observed drops."""
from collections import defaultdict
from fnmatch import fnmatchcase
import json
import re
import tomllib
import zipfile

from catalog import (DATA, PNCR, BEETLES, HOOKS, REGISTRY, ID, digest, read, require, table_path)
import structure_loot_inputs as inputs


def verify_drinks(root, general):
    jars = list((root / 'mods').glob('better-drinking-water-*.jar'))
    require(len(jars) == 1, 'expected one staged Better Drinking Water JAR')
    with zipfile.ZipFile(jars[0]) as jar:
        plants = json.loads(jar.read('plant_drinks.json'))['drinks']
    expected = {row['item'] for row in plants if row['item'].startswith('better_drinking_water:')}
    authored = {'better_drinking_water:' + name for name in general['drinks']}
    require(authored == expected, f'general drink catalogue drift: {sorted(authored ^ expected)}')


def qualify(name):
    return name if ':' in name else 'minecraft:' + name


def objects(node):
    if isinstance(node, dict):
        yield node
        for value in node.values():
            yield from objects(value)
    elif isinstance(node, list):
        for value in node:
            yield from objects(value)


def items(node):
    return {qualify(obj['name']) for obj in objects(node)
            if obj.get('type') in ('item', 'minecraft:item') and 'name' in obj}


def references(node):
    return {qualify(key) for key in inputs.table_references(node)}


def forge_links(modifier):
    # Include references inside inverted/alternative conditions for review, NOT as positive matches.
    targets = {qualify(obj['loot_table_id']) for obj in objects(modifier)
               if obj.get('condition') == 'forge:loot_table_id'}
    helpers = {qualify(modifier[k]) for k in ('loot_table', 'lootTable') if k in modifier}
    return targets, helpers


def restricts_tables(condition):
    """A table literal inside one branch of an OR does not restrict the other branches."""
    kind = condition.get('condition')
    if kind == 'forge:loot_table_id':
        return True
    terms = condition.get('terms', [])
    if kind in ('minecraft:any_of', 'minecraft:alternative'):
        return bool(terms) and all(restricts_tables(term) for term in terms)
    return kind == 'minecraft:all_of' and any(restricts_tables(term) for term in terms)


def sidecar_targets(doc):
    if 'name' in doc:  # Mantle
        return {qualify(doc['name'])}
    selector = doc['selector']  # Blueprint
    if isinstance(selector, str):
        return {qualify(selector)}
    require(selector.get('type') == 'names', f'unreviewed Blueprint selector {selector}')
    return {qualify(k) for k in selector['config']}


def source_inputs(root, owners, providers, outputs):
    """Fast drift guard, including new writers. No archive/cache dependency in source-only CI."""
    pins, scripts, extra, config = {}, {}, {}, {}
    for path in sorted((root / 'mods').glob('*.pw.toml')):
        pin = tomllib.loads(path.read_text())
        pins[path.name] = [pin['filename'], pin['download']['hash'], pin.get('side', 'both')]
    for folder in ('server_scripts', 'startup_scripts'):
        for path in sorted((root / 'kubejs' / folder).rglob('*.js')):
            rel = path.relative_to(root)
            if rel in outputs:
                continue
            data = path.read_bytes()
            if re.search(rb'LootJS|[Ll]oot[Tt]able|loot_(?:tables|modifiers)|(?<!#forge):chests?/', data):
                scripts[str(rel)] = digest(data)
    for path in sorted((root / DATA).glob('*/loot_tables/**/*.json')):
        rel = path.relative_to(root)
        key = rel.parts[2] + ':' + '/'.join(rel.parts[4:])[:-5]
        if key in owners:
            continue
        doc = read(path)
        if (doc.get('type') in ('minecraft:chest', 'chest') or key.split(':')[1].startswith(('chest/', 'chests/', 'inject/', 'injects/'))
                or references(doc) & owners.keys()):
            extra[str(rel)] = digest(path.read_bytes())
    for path in sorted((root / DATA).rglob('*.json')):
        rel = path.relative_to(root)
        name = rel.relative_to(DATA).as_posix()
        if (rel not in outputs and name not in providers
                and re.match(r'[^/]+/(?:loot_modifiers|mantle/loot_injectors|modifiers/loot_tables)/', name)):
            extra[str(rel)] = digest(path.read_bytes())
    for path in sorted((root / 'datapacks').rglob('*')):
        if path.is_file() and (path.suffix in {'.zip', '.nbt'} or 'loot' in path.relative_to(root).as_posix()
                               or (path.suffix == '.json' and b'loot_table' in path.read_bytes())):
            extra[str(path.relative_to(root))] = digest(path.read_bytes())
    for directory in ('config', 'defaultconfigs', 'server-config/config-overrides'):
        for path in sorted((root / directory).rglob('*')):
            if path.suffix not in {'.toml', '.json', '.cfg', '.json5'} or not path.is_file():
                continue
            # Don't pin unrelated gameplay settings in a shared config file.
            text = outputs.get(path.relative_to(root)) or path.read_text(errors='replace')
            lines = [s.strip() for s in text.splitlines()
                     if not s.lstrip().startswith(('#', '//')) and re.search(r'(?<!#forge):chests?/|replace_in_loot_tables|generateArmorLoot|generateChestLoot', s, re.I)]
            if lines:
                config[str(path.relative_to(root))] = lines
    for path in [root / 'config/lootr-common.toml', root / 'kubejs/config/quarantined_items.json']:
        config[str(path.relative_to(root))] = digest(path.read_bytes())
    # This file is owned by crafting policy; the loot filter consumes only the families array.
    families = json.loads((root / 'kubejs/config/crafting_policy.json').read_bytes())['families']
    config['kubejs/config/crafting_policy.json#families'] = inputs.fingerprint(
        [(f['disposition'], f['selectors']) for f in families
         if f['disposition'] in ('cut', 'authority', 'canonical_duplicate')])
    return {'mod_pins': inputs.fingerprint(pins), 'other_loot_scripts': scripts, 'other_pack_data': extra,
            'config_references': config}


def matched_inputs(owners, files, providers):
    """Cheap offline check of the no-op deliveries confirmed by the archive audit."""
    groups = defaultdict(dict)
    for key, row in owners.items():
        if row.get('delivery') == 'matched':
            groups[files[key]][key] = row['table']
    for name, binding in providers.items():
        if binding['delivery'] == 'matched':
            groups['providers.json'][name] = binding['definition']
    return {name: inputs.fingerprint(rows) for name, rows in sorted(groups.items())}


def verify_coverage(owners, excluded, observed, sources, raw):
    errors = []
    for key in sorted(observed - owners.keys() - excluded.keys()):
        errors.append('unclassified loot source: ' + key)
    for key, row in owners.items():
        provider = sources[key].split('!', 1)[0] if key in sources else None
        if row.get('native') != provider:
            errors.append(f'{key} expected native {row.get("native")}, found {provider}')
        if key not in observed and ('table' not in row or row.get('native')):
            errors.append('stale owner: ' + key)
        if row.get('delivery') == 'matched' and inputs.fingerprint(raw.get(key)) != inputs.fingerprint(row['table']):
            errors.append(f'{key}: authored definition no longer matches native delivery')
        for child in references(row.get('table', raw.get(key, {}))):
            if child not in owners or not (child in raw or 'table' in owners[child]):
                errors.append(f'{key}: unresolved child {child}')
    return errors


def closure(key, graph, path=()):
    require(key not in path, 'recursive loot references: ' + ' -> '.join((*path, key)))
    result = {key}
    for child in graph.get(key, ()):
        result.update(closure(child, graph, (*path, key)))
    return result


def bind_providers(modifiers, sidecars, providers, owners, errors):
    """Review the native targets even when a generated override masks the definition."""
    active = inputs.effective_injections(modifiers)
    auxiliary = dict(sidecars)
    registered = {}
    external = {}
    for key, doc in active.items():
        targets, _ = forge_links(doc)
        if not targets & owners.keys():
            continue
        if targets - owners.keys() or any(o.get('condition') == 'minecraft:inverted' for o in objects(doc)):
            external[key] = doc
            continue
        namespace, name = key.split(':', 1)
        registered[f'{namespace}/loot_modifiers/{name}.json'] = (key, targets)
    for path, doc in sidecars.items():
        targets = sidecar_targets(doc)
        if targets & owners.keys():
            name = path.split('!data/', 1)[1]
            require(name not in registered, f'duplicate injection provider: {name}')
            registered[name] = (path, targets)
    for name in sorted(providers.keys() | registered.keys()):
        if name not in providers or name not in registered:
            errors.append(f'new or missing injection provider: {name}')
            continue
        key, targets = registered[name]
        rule = providers[name]
        if sorted(targets) != rule['targets']:
            errors.append(f'{name}: changed native consumers {sorted(targets)}')
        doc = rule['definition']
        if rule['delivery'] == 'matched':
            raw = active[key] if key in active else sidecars[key]
            if inputs.fingerprint(raw) != inputs.fingerprint(doc):
                errors.append(f'{name}: authored contributor no longer matches native delivery')
        else:
            if key in active:
                new_targets, _ = forge_links(doc)
                require(doc.get('type') == active[key]['type'], f'changed modifier codec {name}')
                require(any(restricts_tables(c) for c in doc.get('conditions', [])),
                        f'broadened/untargeted override: {name}')
                active[key] = doc
            else:
                new_targets = sidecar_targets(doc)
                auxiliary[key] = doc
            require(not any(o.get('condition') == 'minecraft:inverted' for o in objects(doc)),
                    f'inversion may broaden provider: {name}')
            require(new_targets and new_targets <= targets, f'broadened/untargeted override: {name}')
    return active, auxiliary, external


def attach_markers(rows, markers, rules):
    # A marker may select one of several tables in Java. Don't count it as multiple containers.
    unresolved = []
    for marker in markers:
        template = marker['template'].split('!data/', 1)[1]
        options = [ids[marker['marker']] for pattern, ids in rules.items()
                   if fnmatchcase(template, pattern) and marker['marker'] in ids]
        require(len(options) <= 1, f'ambiguous placement marker: {marker}')
        if options:
            require(options[0] and set(options[0]) <= rows.keys(), f'unknown table for marker: {marker}')
            for key in options[0]:
                rows[key].setdefault('possible_markers', []).append(marker)
        elif re.search(r'chest|loot|crate|treasure|barrel|cache|vault', marker['marker'], re.I):
            unresolved.append(marker)
    return unresolved


def archive_evidence(scan, details, owners, files, excluded, actions, hooks, providers):
    native, sources, _, candidates, classes, modifiers, _ = scan
    worldgen = details['worldgen_consumers']
    # Exclude generated tables from discovery; include genuinely pack-only roots and nested references.
    observed = set(candidates) | worldgen.keys()
    for row in owners.values():
        observed.update(references(row.get('table', {})))
    errors = verify_coverage(owners, excluded, observed, sources, native)
    active, sidecars, external = bind_providers(modifiers, details['sidecars'], providers, owners, errors)
    rows, by_item, callers = {}, defaultdict(set), defaultdict(set)
    graph, direct = defaultdict(set), defaultdict(set)
    raw_graph, raw_items = {}, defaultdict(set)
    for key, owner in sorted(owners.items()):
        document = owner.get('table')
        uses = references(document)
        raw_graph[key] = uses | set(owner.get('calls', []))
        graph[key].update(raw_graph[key])
        raw_items[key].update(items(document))
        direct[key].update(raw_items[key])
        direct[key].update(items(owner.get('supplement', [])))
        lootjs = {k: owner[k] for k in ('beetle', 'hooks', 'remove', 'supplement') if k in owner}
        if 'general' in owner:
            general = owner['general']
            lootjs['drink_chance'] = general['drink_chance']
            direct[key].update('better_drinking_water:' + name for name in general['drinks'])
            lootjs.setdefault('hooks', {'items': actions['hook_order'], 'chance': general['hook_chance']})
        if 'hooks' in lootjs:
            direct[key].update('better_rehooked_grappling:' + name for name in lootjs['hooks']['items'])
        if 'beetle' in owner:
            direct[key].add(actions['starter_package']['item'])
        delivery = owner.get('delivery', 'override') if document else 'missing'
        status = 'generated' if delivery == 'override' else 'matched'
        if owner['kind'] in ('retained', 'unresolved'):
            status = owner['kind']
        rows[key] = dict(owner=files[key], kind=owner['kind'], status=status,
                         native=sources.get(key), document=document, delivery=delivery,
                         overrides=str(table_path(key)) if delivery == 'override' else None,
                         nested=sorted(uses), calls=owner.get('calls', []),
                         reward=owner.get('reward'),
                         lootjs=lootjs,
                         placements=details['placements'].get(key, []), placement=owner.get('placement'),
                         worldgen=worldgen.get(key, []), config_uses=[], forge=[], sidecars=[], code_witnesses=[],
                         contributors=[], external_conditions=[], hooks=[])
    for key, doc in native.items():
        if key not in rows:
            for child in references(doc) & rows.keys():
                callers[child].add(key)

    untargeted = []
    for modifier, doc in active.items():
        targets, helpers = forge_links(doc)
        if not targets:
            untargeted.append(modifier)
        for key in targets & rows.keys():
            if modifier in external:
                rows[key]['external_conditions'].append(modifier)
                continue
            rows[key]['forge'].append(modifier)
            rows[key]['contributors'].append(modifier.replace(':', '/loot_modifiers/') + '.json')
            graph[key].update(helpers)
            direct[key].update(items(doc))
            for field in ('item', 'addition', 'new_item'):
                if isinstance(doc.get(field), str) and ID.fullmatch(doc[field]):
                    direct[key].add(doc[field])
            if doc.get('type') == 'armoroftheages:add_item':
                # The modifier chooses one registered piece from an armor set, not a set item.
                name = 'armoroftheages:' + doc['armor_name']
                suffixes = ('_head', '_chest', '_legs', '_feet') if name.endswith('_armor') else ('',)
                direct[key].update(name + suffix for suffix in suffixes)
            if helpers - rows.keys():
                errors.append(f'{modifier}: unknown injection helper {helpers - rows.keys()}')
    for path, doc in sidecars.items():
        for key in sidecar_targets(doc) & rows.keys():
            rows[key]['sidecars'].append(path)
            rows[key]['contributors'].append(path.split('!data/', 1)[1])
            direct[key].update(items(doc))
            graph[key].update(references(doc))
            raw_graph[key].update(references(doc))
            raw_items[key].update(items(doc))
    for provider, indicator in hooks.items():
        matches = [name for name in classes if name.endswith(provider)]
        if len(matches) != 1:
            errors.append(f'expected one class for {provider}: {matches}')
        for key in indicator.get('tables', []):
            if key not in rows:
                errors.append(f'{provider}: unknown target {key}')
            else:
                rows[key]['code_witnesses'].extend(matches)
                rows[key]['hooks'].append(provider)
        if 'path_prefix' in indicator:
            for key in rows:
                if key.split(':')[1].startswith(indicator['path_prefix']):
                    rows[key]['code_witnesses'].extend(matches)
                    rows[key]['hooks'].append(provider)
    # Class literals and hook references are leads. They may include datagen and disabled code.
    for source, raw in classes.items():
        for token in re.findall(rb'(?:[a-z0-9_.-]+:)?(?:chests?|structures|village|outpost)/[a-z0-9_./-]+', raw):
            name = token.decode()
            if ':' in name:
                matches = [name]
            else:
                provider = source.split('!', 1)[0]
                matches = [k for k, row in owners.items() if k.endswith(':' + name) and row.get('native') == provider]
                if not matches:
                    matches = [qualify(name)]
            for key in matches:
                if key in rows:
                    rows[key]['code_witnesses'].append(source)
    for child in graph:
        for target in graph[child]:
            if target not in rows or rows[target]['kind'] == 'unresolved':
                errors.append(f'{child}: unreviewed linked source {target}')
            callers[target].add(child)
    for key, row in rows.items():
        row['called_by'] = sorted(callers[key])
        row['external_callers'] = sorted(callers[key] - rows.keys())
        row['code_witnesses'] = sorted(set(row['code_witnesses']))
        row['direct_items'] = sorted(direct[key])
        row['linked_tables'] = sorted(graph[key])
        # A nested LootTable entry uses the child's *raw* stock, not its root-only
        # LootJS supplements or Forge modifiers. Still check the full graph for cycles.
        closure(key, graph)
        selected = set(direct[key])
        for target in graph[key]:
            for child in closure(target, raw_graph):
                selected.update(raw_items[child])
        for item in selected:
            by_item[item].add(key)
    prefilled_items = defaultdict(list)
    for idx, inventory in enumerate(details['inventories']):
        for item in sorted({stack['id'] for stack in inventory['items'] if 'id' in stack}):
            prefilled_items[item].append(idx)
    # Hash independently discovered input sets, not generated results or our own classifications.
    buckets = defaultdict(dict)
    for key in observed & native.keys():
        buckets[sources[key].split('!', 1)[0]][key] = native[key]
    for key, raw in classes.items():
        if key.endswith(tuple(hooks)) or any(needle in raw for needle in (
                b'LootTableLoad', b'LootTableInject', b'LootModifier', b'LootEvent',
                b'LootTableModif', b'BuiltInLootTables', b'chests/', b'chest/')):
            buckets[key.split('!', 1)[0]][key] = digest(raw)
    # Include shadowed definitions, inactive registrations and prefilled templates in drift checks.
    locked = {'providers': {k: inputs.fingerprint(v) for k, v in sorted(buckets.items())},
              'layers': inputs.fingerprint({k: v for k, v in details['table_layers'].items() if k in observed}),
              'modifiers': inputs.fingerprint(modifiers), 'selectors': inputs.fingerprint(details['sidecars']),
              'worldgen': inputs.fingerprint(worldgen), 'placements': inputs.fingerprint(details['placements']),
              'markers': inputs.fingerprint(details['markers']), 'prefilled': inputs.fingerprint(details['inventories'])}
    report = dict(tables=rows, excluded=excluded, unclassified=sorted(observed - rows.keys() - excluded.keys()),
                  by_item={k: sorted(v) for k, v in sorted(by_item.items())},
                  native_layers={k: v for k, v in details['table_layers'].items() if k in observed},
                  markers=details['markers'], prefilled=details['inventories'], prefilled_by_item=prefilled_items,
                  sidecars=sidecars, providers=providers,
                  forge=active, forge_without_table_selector=untargeted, mixed_or_inverted=external,
                  hooks=hooks, actions=actions,
                  limitations='Static references only. Conditions, indirect/dynamic Java additions, tags, activation, '
                              'placement and personal rolls require runtime verification. Not a payout list.')
    return locked, report, errors
