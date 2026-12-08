// Recipe registration contract, not a survival test. Run from the pack root.
const assert = require('node:assert/strict')
const policy = require('../kubejs/config/metal_stock.json')
const deleted = new Set(), added = new Map(), original = new Map()
for (const [id] of policy.heat) original.set(id, {type:'tconstruct:melting',ingredient:{item:'test:feed'},result:{fluid:'test:metal',amount:40},temperature:300,time:90})
const pressure='better_ore_geology:compat/pneumaticcraft/separation/hotstone'
original.set(pressure,{results:[{item:'better_ore_geology:uranium_concentrate',count:4},{item:'better_ore_geology:cobalt_concentrate'},{item:'better_ore_geology:thorium_concentrate'}]})
const queued = { getId:()=> 'minecraft:iron_block' }
const rawUranium = 'tconstruct:smeltery/melting/metal/uranium/raw'
const queuedOre = {getId:()=>rawUranium}
const queuedAlloy = {getId:()=>'tconstruct:smeltery/melting/metal/electrum/raw', serialize(){}, json:JSON.stringify({...original.get('tconstruct:smeltery/melting/metal/electrum/raw'), kept:true})}
global.JsonIO = {read:()=> policy}
global.ServerEvents = {recipes(fn) { fn({addedRecipes:[queued,queuedOre,queuedAlloy], remove:({id})=>deleted.add(id), forEachRecipe({id},cb) {if(original.has(id)) cb({serialize(){},json:JSON.stringify(original.get(id))})}, custom(data) {return {id(id){assert(!added.has(id),id); added.set(id,data)}}}, replaceInput(){} }) }}
require('../kubejs/server_scripts/processing/metal_stock.js')
for (const id of ['minecraft:iron_block','minecraft:iron_ingot_from_iron_block','minecraft:gold_ingot_from_nuggets','fallout_wastelands_:tinnuggettoingot','alexscaves:uranium_from_shard','minecraft:copper_ingot_from_waxed_copper_block','better_ore_geology:thermal/furnace/ironstone_chunk']) assert(deleted.has(id),id)
assert.equal(queued.removed,true)
assert(queuedOre.removed && deleted.has(rawUranium) && !added.has(rawUranium), 'cast uranium cannot regain an ore-rate melt')
assert(queuedAlloy.removed && added.get(queuedAlloy.getId()).kept, 'rewrite the queued recipe, not its superseded native version')
for (const m of ['electrum','bendalloy','duralumin','pewter']) for(const form of ['raw','raw_block']) assert.equal(added.get(`tconstruct:smeltery/melting/metal/${m}/${form}`).temperature,950)
for (const id of ['minecraft:bucket','fallout_wastelands_:motherboardcraft','minecraft:coal_block','minecraft:raw_iron_block','kubejs:hand_workshop/grout/seared_brick']) assert(!deleted.has(id),id)
assert.equal(added.get('better_ore_geology:compat/tconstruct/melting/ironstone_chunk').temperature,800)
for (const [id,t] of policy.heat) {const d=added.get(id); assert.equal(d.temperature,t);assert.equal(d.result.amount,40);assert.equal(d.time,90)}
for(const [i,m,amount] of [['tinnugget','tin',10],['tiningot','tin',90],['tin_block','tin',810],['lead_ingot','lead',90],['aluminiumnugget','aluminum',10]]) {
    const path='fallout_wastelands_/'+i, melt=added.get('kubejs:metal_stock/melt/'+path)
    assert.equal(melt.temperature,950); assert.deepEqual(melt.result,{fluid:'tconstruct:molten_'+m,amount})
    for(const mode of (amount===810?['']:['/single_use','/multi_use'])) {
        const d=added.get('kubejs:metal_stock/cast/'+path+mode);assert.deepEqual(d.fluid,melt.result);assert.equal(d.result,'fallout_wastelands_:'+i)
        if(mode)assert.equal(d.cast_consumed,mode==='/single_use')
    }
}
assert.equal(added.get('kubejs:metal_stock/melt/alexscaves/uranium').type,'tconstruct:melting')
assert(!added.get('kubejs:metal_stock/melt/alexscaves/uranium').byproducts)
assert.deepEqual(added.get(pressure).results,[{item:'better_ore_geology:uranium_concentrate',count:4},{item:'tconstruct:cobalt_nugget',count:4},{item:'better_ore_geology:thorium_concentrate'}])
const names = require('../kubejs/config/stock_only_metals.json'), fluids = new Set(), flags = new Map()
global.JsonIO={read:()=>names}
global.StartupEvents={registry(type,fn){assert.equal(type,'fluid');fn({create(id){fluids.add(id);const v=new Set();flags.set(id,v);return {displayName(){return this},thickTexture(){return this},noBucket(){v.add('no bucket');return this},noBlock(){v.add('no block');return this}}}})}}
require('../kubejs/startup_scripts/progression/metal_stock_fluids.js')
const selectors = new Set()
for(const [item,m,size,heat,castable] of policy.specialty) {
    const id='molten_stock_'+m, path=item.replace(':','/'), melt=added.get('kubejs:metal_stock/melt/'+path)
    assert(fluids.has(id)); assert.equal(flags.get(id).size,2); assert(heat>800); assert.equal(melt.temperature,heat)
    assert.deepEqual(melt.result,{fluid:'kubejs:'+id,amount:size}); assert(!melt.byproducts)
    if(castable){const selector=[m,size].join('/');assert(!selectors.has(selector));selectors.add(selector)
        const d=added.get('kubejs:metal_stock/cast/'+path+(size===810?'':'/single_use'));assert.deepEqual(d.fluid,melt.result);assert.equal(d.result,item)}
}
assert(deleted.has('pneumaticcraft:compressed_iron_block_from_ingot'));assert(deleted.has('occultism:crafting/iesnium_nugget'));assert(!deleted.has('minecraft:bucket'))
console.log('PASS stock resizing, queued removals, burner/lava thresholds, exact Fallout casts, specialty round trips, uranium remelt and paid concentrates')
