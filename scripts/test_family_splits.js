// Static registration contract, not a Forge or in-world test.
const assert = require('node:assert/strict')
const geo = 'better_ore_geology:'
const item = item => ({item})
const tag = tag => ({tag})
const ritual = 'occultism:ritual/summon_foliot_crusher'
const fixtures = {
    [ritual]: {ingredients: ['iron','gold','copper','silver'].map(m => tag('forge:raw_materials/' + m)), pentacle_id:'test:keep'},
    'goety:empty_focus_craft2': {key:{i:tag('forge:raw_materials/iron'), x:item('bloodmagic:demonslate')}},
    'twilightforest:material/raw_ironwood': {ingredients:[item('twilightforest:liveroot'),item('minecraft:raw_iron'),tag('forge:nuggets/gold')]},
    'prettypipes:tag_filter_modifier': {key:{H:item('minecraft:iron_ore')}},
    'twilightforest:carminite_reactor': {key:{'%':tag('forge:ores/redstone')}},
    'rats:upgrades/idol_upgrade': {key:{R:tag('forge:storage_blocks/raw_gold')}}
}
const recipes = new Map()
const put = data => ({id(id) {assert(!recipes.has(id), id); recipes.set(id,data)}})
const localTags = new Set()
global.ServerEvents = {tags(type, fn) {assert.equal(type,'item'); fn({add(id){assert(id.startsWith('kubejs:geology_payment/'));localTags.add(id)}})}, recipes: fn => fn({remove() {}, custom: put, shapeless:(output,ingredients) => put({output,ingredients}), forEachRecipe({id},fn) {assert(fixtures[id],id);fn({serialize(){},json:JSON.stringify(fixtures[id])})}})}
require('../kubejs/server_scripts/processing/family_splits.js')
const sifts = [...recipes.values()].filter(r => r.type === 'createsifter:sifting')
assert.equal(sifts.length, 64)
assert.equal(new Set(sifts.map(r => JSON.stringify([r.ingredients, !!r.waterlogged]))).size, 64)
for (const r of sifts) {
    assert(r.ingredients[0].item.startsWith(geo+'crushed_')); assert(!r.minimumSpeed && !r.advanced)
    assert(r.results.some(o => o.chance === undefined)); assert(r.results.every(o => !o.chance || o.chance > 0 && o.chance <= 1))
}
const selected = family => recipes.get(geo+'compat/createsifter/sifting/'+family+'/andesite_wet').results
assert.deepEqual(selected('copper_bloom'), [item(geo+'gold_concentrate')]); assert.deepEqual(selected('brassroot'), [item(geo+'silver_concentrate')])
assert.deepEqual(recipes.get('kubejs:geology/raw_silver_assay').ingredients,Array(4).fill(geo+'silver_concentrate'))
for (const [id,key] of [['prettypipes:tag_filter_modifier','H'],['twilightforest:carminite_reactor','%']]) assert(localTags.has(recipes.get(id).key[key][1].tag))
const slots = recipes.get(ritual).ingredients
for (const [i,alt] of ['ore_chunk_ironstone','gold_concentrate','ore_chunk_copper_bloom'].entries()) assert.deepEqual(slots[i],[fixtures[ritual].ingredients[i], item(geo+alt)])
assert.deepEqual(slots[3], tag('forge:raw_materials/silver')); assert.equal(recipes.get(ritual).pentacle_id,'test:keep'); assert.deepEqual(recipes.get('goety:empty_focus_craft2').key.x,item('bloodmagic:demonslate'))
console.log('64 unique hand/machine sifts, deterministic pre-Foliot routes and slot-preserving adapters checked')
