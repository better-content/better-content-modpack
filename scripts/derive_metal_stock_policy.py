"""Derive exact recipe IDs from an effective runtime dump, not mod recipe filenames.
Run with the runtime-dumps directory as argument. Only introduce a melt for an
existing stock conversion that cannot use a native molten counterpart.
"""
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
SIZES = {'nuggets': 10, 'ingots': 90, 'storage_blocks': 810}
NON_METALS = {'nether_brick', 'brick', 'cheese', 'fake', 'hard_flesh'}
FALLOUT = 'fallout_wastelands_:'


def derive(path):
    def load(name):
        return json.loads((path / (name + '.json')).read_text())
    tags = load('tags')['item_tags']
    registry = load('registries')
    items = registry['items']
    recipes = load('recipes')['recipes']
    ids = {r['id'] for r in recipes}
    if 'minecraft:iron_block' not in ids or any(i.startswith('kubejs:metal_stock/') for i in ids):
        raise ValueError('Use a pre-policy recipe dump, not the output of this policy.')
    fluids = {k.split(':molten_')[1]: k for k in registry['fluids'] if ':molten_' in k}
    metals = {k.split('/', 1)[1] for k, v in tags.items() if k.startswith('forge:ingots/') and v}
    metals |= {i.split(':')[1][:-6] for i in items if i.endswith('_ingot')}
    metals |= {'uranium', 'tin', 'andesite_alloy'}
    metals -= NON_METALS
    stock = {}
    for m in sorted(metals):
        for tag, unit in SIZES.items():
            for i in tags.get('forge:' + tag + '/' + m, []):
                stock[i] = (m, unit)
        for i in items:
            name = i.split(':')[1]
            for s, unit in [('nugget', 10), ('ingot', 90), ('block', 810)]:
                if name in (m+'_'+s, s+'_of_'+m, s+'_'+m, m+s):
                    stock.setdefault(i, (m, unit))
    for i,m,unit in [(FALLOUT+'aluminiumnugget','aluminum',10),('alexscaves:uranium','uranium',90),('create:andesite_alloy','andesite_alloy',90)]:
        stock[i] = (m,unit)

    def members(i):
        return tags.get(i['id'], []) if i['kind']=='tag' else [i['id']]
    def melt_target(r):
        return next((f['id'] for f in r['fluids_out'] if f['id'] in fluids.values()), None)
    stock.update({'the_deep_void:dark_steel_scrap': ('deep_void_dark_steel',90),
                  'the_deep_void:block_of_dark_steel': ('deep_void_dark_steel',810),
                  'minecraft:waxed_copper_block': ('copper',810), 'goety:cursed_metal_block': ('cursed',810),
                  'goety:dark_metal_block': ('dark',810), 'the_deep_void:block_of_soul_fused_ingots': ('soul_fused',810)})
    removed, temps, unsupported, cooking = set(), {}, {}, {}
    # Native TCon can supply metal melts even without any registered ingot of
    # that metal (raw forms and material-cost tool parts still have recipes).
    metals.update({'tin','lead','aluminum','bronze','cadmium','titanium','thorium','osmium','nickel',
                   'bendalloy','duralumin','electrum','pewter'})
    melts = set()
    for r in recipes:
        fluid = melt_target(r)
        if r['type'] in ('tconstruct:melting','tconstruct:ore_melting') and fluid:
            m = fluid.split(':molten_')[1]
            for i in r['inputs']:
                melts.update((item,fluid) for item in members(i))
            current = r['requirements'].get('heat')
            if current is not None and current < 950 and m in metals - {'iron','copper'}:
                temps[r['id']]=950
            elif m=='iron' and r['id'].startswith('better_ore_geology:') and current and current>800:
                temps[r['id']]=800
    for r in recipes:
        if len(r['outputs']) != 1 or not r['inputs'] or r['fluids_in'] or r['fluids_out']:
            continue
        out=r['outputs'][0]; item=out['id']
        if item not in stock: continue
        m,size=stock[item]
        inputs=[members(i) for i in r['inputs']]
        if not all(inputs): continue
        flat={i for row in inputs for i in row}
        if all(i in stock and stock[i][0]==m and stock[i][1]!=size for i in flat):
            if m in fluids: removed.add(r['id'])
            else: unsupported.setdefault(m,[]).append(r['id'])
        elif r['type'] in ('minecraft:smelting','minecraft:blasting') and m in fluids and len(flat)>0:
            # Keep recoverable old stock and ingredients: a furnace-only feed now
            # melts to its former payout. Never stack an adapter on a native melt.
            removed.add(r['id'])
            for i in flat:
                if (i,fluids[m]) in melts or i in stock or items.get(i,{}).get('max_damage',0)>0: continue
                key=(i,fluids[m]); amount=size*out.get('count',1)
                cooking[key]=min(cooking.get(key,amount),amount)
    # Registering the new nugget activates this conditional Tinkers recipe.
    temps['tconstruct:smeltery/melting/metal/cadmium/nugget'] = 950
    # The pack also normalizes the *amount* on each full-chunk rewrite,
    # including those whose provider temperatures are already correct.
    geology = 'better_ore_geology:compat/tconstruct/melting/'
    for key in list(temps):
        if key.startswith(geology): del temps[key]
    for family in ('brassroot','copper_bloom','embercrown','ghostpitch','ironstone','tin_quartz'):
        removed.add(geology + family + '_small_chunk')
        temps[geology + family + '_chunk'] = {'copper_bloom':500, 'ironstone':800}.get(family,950)
    # Cast uranium is 90 mB stock. Retire the ore-multiplied, byproduct-bearing
    # raw melt *before* scheduling heat rewrites, including any queued override.
    uranium_raw = 'tconstruct:smeltery/melting/metal/uranium/raw'
    removed.add(uranium_raw)
    temps.pop(uranium_raw, None)
    # Netherite scrap has native debris melting/casting despite its nonmatching
    # fluid name. A scrap block is not a netherite ingot block.
    if 'netherite_scrap' in unsupported:
        removed.update(unsupported.pop('netherite_scrap'))
    # Forms not covered by a native melt need one explicit input, including old
    # untagged Fallout stock. Do not mint alternate item IDs for a canonical cast.
    forms = [(i,fluids[m],size) for i,(m,size) in stock.items() if m in fluids and
             (i,fluids[m]) not in melts and (i.startswith(FALLOUT) or i in {
              'minecraft:waxed_copper_block','alexscaves:uranium','createdeco:netherite_nugget',
              'create:andesite_alloy','create:andesite_alloy_block'})]
    # Non-placeable fluid identities are permanent (even if a future release
    # retires a recipe). Never derive registry membership at game startup from
    # optional recipes, or silently assign a new mod's ingot to another metal.
    catalog = json.loads((ROOT/'kubejs/config/stock_only_metals.json').read_text())
    if unknown := unsupported.keys() - catalog.keys():
        raise ValueError(f'Unreviewed metals without native melts: {sorted(unknown)}')
    by_id = {r['id']:r for r in recipes}
    specialty = []
    for m, ids in sorted(unsupported.items()):
        shapes, outputs = set(), set()
        heat = 950
        for id in ids:
            r = by_id[id]; o = r['outputs'][0]; shapes.add(o['id']); outputs.add(o['id']); value = 0
            for i in r['inputs']:
                group = members(i); shapes.update(group)
                assert all(stock[x] == stock[group[0]] for x in group), id
                value += stock[group[0]][1]*i.get('count',1)
            assert value == stock[o['id']][1]*o.get('count',1), id
        # Move existing furnace finishes onto the same fluid, at the old yield.
        # Don't smelt a damaged tool as though it were pristine, or match old
        # NBT-restricted inputs by item ID alone.
        feeds = {}
        for r in recipes:
            if r['type'] not in ('minecraft:smelting','minecraft:blasting') or len(r['outputs'])!=1: continue
            out=r['outputs'][0]
            if out['id'] not in shapes: continue
            removed.add(r['id'])
            for ing in r['inputs']:
                for item in members(ing):
                    if 'nbt' in ing or items[item].get('max_damage',0)>0 or item in shapes: continue
                    amount=stock[out['id']][1]*out.get('count',1)
                    feeds[item]=min(feeds.get(item,amount),amount)
        # Supersede decomposition only on actual stock or its migrated furnace
        # feed. Leave mixed-input specialty crafts, gear and alloying alone.
        for r in recipes:
            if r['type']!='tconstruct:melting' or len(r['inputs'])!=1: continue
            group = set(members(r['inputs'][0]))
            if group and group <= shapes.union(feeds):
                removed.add(r['id']); temps.pop(r['id'],None)
                heat=max(heat,r['requirements'].get('heat',0))
        removed.update(ids)
        for item,amount in feeds.items():
            cooking[item,'kubejs:molten_stock_'+m]=amount
        by_size = {}
        for item in sorted(shapes):
            size=stock[item][1]
            if item in outputs:
                if size in by_size: raise ValueError(f'Ambiguous casting result for {m}: {item}')
                by_size[size]=item
            specialty.append([item,m,size,heat,item in outputs])
    return {'removed_ids':sorted(removed), 'heat':sorted(temps.items()), 'stock_melts':sorted(forms), 'specialty':specialty,
            'former_furnace_feeds':[[i,f,a] for (i,f),a in sorted(cooking.items())]},unsupported

if __name__=='__main__':
    policy, unsupported = derive(Path(sys.argv[1]))
    (ROOT/'kubejs/config/metal_stock.json').write_text(json.dumps(policy,indent=2)+'\n')
    print('removed:',len(policy['removed_ids']),'heat:',len(policy['heat']),'feed adapters:',len(policy['former_furnace_feeds']))
    print('stock-only molten counterparts:', len(unsupported))
