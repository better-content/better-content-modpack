// Check the registered progression recipes without starting Forge.
const assert = require('node:assert/strict')
const recipes = new Map(), removals = [], substitutions = [], oreTagRemovals = new Map()
const geo = 'better_ore_geology:'
const item = item => ({item})
const register = recipe => ({id(id) {
    assert(!recipes.has(id), id)
    recipes.set(id, recipe)
}})
const event = {
    custom: register,
    shaped: (result, pattern, key) => register({result, pattern, key}),
    shapeless: (result, ingredients) => register({result, ingredients}),
    smelting: (result, input) => register({result, input}),
    blasting: (result, input) => register({result, input}),
    remove: filter => removals.push(filter),
    replaceInput: (...args) => substitutions.push(args),
}
global.Item = {exists: () => true}
global.Platform = {isLoaded: id => id === 'better_manufacturing'}
global.JsonIO = {readString: () => JSON.stringify({
    schema: 'world_axioms_runtime_v1',
    lineage: 'test',
    transaction: 'test',
    generation: 1,
    selected: ['iron_law'],
})}
global.ServerEvents = {
    recipes: fn => fn(event),
    tags(type, fn) {
        if (type === 'item') fn({remove: (tag, selector) => oreTagRemovals.set(tag, selector)})
    },
}
require('../kubejs/server_scripts/utility/10_recipe_surface_helpers.js')
require('../kubejs/server_scripts/99_world_axioms.js')
require('../kubejs/server_scripts/progression/40_thermal_pressure.js')
require('../kubejs/server_scripts/policy/better_ore_geology_tag_policy.js')
const retained = '../kubejs/server_scripts/compat/retained/'
require(retained + 'check__75_stone_cobble_tag_compat.js')
require(retained + 'refactor__balance__110_extreme_y_band_reward_gates.js')
require(retained + 'refactor__balance__165_protection_pixel_post_ae2_gates.js')

const ironLaw = 'kubejs:world_axioms/iron_law/'
const mix = 'kubejs:lineage_refractory_mix'
assert.deepEqual(recipes.get(ironLaw + 'refractory_mix'), {
    result: '4x ' + mix,
    ingredients: ['#kubejs:geology_payment/embercrown', geo + 'black_shale',
        '#kubejs:ordinary_sand', '#kubejs:ordinary_sand', 'minecraft:gravel', 'minecraft:gravel'],
})
for (const method of ['smelting', 'blasting']) {
    assert.deepEqual(recipes.get(ironLaw + method), {result: 'tconstruct:seared_brick', input: mix})
}
assert.deepEqual(recipes.get('kubejs:thermal_pressure/foundry/scorched_brick'), {
    type: 'create:mixing',
    heatRequirement: 'heated',
    ingredients: [item(geo+'crushed_embercrown'), item(geo+'crushed_black_shale'), item('minecraft:basalt'), {fluid:'minecraft:water', amount:500}],
    results: [{item: 'tconstruct:scorched_brick', count: 2}],
})
for (const filter of [{input:'tconstruct:nether_grout'}, {output:'tconstruct:nether_grout'},
    {id:'tconstruct:smeltery/casting/scorched/brick_composite'}]) {
    assert(removals.some(removed => Object.keys(filter).every(key => removed[key] === filter[key])))
}

const sheet = recipes.get('kubejs:protection_pixel/heat_resistant_ceramic_sheet')
assert.equal(sheet.heatRequirement, 'superheated')
for (const payment of ['kubejs:thorium_nugget','fallout_wastelands_:uranium_nugget']) {
    assert.equal(sheet.ingredients.filter(i => i.item === payment).length, 4)
}
const helmet = recipes.get('kubejs:create/mechanical_crafting/protection_pixel/tosaki_helmet_lava_diving')
assert.deepEqual(helmet.key.T, item('kubejs:thorium_nugget'))
assert.equal([...helmet.pattern.join('')].filter(c => c === 'T').length, 4)
const attractor = recipes.get('kubejs:extreme_y_rewards/lava_depths/universal_attractor')
assert.deepEqual(attractor, {
    result: 'artifacts:universal_attractor',
    pattern: ['OIO', 'PBP', 'OIO'],
    key: {O: geo+'crushed_embercrown', I:'kubejs:titanium_thermal_plate',
        P:'kubejs:tungsten_carbide_insert', B:'ae2:engineering_processor'},
})
for (const [piece, count] of [['helmet', 1], ['chestplate', 2], ['leggings', 2]]) {
    const route = recipes.get('kubejs:create/mechanical_crafting/protection_pixel/tosaki_' + piece + '_lava_diving')
    assert.equal(route.result.item, 'protection_pixel:tosaki_' + piece)
    assert.deepEqual(route.key.O, item(geo+'crushed_embercrown'))
    assert.equal([...route.pattern.join('')].filter(slot => slot === 'O').length, count)
    assert.deepEqual(route.key.L, item('protection_pixel:linkplate_' + piece))
    assert.deepEqual(route.key.Q, item('kubejs:ae_logic_package'))
}

const [{not: identityRecipes}] = substitutions.find(([, from, to]) => from === 'minecraft:stone' && to === '#forge:stone')
for (const family of ['ghostpitch', 'embercrown', 'highland_skarn']) {
    assert(identityRecipes.includes(geo+'crafting/ore_reassembly/'+family))
    for (const tag of ['forge:ores', 'c:ores']) {
        const selector = oreTagRemovals.get(tag)
        assert(selector.test('excavated_variants:sandstone_'+family))
        assert(!selector.test('excavated_variants:sandstone_uranium_ore'))
    }
}
assert(![...recipes.values()].some(recipe => JSON.stringify(recipe).includes('ghostpitch')))
console.log('PASS Embercrown payments, preserved progression costs and ore-tag exclusions')
