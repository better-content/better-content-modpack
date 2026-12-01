// node scripts/test_tacz_machine_recipes.js
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const root = path.resolve(__dirname, '../kubejs/server_scripts')
const table = 'tacz:gun_smith_table_crafting'
const machine = 'pneumaticcraft:pressure_chamber'
const native = new Map()
const installed = new Map()
const handlers = []
const ctx = { console, Platform: { isLoaded: () => true }, ServerEvents: { recipes: fn => handlers.push(fn) } }
ctx.global = ctx
vm.createContext(ctx)
for (const name of ['utility/10_recipe_surface_helpers.js', 'compat/retained/refactor__balance__171_tacz_manufacturing_gates.js',
    'compat/retained/refactor__balance__174_tacz_turrets_electrical_gate.js']) {
    vm.runInContext(fs.readFileSync(path.join(root, name), 'utf8'), ctx, { filename: name })
}
function sample(id, materials, result, conditions) {
    native.set(id, { type: table, materials, result, conditions })
}
function bill(kind, id, count) { return { item: { [kind]: id }, count } }
sample('tacz:gun/ak47', [bill('tag', 'forge:ingots/iron', 70)], { type: 'gun', id: 'tacz:ak47', attachments: { stock: 'tacz:stock' } })
for (const variant of ['first', 'second']) {
    sample(`tacz:ammo/${variant}`, [bill('tag', 'forge:ingots/copper', 10)], { type: 'ammo', id: `tacz:${variant}`, count: 50 })
}
sample('immersive_armorer:gun/upgrade', [{ count: 2, item: { type: 'forge:partial_nbt', item: 'tacz:modern_kinetic_gun', nbt: { GunId: 'immersive_armorer:base' } } }],
    { type: 'gun', id: 'immersive_armorer:upgrade' })
sample('applied_armorer:gun/test', [bill('item', 'minecraft:diamond', 1)], { type: 'gun', id: 'applied_armorer:test' })
sample('create_armorer:attachments/muzzle_refit_lava_perfusion_bottle', [bill('item', 'minecraft:lava_bucket', 2), bill('item', 'minecraft:andesite', 4)],
    { type: 'attachment', id: 'create_armorer:muzzle_refit_lava_perfusion_bottle' })
sample('tacz:misc/blood_strike_1', [], { type: 'custom', item: { item: 'minecraft:painting' } })
for (const [kind, leaves] of [['forest', 'minecraft:leaves'], ['oak', 'minecraft:oak_leaves']]) {
    sample(`tacz_turrets:${kind}_camo`, [bill('item', 'minecraft:paper', 2), bill('tag', leaves, 4), bill('item', 'minecraft:green_dye', 1)],
        { type: 'custom', item: { item: `tacz_turrets:${kind}_camo` } })
}
sample('tacz_turrets:modern_turret', [bill('tag', 'forge:ingots/iron', 32)], { type: 'custom', item: { item: 'tacz_turrets:modern_turret' } },
    [{ type: 'tacz_turrets:turret_enabled', turret: 'modern' }])
native.set('tacz:gold_ammo_box', { type: 'minecraft:crafting_shaped', pattern: ['A'], key: { A: { item: 'minecraft:gold_ingot' } },
    result: { item: 'tacz:ammo_box', nbt: { Level: 1 } } })
native.set('tacz_turrets:turret_workbench', { type: 'minecraft:crafting_shaped' })

