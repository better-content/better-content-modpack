"""Pack-owned exploration loot sources and projections. No Minecraft dependencies."""
from collections import defaultdict
import os
import tempfile
import hashlib
import json
from pathlib import Path
import re
import tomllib

ROOT = Path(__file__).resolve().parents[2]
SOURCE = Path('scripts/loot')
DATA = Path('kubejs/data')
JS = Path('kubejs/server_scripts')
BEETLES = JS / 'transport/20_found_better_rail_beetles.js'
HOOKS = JS / 'utility/21_starter_hook_loot.js'
PNCR = JS / 'progression/82_pneumaticcraft_acquisition.js'
REGISTRY = DATA / 'forge/loot_modifiers/global_loot_modifiers.json'
ID = re.compile(r'[a-z0-9_.-]+:[a-z0-9_./-]+')


def require(test, message):
    if not test:
        raise ValueError(message)


def unique(pairs):
    result = {}
    for key, value in pairs:
        require(key not in result, f'duplicate JSON key: {key}')
        result[key] = value
    return result


def read(path):
    return json.loads(path.read_bytes(), object_pairs_hook=unique)


def encode(value):
    return json.dumps(value, indent=2, allow_nan=False) + '\n'


def digest(data):
    return hashlib.sha256(data).hexdigest()


def resource(key):
    require(ID.fullmatch(key) and not {'', '.', '..'}.intersection(key.replace(':', '/').split('/')),
            f'invalid resource ID: {key}')
    return key.split(':', 1)


def table_path(key):
    namespace, name = resource(key)
    return DATA / namespace / 'loot_tables' / (name + '.json')


def load_owners(source):
    owners, files = {}, {}
    for path in sorted((source / 'locations').rglob('*.json')):
        for key, row in read(path).items():
            resource(key)
            require(key not in owners, f'duplicate owner for {key}: {path} and {files.get(key)}')
            require(row.keys() <= {'kind', 'native', 'table', 'delivery', 'beetle', 'hooks', 'remove', 'calls', 'placement'},
                    f'unknown authoring field in {key}')
            require(row['kind'] in {'container', 'injection', 'helper', 'unresolved', 'retained', 'failure'},
                    f'unknown role for {key}')
            require(row.get('delivery', 'override') in ('matched', 'override'), f'bad delivery for {key}')
            if row.get('delivery') == 'matched':
                require(row.get('native') and 'table' in row, f'missing matched definition: {key}')
            if 'table' in row:
                table = row['table']
                require(isinstance(table, dict) and isinstance(table.get('pools'), list), f'invalid table {key}')
                require(row['kind'] != 'unresolved' or row.get('delivery') == 'matched',
                        f'cannot replace unresolved table {key}')
                require(table['pools'] or row['kind'] == 'injection', f'empty placeholder: {key}')
            owners[key], files[key] = row, str(path.relative_to(source))
    excluded = {}
    for reason, keys in read(source / 'excluded.json').items():
        for key in keys:
            resource(key)
            require(key not in owners and key not in excluded, f'conflicting disposition: {key}')
            excluded[key] = reason
    require(owners, 'no exploration loot owners')
    for key, row in owners.items():
        require('table' in row or (row['kind'] == 'unresolved' and 'native' not in row),
                f'missing authored table: {key}')
        if row['kind'] == 'unresolved':
            require(not {'beetle', 'hooks', 'remove', 'calls'} & row.keys(), f'unresolved writer: {key}')
        for child in row.get('calls', []):
            require(child in owners and child != key, f'{key}: unknown external helper {child}')
    if (source / 'rewards.json').exists():
        from rewards import apply_design
        apply_design(source, owners)
    return owners, files, excluded


def chance(value):
    require(type(value) in (int, float) and 0 <= value <= 1, f'invalid chance: {value}')
    return str(value)


def modifier_groups(keys, indent='    '):
    # Bound the number of varargs per exact-ID registration, not one modifier per chest.
    for start in range(0, len(keys), 32):
        targets = ',\n'.join(indent + '    ' + json.dumps(k) for k in keys[start:start+32])
        yield f'{indent}event.addLootTableModifier(\n{targets}\n{indent})'


