"""Check effective registry/recipe/tag dumps after a full candidate restart.
Does not launch a server or substitute for using the machines in survival.
"""
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]


def verify(folder):
    def read(path):
        return json.loads(path.read_text())
    regs, recipes, tags = (read(folder / (name + '.json')) for name in ('registries','recipes','tags'))
    assert regs['snapshot_id'] == recipes['snapshot_id'] == tags['snapshot_id'], 'mixed dumps'
    rows = {r['id']:r for r in recipes['recipes']}
    policy = read(ROOT/'kubejs/config/metal_stock.json')
    palette = read(ROOT/'kubejs/data/kubejs/tags/items/grout_linings.json')['values']
    agg = ['kubejs:crushed_lining_'+i.replace(':','_') for i in palette]
    assert set(agg) <= regs['items'].keys(), 'not a fully restarted aggregate candidate'
    assert set(tags['item_tags']['kubejs:grout_linings']) == set(palette), 'wrong loaded grout palette'
    for source in ('minecraft:moss_block', 'natures_spirit:red_moss_block'):
        assert 'kubejs:crushed_lining_'+source.replace(':','_') in regs['items'], 'missing saved moss item'
        assert 'kubejs:grout_milling/'+source.replace(':','/') not in rows, 'retired moss still milled'
    def outputs(r):
        return [(s['id'],s.get('count',1)) for s in r['outputs']]
    def members(g):
        base = g.get('ingredient',{})
        if isinstance(base,dict):
            if 'tag' in base: return set(tags['item_tags'][base['tag']])
            if 'item' in base: return {base['item']}
        return {i['id'] for i in g['alternatives'] if i['kind']=='item'}
    mills = {i:[] for i in palette}
    for r in rows.values():
        if r['type']=='kaleidoscope_cookery:millstone':
            for i in members(r['input_groups'][0]) & mills.keys(): mills[i].append(r)
    for i,a in zip(palette,agg):
        assert len(mills[i])==1 and outputs(mills[i][0])==[(a,1)], ('ambiguous/missing mill',i)
    expected = set()
    for low in (1,2,4,8,16,32):
        for high in (2,4,8,16,32,64):
            if high<=low: continue
            for flip in (0,1):
                id=f'kubejs:hand_workshop/grout/linings_{low}_{high}_{flip}'
                groups=[set(),set(),set(),{'minecraft:clay_ball'}]
                for j,a in enumerate(agg): groups[int(bool(j&low))+(int(bool(j&high))^flip)].add(a)
                r=rows[id]; expected.add(id)
                assert outputs(r)==[('tconstruct:grout',3)] and r['serializer']=='minecraft:crafting_shapeless',id
                assert len(r['input_groups'])==4 and {frozenset(members(g)) for g in r['input_groups']}==set(map(frozenset,groups)),id
    assert {r['id'] for r in rows.values() if ('tconstruct:grout',3) in outputs(r) or any(o['id']=='tconstruct:grout' for o in r['outputs'])}==expected, 'extra grout producer'
    for name in ('seared_brick','seared_brick_blasting'):
        r=rows['kubejs:hand_workshop/grout/'+name]; assert members(r['input_groups'][0])=={'tconstruct:grout'} and outputs(r)==[('tconstruct:seared_brick',1)]
    assert not (stale:=set(policy['removed_ids']) & rows.keys()), sorted(stale)
    for id,t in policy['heat']: assert rows[id]['requirements']['heat']==t,id
    def melt(item,fluid,size,heat):
        r=rows['kubejs:metal_stock/melt/'+item.replace(':','/')]
        assert r['serializer']=='tconstruct:melting' and r['requirements']['heat']==heat,item
        assert members(r['input_groups'][0])=={item} and [(f['id'],f['count']) for f in r['fluids_out']]==[(fluid,size)],item
    def cast(item,fluid,size):
        base='kubejs:metal_stock/cast/'+item.replace(':','/')
        for suf in ([''] if size==810 else ['/single_use','/multi_use']):
            r=rows[base+suf];assert outputs(r)==[(item,1)] and [(f['id'],f['count']) for f in r['fluids_in']]==[(fluid,size)],base+suf
    for item,fluid,size in policy['stock_melts']+policy['former_furnace_feeds']:
        heat={'tconstruct:molten_iron':800,'tconstruct:molten_copper':500,'tconstruct:molten_netherite':1250}.get(fluid,950)
        melt(item,fluid,size,heat)
    for item,m,size,t,castable in policy['specialty']:
        fluid='kubejs:molten_stock_'+m;assert fluid in regs['fluids'],fluid
        melt(item,fluid,size,t)
        if castable: cast(item,fluid,size)
    for m,names in [('tin',['tinnugget','tiningot','tin_block']),('lead',['lead_nugget','lead_ingot','lead_block']),('aluminum',['aluminiumnugget','aluminum_ingot','aluminum_block'])]:
        for name,size in zip(names,[10,90,810]): cast('fallout_wastelands_:'+name,'tconstruct:molten_'+m,size)
    melt('alexscaves:uranium','tconstruct:molten_uranium',90,950); cast('alexscaves:uranium','tconstruct:molten_uranium',90)
    products = read(ROOT/'kubejs/config/ore_products.json')
    geo = 'better_ore_geology:'
    assert set(products['nuggets'].values()) <= regs['items'].keys()
    for metal, nugget in products['nuggets'].items():
        provider = 'better_ore_geology' if metal in ('molybdenum','titanium','thorium') else 'tconstruct'
        fluid = f'{provider}:molten_{metal}'
        if provider == 'better_ore_geology':
            melt(nugget,fluid,10,950)
            cast(nugget,fluid,10)
        legacy = geo+metal+'_concentrate'
        assert legacy in regs['items'] and geo+'compat/tconstruct/melting/concentrate_'+metal not in rows
        recovery = rows['kubejs:geology/recover/'+metal]
        assert members(recovery['input_groups'][0]) == {legacy}
        assert outputs(recovery) == [(nugget, 1 if metal=='tungsten' else 4)]
        if metal in ('uranium','thorium'):
            assert nugget in tags['item_tags'][geo+'radioactive_forms/'+metal+'/final_forms']
    for family, split in products['families'].items():
        assert outputs(rows['kubejs:geology/recover/'+family]) == [(geo+'crushed_'+family,1)]
        if split['primary'] not in products['nuggets']: continue
        path = 'kubejs:geology/melting/' if family=='highland_skarn' else geo+'compat/tconstruct/melting/'
        direct = rows[path+family+'_chunk']
        assert direct['serializer']=='tconstruct:melting' and members(direct['input_groups'][0])=={geo+'ore_chunk_'+family}
        assert [f['count'] for f in direct['fluids_out']]==[5],family
    for r in rows.values():
        assert not any(i.startswith(geo) and (i.endswith('_concentrate') or i.startswith(geo+'rinsed_')) for i,_ in outputs(r)), r['id']
    print('Loaded grout and metal contracts passed:',regs['snapshot_id'])


if __name__=='__main__': verify(Path(sys.argv[1]))
