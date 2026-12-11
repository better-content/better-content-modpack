"""Check the shipped EMI rules against the audit. Pass before/after observer client dirs
for a membership comparison (the numeric display keys are local to each EMI bake).
"""
import argparse
import csv
import json
from collections import Counter
from pathlib import Path

AUDIT = Path(__file__).resolve().parent
FILTERS = AUDIT.parents[2] / 'kubejs/assets/emi/recipe/filters'
FILES = {
    'duplicate_ore_lookup_tags': 'hide: duplicate item-tag listing',
    'inactive_ore_placements': 'hide: unattached placement',
    'retired_jumbo_displays': 'hide: retired station display',
}


def table(path):
    with path.open() as handle:
        return list(csv.DictReader(handle, delimiter='\t'))


def read_rules():
    audit = table(AUDIT / 'display-candidates.tsv')
    hidden = set()
    for filename, disposition in FILES.items():
        expected = Counter((r['category'], r['display_id']) for r in audit
                           if r['disposition'] == disposition)
        rules = json.loads((FILTERS / (filename + '.json')).read_text())['filters']
        actual = Counter((r['category'], r['id']) for r in rules)
        if not expected or expected != actual or any(set(r) != {'category', 'id'} for r in rules):
            raise ValueError(f'{filename}: filters differ from category-qualified audit entries')
        hidden.update(actual)
    return hidden


def observed(client):
    displays = {r['key']: (r['category'], r['display_id'])
                for r in table(client / 'ore-displays.tsv')}
    return {r['item']: {side: Counter(displays[key] for key in r[side].split(',') if key)
                        for side in ('R', 'U')} for r in table(client / 'ore-lookups.tsv')}


def verify(before, after, hidden):
    if before.keys() != after.keys():
        raise ValueError('The two probes did not query the same items')
    seen = set()
    errors = []
    for item, lookups in before.items():
        for side, baseline in lookups.items():
            seen.update(hidden.intersection(baseline))
            expected = Counter({k: n for k, n in baseline.items() if k not in hidden})
            actual = after[item][side]
            if expected != actual:
                errors.append(f'{item} {side}: missing={expected-actual} extra={actual-expected}')
    if hidden != seen:
        raise ValueError(f'Baseline did not exercise {len(hidden-seen)} rules')
    if errors:
        raise ValueError(f'{len(errors)} changed lookups beyond the filter set:\n' + '\n'.join(errors[:10]))
    print(f'{len(before)} item lookups matched in both directions after filtering')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--compare', nargs=2, type=Path, metavar=('BEFORE', 'AFTER'))
    args = parser.parse_args()
    hidden = read_rules()
    print(f'{len(hidden)} exact category/display filters matched the ledger')
    if args.compare:
        verify(*(observed(p) for p in args.compare), hidden)