function matches(filter, id, json) {
    return (!filter.id || filter.id === id) && (!filter.type || filter.type === json.type) && (!filter.not || !matches(filter.not, id, json))
}
const event = {
    forEachRecipe(filter, fn) { for (const [id, json] of native) if (matches(filter, id, json)) fn({ getId: () => id, json: JSON.stringify(json) }) },
    remove(filter) { for (const [id, json] of native) if (matches(filter, id, json)) native.delete(id) },
    custom(json) { return { id(id) { assert(!installed.has(id)); installed.set(id, JSON.parse(JSON.stringify(json))) } } }
}
handlers.forEach(fn => fn(event))
assert.deepEqual([...native.keys()], ['tacz:misc/blood_strike_1'])
for (const [id, data] of installed) {
    if (id.startsWith('kubejs:tacz/orders/')) {
        assert.equal(data.type, table)
        assert.equal(data.result.group, 'tacz:misc')
        assert.equal(data.result.item.item, 'minecraft:paper')
        assert.equal(data.result.item.nbt.TaCZWorkPhase, 0)
    } else {
        assert.equal(data.type, machine)
        assert(data.inputs.every(x => !x.count || x.count <= 64))
    }
}
const get = id => installed.get('kubejs:tacz/pressure/' + id)
const gunStage1 = get('tacz/gun/ak47')
const gunStage2 = get('tacz/gun/ak47/stage_2')
assert.deepEqual(gunStage2.results[0].nbt, { GunId: 'tacz:ak47', GunFireMode: 'AUTO', GunCurrentAmmoCount: 0, HasBulletInBarrel: false,
    AttachmentSTOCK: { id: 'tacz:attachment', Count: 1, tag: { AttachmentId: 'tacz:stock' } } })
assert.equal(gunStage1.inputs.find(x => x.item === 'create:iron_sheet').count, 64)
assert.equal(gunStage2.inputs.find(x => x.item === 'create:iron_sheet').count, 6)
assert(gunStage1.inputs.some(x => x.item === 'create:brass_casing'))
assert.equal(gunStage1.results[0].item, 'minecraft:paper')
assert.equal(gunStage1.results[0].nbt.TaCZWorkPhase, gunStage2.inputs[0].nbt.TaCZWorkPhase)
assert.notDeepEqual(get('tacz/ammo/first').inputs[0].nbt, get('tacz/ammo/second').inputs[0].nbt)
assert.equal(get('tacz/ammo/first').results[0].count, 50)
const upgrade = get('immersive_armorer/gun/upgrade')
assert.equal(upgrade.pressure, 3.5)
assert(upgrade.inputs.some(x => x.item === 'kubejs:electrical_instrumentation_module'))
assert.equal(upgrade.inputs.filter(x => x.type === 'forge:partial_nbt' && x.nbt.GunId === 'immersive_armorer:base').length, 2)
assert(get('applied_armorer/gun/test').inputs.some(x => x.item === 'kubejs:ae_logic_package'))
assert.equal(get('applied_armorer/ammo/melee').results[0].nbt.AmmoId, 'applied_armorer:melee')
assert.equal(get('tacz/gold_ammo_box').results[0].nbt.Level, 1)
assert.equal(get('tacz/ammo_workbench').results[0].nbt.BlockId, 'tacz:ammo_workbench')
assert.equal(installed.get('kubejs:tacz_turrets/electrical_turret').results[0].nbt.BlockId, 'tacz_turrets:turret_workbench')
assert.equal(get('tacz_turrets/modern_turret').conditions[0].turret, 'modern')
assert.notDeepEqual(get('tacz_turrets/forest_camo').inputs[0].nbt, get('tacz_turrets/oak_camo').inputs[0].nbt)
assert.equal(get('tacz_turrets/forest_camo').inputs.filter(x => x.item === 'minecraft:paper').length, 1)
const bottle = get('create_armorer/attachments/muzzle_refit_lava_perfusion_bottle')
assert.deepEqual(bottle.inputs.filter(x => x.item === 'minecraft:lava_bucket'), [{ item: 'minecraft:lava_bucket' }, { item: 'minecraft:lava_bucket' }])
assert.equal(bottle.inputs.find(x => x.item === 'minecraft:andesite_slab').count, 8)
const loot = JSON.parse(fs.readFileSync(path.join(root, '../data/forge/loot_modifiers/global_loot_modifiers.json'), 'utf8'))
assert(loot.replace && !loot.entries.includes('tacz:loot_table_injector'))
console.log('TaCZ machine recipe tests passed')
