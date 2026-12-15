// node scripts/test_lining_splits.js [--reference|--loaded <runtime-dumps directory>]
// The default checks authored recipes, not a running world. --loaded additionally
// compares native RecipeManager rows and looks for overlapping inputs, including tags.
const assert = require('node:assert/strict')
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm')
const root = path.resolve(__dirname, '..')
const read = name => fs.readFileSync(path.join(root, name), 'utf8')
const prefix = 'kubejs:lining_splits/'
const palette = JSON.parse(read('kubejs/data/kubejs/tags/items/grout_linings.json')).values
const docs = read('docs/crushed-lining-split-plan.md').split('## Exact roster')[1]
const group = new Map()
let ns
for (const line of docs.split('\n')) {
    const section = /^### `(\w+)`/.exec(line), row = /^\| `(\w+)` \| ([A-Z]) \|$/.exec(line)
    if (section) ns = section[1]
    if (row) group.set(ns+':'+row[1], row[2])
}
assert.deepEqual([...group.keys()], palette)
const feed = source => 'kubejs:crushed_lining_'+source.replace(':','_')
const recipes = new Map()
vm.runInNewContext(read('kubejs/server_scripts/processing/lining_splits.js'), {
    ServerEvents:{recipes:fn=>fn({shaped:(result, pattern, key)=>({id:id=>{
        assert.equal(id,'kubejs:calcite_block')
        assert.deepEqual(JSON.parse(JSON.stringify([result,pattern,key])),['minecraft:calcite',['CC','CC'],{C:'kubejs:calcite_shard'}])
        assert(!recipes.has(id)); recipes.set(id,result)
    }}),custom:r=>({id:id=>{
        assert(id.startsWith(prefix) && !recipes.has(id), id)
        recipes.set(id, JSON.parse(JSON.stringify(r)))
    }})})}
})
assert.equal(recipes.get('kubejs:calcite_block'),'minecraft:calcite')
recipes.delete('kubejs:calcite_block')
const targets = {g:'subwild:gravel_pile',s:'subwild:sand_pile',r:'subwild:red_sand_pile',d:'subwild:dirt_pile',
    c:'minecraft:clay_ball',b:'kubejs:calcite_shard',j:'minecraft:flint',q:'minecraft:quartz',v:'minecraft:magma_cream',a:'minecraft:prismarine_shard'}
// Independent expected number of each loose item per 16 original rocks, in dry/wet order.
const budget = {G:[{g:12,s:4}], C:[{g:16},{g:12,d:4}], F:[{s:12,g:4},{s:12,q:1}], S:[{s:16}], R:[{r:16}],
    T:[{s:8},{c:4}], L:[{s:8,g:4},{s:8,c:4}], M:[{s:8},{c:8}], K:[{s:8},{c:16}], B:[{b:12,g:4}],
    W:[{b:16}], J:[{j:16}], Q:[{q:4}], V:[{v:16},null], O:[null], A:[null,{a:16}], H:[null], P:[null]}
const expected = new Map()
for (const [source, code] of group) {
    for (const wet of [false,true]) {
        const states = budget[code], payouts = states[wet && states.length===2 ? 1 : 0]
        if (!payouts) continue
        expected.set(prefix+source.replace(':','/')+(wet?'_wet':'_dry'), {
            type:'createsifter:sifting',ingredients:[{item:feed(source)},{item:'createsifter:'+(code==='V'?'brass':'string')+'_mesh'}],
            processingTime:500, waterlogged:wet, results:Object.entries(payouts).map(([k,n])=>n===16?{item:targets[k]}:{item:targets[k],chance:n/16})})
    }
    if (code==='O' && source.startsWith('subwild:')) expected.set(prefix+'wheels/'+source.split(':')[1], {
        type:'create:crushing',ingredients:[{item:source}],processingTime:500,results:[{item:'create:powdered_obsidian',chance:0.25}]})
}
assert.equal(group.size,103)
assert.equal(expected.size,190)
assert.deepEqual(recipes,expected)
console.log('PASS source: 103 sources accounted for, 186 exact sift recipes, four whole-obsidian Wheels recipes and calcite assembly')