def lootjs(owners, root, actions):
    """Keep original file positions, guards, item-major registration order and independent rolls."""
    beetle = actions['starter_package']
    resource(beetle['item'])
    require(re.fullmatch(r'\{[a-zA-Z0-9_:,]+\}', beetle['nbt']), 'invalid starter package marker')
    lines = ["// Found Beetles are an early rail-work exception to manufactured machine parts.",
             '// The item marker is read once by RailBeetleItem and yields fixed, ordinary supplies.',
             'LootJS.modifiers(event => {', "    if (!Platform.isLoaded('better_rail_beetle')) return"]
    for key, row in sorted(owners.items()):
        if 'beetle' in row:
            lines += [f"    event.addLootTableModifier('{key}')",
                      f"        .addLoot(Item.of('{beetle['item']}', '{beetle['nbt']}'))",
                      f"        .randomChance({chance(row['beetle'])})"]
    yield BEETLES, '\n'.join(lines + ['})', ''])

    order = actions['hook_order']
    require(len(set(order)) == len(order) and all(re.fullmatch('[a-z_]+', x) for x in order), 'bad hook order')
    hooks = sorted((row['hooks']['order'], key) for key, row in owners.items() if 'hooks' in row)
    require(len({i for i, _ in hooks}) == len(hooks), 'duplicate hook registration order')
    rates, targets = [], defaultdict(list)
    for _, key in hooks:
        hook = owners[key]['hooks']
        rates.append(f"        '{key}': {chance(hook['chance'])}")
        names = hook['items']
        require(len(set(names)) == len(names) and set(names) <= set(order), f'bad hook placement {key}')
        for name in names:
            targets[name].append(key)
    entries = []
    for name in order:
        keys = targets[name]
        if not keys:
            continue
        items = ',\n'.join(f"            '{key}'" for key in keys)
        value = 'Object.keys(earlyTables)' if len(keys) == len(hooks) else f'[\n{items}\n        ]'
        entries.append(f'        {name}: {value}')
    # The six original sites keep their own selections instead of rolling twice.
    general = defaultdict(list)
    for key, row in sorted(owners.items()):
        if 'general' in row and 'hooks' not in row:
            general[row['general']['hook_chance']].append(key)
    groups = [f'{group}.addLoot(Item.of(item).withCount(1)).randomChance({chance(rate)})'
              for rate, keys in general.items() for group in modifier_groups(keys, '        ')]
    template = (root / SOURCE / 'hooks.js.in').read_text()
    template = template.replace('@general@', '\n'.join(groups))
    yield HOOKS, template.replace('@rates@', ',\n'.join(rates)).replace('@placements@', ',\n'.join(entries))

    # Only own the final loot block. Recipe and trade policy stay in the original mixed script.
    before, marker, tail = (root / PNCR).read_text().partition('// The pinned PneumaticCraft mechanic-house chest')
    require(marker and tail.count('LootJS.modifiers') == 1 and tail.rstrip().endswith('})')
            and 'LootJS' not in before and tail.count('})') == 1, 'unexpected mechanic-house script boundary')
    lines = [marker + ' otherwise bypasses the',
             '// pressure/electronics tablet recipe with a direct Amadron Tablet loot entry.',
             'LootJS.modifiers(function (event) {']
    for key, row in sorted(owners.items()):
        if 'remove' in row:
            lines.append(f"    event.addLootTableModifier('{key}')")
            for item, reason in row['remove'].items():
                resource(item)
                lines.extend(f'        // {line}' for line in reason.splitlines())
                lines.append(f"        .removeLoot('{item}')")
    yield PNCR, before + '\n'.join(lines + ['})', ''])


def config_projection(text, fields):
    """Own only named single-line settings, not entire third-party configs."""
    section, found, result = '', set(), []
    for line in text.splitlines(keepends=True):
        if line.strip().startswith('['):
            section = line.strip()
        left, eq, right = line.partition('=')
        if eq and not left.lstrip().startswith('#'):
            key = section + '/' + left.strip()
            if key in fields:
                require(key not in found and '#' not in right, f'ambiguous config key {key}')
                found.add(key)
                line = left + '= ' + json.dumps(fields[key], allow_nan=False) + '\n'
        result.append(line)
    require(found == fields.keys(), f'missing config bindings: {fields.keys() - found}')
    projected = ''.join(result)
    tomllib.loads(projected)
    return projected


def provider_path(name):
    match = re.fullmatch(r'([^/]+)/(loot_modifiers|modifiers/loot_tables|mantle/loot_injectors)/(.+)\.json', name)
    require(match, f'unsupported contributor path: {name}')
    resource(match[1] + ':' + match[3])
    path = DATA / name
    require(path != REGISTRY, 'registry must be authored in forge.json')
    return path


def render(root, owners, actions, forge, providers):
    # Matched delivery is an explicit, checked no-op, not a fallback or merge. Overriding
    # an identical resource can change Forge's built-in/custom LootTableLoadEvent path.
    outputs = {table_path(k): encode(v['table']) for k, v in owners.items()
               if 'table' in v and v.get('delivery') != 'matched'}
    entries = forge['entries']
    require(forge['replace'] is True and len(entries) == len(set(entries)), 'invalid Forge registration order')
    for key in entries:
        resource(key)
    outputs[REGISTRY] = encode(forge)
    for name, binding in providers.items():
        path = provider_path(name)
        require(binding.keys() == {'targets', 'definition', 'delivery'} and binding['targets']
                and set(binding['targets']) <= owners.keys() and binding['delivery'] in ('matched', 'override'),
                f'invalid provider binding {name}')
        require(isinstance(binding['definition'], dict) and binding['definition'], f'empty provider {name}')
        if binding['delivery'] == 'override':
            outputs[path] = encode(binding['definition'])
    outputs.update(lootjs(owners, root, actions))
    for file, fields in actions['settings'].items():
        path = Path(file)
        require(path.parent in (Path('config'), Path('defaultconfigs'), Path('server-config/config-overrides'))
                and path.suffix == '.toml', f'bad settings path: {file}')
        if isinstance(fields, str):
            fields = actions['settings'][fields]
        outputs[path] = config_projection((root / path).read_text(), fields)
    return outputs


def content(value):
    return value if isinstance(value, bytes) else value.encode()


def check_outputs(root, owners, outputs, providers):
    errors = []
    for path, text in outputs.items():
        target = root / path
        if not target.is_file() or target.read_bytes() != content(text):
            errors.append(f'stale or missing generated output: {path}')
    for path in [*(table_path(key) for key in owners), *(provider_path(name) for name in providers)]:
        if path not in outputs and (root / path).exists():
            errors.append(f'unowned override on baseline: {path}')
    return errors


def apply(root, outputs):
    for path in outputs:
        require(not any((root / part).is_symlink() for part in (path, *path.parents)), f'symlink in {path}')
    for path, text in outputs.items():
        target = root / path
        if not target.exists() or target.read_bytes() != content(text):
            target.parent.mkdir(parents=True, exist_ok=True)
            with tempfile.NamedTemporaryFile(dir=target.parent, delete=False) as tmp:
                tmp.write(content(text))
            os.chmod(tmp.name, 0o644)
            os.replace(tmp.name, target)
            print('wrote', path)
