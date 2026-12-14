// Loader-free registration contract for the industrial consumers of Skarn.
const assert = require('node:assert/strict')
const {recipes: drillBranches} = require('../kubejs/data/kubejs/recipes/tech/pneumatic/assembly_drill_instrumented.json')
const stockPolicy = require('../kubejs/config/metal_stock.json')

const recipes = new Map(), removals = []
function register(recipe) {
    return {
        xp() { return this },
        cookingTime() { return this },
        id(id) {
            assert(!recipes.has(id), 'duplicate pack recipe ' + id)
            recipes.set(id, recipe)
        }
    }
}
const event = {
    custom: register,
    shaped: (result, pattern, key) => register({result, pattern, key}),
    smelting: (result, ingredient) => register({result, ingredient}),
    remove: filter => removals.push(filter),
    replaceInput() {},
    replaceOutput() {}
}
global.Platform = {isLoaded: id => ['creatingspace', 'better_manufacturing'].includes(id)}
global.ServerEvents = {recipes: registerRecipes => registerRecipes(event), tags() {}}
require('../kubejs/server_scripts/utility/10_recipe_surface_helpers.js')
require('../kubejs/server_scripts/progression/60_aerospace.js')
require('../kubejs/server_scripts/progression/70_transition_components.js')
require('../kubejs/server_scripts/progression/81_pneumaticcraft_progression.js')

const item = item => ({item})
const carbide = 'kubejs:tungsten_carbide_insert'
const carbideRecipe = recipes.get('kubejs:transition/geology/tungsten_carbide_insert')
assert.equal(carbideRecipe.type, 'create:compacting')
assert.equal(carbideRecipe.heatRequirement, 'heated')
assert.deepEqual(carbideRecipe.ingredients, [
    {tag:'forge:ingots/steel'}, item('kubejs:tungsten_nugget'),
    item('minecraft:coal'), item('minecraft:coal')
])
assert.deepEqual(carbideRecipe.results, [item(carbide)])

const drill = 'pneumaticcraft:assembly_drill'
assert.deepEqual(removals.filter(filter => filter.id === drill || filter.output === drill), [{id:drill}])
assert.equal(drillBranches.length, 2)
const [configured, fallback] = drillBranches
const manufacturing = {type:'forge:mod_loaded', modid:'better_manufacturing'}
assert.deepEqual(configured.conditions, [manufacturing])
assert.equal(configured.recipe.type, 'better_manufacturing:part_variant')
assert.equal(configured.recipe.function, 'better_manufacturing:pneumaticcraft/drilling')
assert.deepEqual(configured.recipe.parts, [
    {role:'head', slot:0}, {role:'cylinder_a', slot:1}, {role:'cylinder_b', slot:2}, {role:'cylinder_c', slot:5}
])
assert.deepEqual(fallback.conditions, [{type:'forge:not', value:manufacturing}])
assert.equal(fallback.recipe.type, 'minecraft:crafting_shaped')
for (const [branch, head] of [[configured, item('tconstruct:pick_head')], [fallback, {tag:'forge:gems/diamond'}]]) {
    const {pattern, key, result} = branch.recipe
    const ingredients = [...pattern.join('')].map(symbol => key[symbol] ?? null)
    const cylinder = item('pneumaticcraft:pneumatic_cylinder')
    const iron = {tag:'forge:ingots/compressed_iron'}
    assert.deepEqual(ingredients, [
        head, cylinder, cylinder,
        null, item(carbide), cylinder,
        iron, item('kubejs:electrical_instrumentation_module'), iron
    ])
    assert.deepEqual(result, item(drill))
}

const hastelloy = 'kubejs:molten_hastelloy'
const alloyId = 'kubejs:aerospace/alloy/hastelloy'
const alloy = recipes.get(alloyId)
assert.equal(alloy.type, 'tconstruct:alloy')
assert.equal(alloy.temperature, 1000)
assert.deepEqual(alloy.inputs, [
    {fluid:'kubejs:molten_inconel', amount:180},
    {fluid:'tconstruct:molten_cobalt', amount:90},
    {fluid:'better_ore_geology:molten_molybdenum', amount:40}
])
assert.deepEqual(alloy.result, {fluid:hastelloy, amount:310})
assert.equal(alloy.result.amount, alloy.inputs.reduce((sum, input) => sum + input.amount, 0))
assert(!stockPolicy.removed_ids.includes(alloyId))
assert(!stockPolicy.heat.some(([id]) => id === alloyId))
assert(!removals.some(filter => filter.id === 'creatingspace:crafting/rocket_controls_reset'))
for (const id of ['alloy_recipe/hastelloy_ingot_mixing', 'crafting/hastelloy_ingot_from_nuggets', 'crafting/hastelloy_nuggets_from_ingot',
    'crafting/hastelloy_block', 'crafting/hastelloy_ingot_from_block', 'crafting/machines/rocket_casing',
    'crafting/machines/rocket_controls', 'crafting/machines/cryogenic_tank', 'cobalt_ore', 'crushed_raw_cobalt']) {
    assert(removals.some(filter => filter.id === 'creatingspace:' + id), 'remove native recipe ' + id)
}
assert.deepEqual([...recipes].filter(([, recipe]) => recipe.result?.fluid === hastelloy).map(([id]) => id), [
    alloyId, ...['ingot', 'nugget', 'sheet'].map(form => 'kubejs:aerospace/remelt/hastelloy_' + form)
])
for (const [form, amount] of [['ingot', 90], ['nugget', 10], ['sheet', 90]]) {
    const remelt = recipes.get('kubejs:aerospace/remelt/hastelloy_' + form)
    assert.deepEqual(remelt.ingredient, item('creatingspace:hastelloy_' + form))
    assert.equal(remelt.result.amount, amount)
}
const casing = recipes.get('kubejs:aerospace/rocket_casing')
assert.deepEqual(casing.pattern, ['ACA', 'CIC', 'ACA'])
assert.deepEqual(casing.key, {
    A:item('creatingspace:aluminum_sheet'), C:item('tconstruct:cobalt_ingot'), I:item('creatingspace:inconel_sheet')
})
console.log('PASS paid carbide and both drill branches, conserved Hastelloy with native bypasses removed, first-flight casing')