if (process.argv.length>2) {
    assert(process.argv.length===4 && ['--reference','--loaded'].includes(process.argv[2]),'expected --reference or --loaded and a dumps directory')
    const dump = name=>JSON.parse(fs.readFileSync(path.join(process.argv[3],name+'.json'),'utf8'))
    const regs=dump('registries'), tags=dump('tags'), rr=dump('recipes')
    assert(regs.snapshot_id && regs.snapshot_id===tags.snapshot_id && regs.snapshot_id===rr.snapshot_id,'mixed snapshots')
    const rows=new Map(rr.recipes.map(r=>[r.id,r]))
    // Check complete, real consumer payments against effective item slots, not just
    // recipe names or matching material names. Reference mode does not claim the new
    // sifts were loaded there; use it to verify the outputs' existing destinations.
    for (const item of [...Object.values(targets),'create:powdered_obsidian']) assert(item in regs.items && !(item in regs.blocks),item)
    function grid(id,input,n,output,count) {
        const r=rows.get(id)
        assert(r?.parsed && r.type==='minecraft:crafting',id)
        const occupied=r.input_groups.filter(g=>!(Array.isArray(g.ingredient) && g.ingredient.length===0))
        assert.deepEqual(occupied.map(g=>g.ingredient),Array(n).fill({item:input}),id)
        assert.deepEqual(r.outputs.map(o=>[o.id,o.count]),[[output,count]],id)
    }
    for (const material of ['sand','red_sand','gravel','dirt']) grid('subwild:'+material,'subwild:'+material+'_pile',4,'minecraft:'+material,1)
    grid('kubejs:calcite_block','kubejs:calcite_shard',4,'minecraft:calcite',1)
    assert(!rows.has('kubejs:starcatcher/primitive_hook_flint'), 'retired fishing substitution')
    grid('upgrade_aquatic:prismarine_rod','minecraft:prismarine_shard',2,'upgrade_aquatic:prismarine_rod',1)
    grid('minecraft:magma_block','minecraft:magma_cream',4,'minecraft:magma_block',1)
    grid('minecraft:prismarine','minecraft:prismarine_shard',4,'minecraft:prismarine',1)
    console.log('PASS effective consumer slots and material sizes in reference snapshot:',rr.snapshot_id)
    if (process.argv[2]==='--reference') process.exit(0)
    const native=[...rows.values()].filter(r=>r.id.startsWith(prefix))
    assert.equal(native.length,expected.size,'not the implemented lining candidate')
    for (const r of native) {
        const e=expected.get(r.id)
        assert(e && r.parsed && !r.incomplete,r.id)
        assert.equal(r.serializer,e.type,r.id)
        assert.deepEqual(r.input_groups.map(g=>g.ingredient),e.ingredients,r.id)
        assert.equal(r.requirements.time,500,r.id)
        assert.equal(r.requirements.waterlogged??false,e.waterlogged??false,r.id)
        assert.deepEqual(r.outputs.map(o=>[o.kind,o.id,o.count,o.chance??1]),e.results.map(o=>['item',o.item,1,o.chance??1]),r.id)
        for (const o of r.outputs) assert(o.id in regs.items && !(o.id in regs.blocks),o.id)
    }
    const members=g=>new Set(g.alternatives.filter(a=>a.kind==='item').map(a=>a.id).concat(
        (Array.isArray(g.ingredient)?g.ingredient:[g.ingredient]).flatMap(i=>i?.tag?tags.item_tags[i.tag]||[]:i?.item?[i.item]:[])))
    const inputs=new Set(palette.map(feed).concat(['kubejs:crushed_lining_minecraft_moss_block','kubejs:crushed_lining_natures_spirit_red_moss_block']))
    const obsidian=new Set(palette.filter(i=>group.get(i)==='O'))
    for (const r of rows.values()) {
        if (r.id.startsWith(prefix) || !['createsifter:sifting','create:crushing'].includes(r.type)) continue
        for (const g of r.input_groups) for (const i of members(g)) {
            if (r.type==='createsifter:sifting') assert(!inputs.has(i),'competing or unintended sifter: '+r.id+' / '+i)
            if (r.type==='create:crushing' && obsidian.has(i)) assert(i==='minecraft:obsidian' && r.id==='kubejs:terrain_recovery/crushing/minecraft/obsidian','competing wheel: '+r.id+' / '+i)
        }
    }
    assert(rows.has('kubejs:terrain_recovery/crushing/minecraft/obsidian'),'missing native-host powder route')
    console.log('PASS loaded lining recipe definitions, loose outputs and input overlap:',rr.snapshot_id)
}
