// TaCZ's unpowered table issues a paper work order only. PneumaticCraft's
// Pressure Chamber consumes that order and the bill to produce the equipment.
// Native result item IDs and variant NBT stay intact, including on old saves.

// Raw iron would get compressed and gold + redstone would make turbine blades
// in the same chamber. Use the 1:1 pressed forms of those metals instead.
var BC_TACZ_SHEETS = {
    'forge:ingots/iron': 'create:iron_sheet', 'minecraft:iron_ingot': 'create:iron_sheet',
    'forge:ingots/gold': 'create:golden_sheet', 'minecraft:gold_ingot': 'create:golden_sheet'
}

// KubeJS's recipe event runs before TaCZ initializes its gun index/results.
// These are the non-SEMI defaults in the pinned TaCZ and Armorer gun data.
var BC_TACZ_AUTO = ('tacz:ak47 tacz:aug tacz:cz75 tacz:fn_evolys tacz:g36k tacz:hk416d tacz:hk_mp5a5 ' +
    'tacz:m16a1 tacz:m249 tacz:m4a1 tacz:minigun tacz:p90 tacz:qbz_191 tacz:qbz_95 tacz:rpk tacz:scar_l tacz:type_81 ' +
    'tacz:ump45 tacz:uzi tacz:vector45 immersive_armorer:assult_rifle immersive_armorer:chemical_thrower ' +
    'immersive_armorer:dual_barrel_cannon immersive_armorer:short_smg immersive_armorer:standard_rail_pistol_mk3 ' +
    'immersive_armorer:standard_rail_smg_mk1 applied_armorer:moritz_mg_emg_prototype applied_armorer:moritz_mg_hmg22 ' +
    'applied_armorer:moritz_rifle_ar77 applied_armorer:moritz_shotgun_sg914 applied_armorer:niklas_smg_freedom ' +
    'create_armorer:mg_platemag_flywheel create_armorer:rifle_assult_crane create_armorer:rifle_assult_roller ' +
    'create_armorer:smg_auto_crank').split(' ')
var BC_TACZ_BURST = ['tacz:b93r', 'tacz:db_short', 'tacz:m16a4']

function bcTaczOutput(spec) {
    if (spec.type === 'custom') return spec.item
    var count = spec.count || 1
    if (spec.type === 'ammo') return { item: 'tacz:ammo', count: count, nbt: { AmmoId: spec.id } }
    if (spec.type === 'attachment') return { item: 'tacz:attachment', count: count, nbt: { AttachmentId: spec.id } }
    if (spec.type !== 'gun') throw new Error('Unknown TaCZ result type ' + spec.type)

    var mode = BC_TACZ_AUTO.indexOf(spec.id) >= 0 ? 'AUTO' : (BC_TACZ_BURST.indexOf(spec.id) >= 0 ? 'BURST' : 'SEMI')
    var nbt = {
        GunId: spec.id, GunFireMode: mode,
        GunCurrentAmmoCount: Math.max(0, spec.ammo_count || 0), HasBulletInBarrel: false
    }
    Object.keys(spec.attachments || {}).forEach(function (slot) {
        nbt['Attachment' + slot.toUpperCase()] = {
            id: 'tacz:attachment', Count: 1, tag: { AttachmentId: spec.attachments[slot] }
        }
    })
    Object.keys(spec.nbt || {}).forEach(function (key) { nbt[key] = spec.nbt[key] })
    return { item: 'tacz:modern_kinetic_gun', count: count, nbt: nbt }
}

function bcTaczStage(source, result) {
    if (source.indexOf('tacz_turrets:') === 0) return 'kubejs:ae_logic_package'
    if (result.id.indexOf('applied_armorer:') === 0) return 'kubejs:ae_logic_package'
    if (result.id.indexOf('immersive_armorer:') === 0) return 'kubejs:electrical_instrumentation_module'
    if (result.id.indexOf('create_armorer:') === 0) return 'kubejs:brass_utility_assembly'
    return 'create:brass_casing'
}

function bcTaczOrder(source, phase) {
    var name = source.split('/').pop().split(':').pop().replace(/_/g, ' ')
    return { item: 'minecraft:paper', nbt: {
        TaCZWorkOrder: source, TaCZWorkPhase: phase,
        display: { Name: JSON.stringify({ text: 'TaCZ work order: ' + name + (phase ? ' (stage ' + (phase + 1) + ')' : ''), italic: false }) }
    } }
}

function bcTaczPressureRecipes(source, spec, materials, gate, conditions) {
    var pressure = gate === 'kubejs:ae_logic_package' ? 4 : (gate === 'kubejs:electrical_instrumentation_module' ? 3.5 : 1.5)
    var totals = {}, phases = [[]]
    if (!materials.some(function (entry) { return entry.item.item === gate })) {
        materials = [{ item: { item: gate }, count: 1 }].concat(materials)
    }
    materials.forEach(function (entry) {
        var count = entry.count === undefined ? 1 : entry.count
        if (!(count > 0 && count % 1 === 0 && count <= 576)) throw new Error('Invalid TaCZ count in ' + source)
        var material = entry.item.tag || entry.item.item
        var replacement = BC_TACZ_SHEETS[material]
        // Avoid the native compressed-stone recipe and keep raw stencil stock
        // distinct from the tagged paper the chamber uses to select a variant.
        if (material === 'minecraft:andesite') {
            replacement = 'minecraft:andesite_slab'
            count *= 2 // One andesite block cuts into two slabs.
        }
        if (material === 'minecraft:paper') replacement = 'minecraft:string'
        var input = replacement ? { item: replacement } : entry.item
        var key = JSON.stringify(input)
        if (!totals[key]) totals[key] = { item: input, count: 0 }
        totals[key].count += count
    })
    Object.keys(totals).forEach(function (key) {
        var remaining = totals[key].count, input = totals[key].item
        if (input.type || input.item === 'minecraft:lava_bucket') {
            // Partial-NBT ingredients and filled buckets must be paid one per
            // slot. A loaded bucket cannot satisfy a two-item stacked input.
            while (remaining--) phases[0].push(input)
            return
        }
        // The chamber needs the whole requested quantity in one slot. For
        // oversize bills, each paid stack leaves the next stage's work order.
        for (var part = 0; remaining > 0; part++) {
            if (!phases[part]) phases[part] = []
            var qty = Math.min(remaining, 64)
            var stacked = { type: 'pneumaticcraft:stacked_item', count: qty }
            if (input.tag) stacked.tag = input.tag
            else stacked.item = input.item
            phases[part].push(stacked)
            remaining -= qty
        }
    })
    return phases.map(function (inputs, phase) {
        var order = bcTaczOrder(source, phase)
        inputs.unshift({ type: 'forge:partial_nbt', item: order.item,
            nbt: { TaCZWorkOrder: order.nbt.TaCZWorkOrder, TaCZWorkPhase: phase } })
        var next = phase + 1 < phases.length ? bcTaczOrder(source, phase + 1) : spec
        var recipe = { type: 'pneumaticcraft:pressure_chamber', pressure: pressure, inputs: inputs, results: [next] }
        if (conditions) recipe.conditions = conditions
        return recipe
    })
}

function bcTaczSimplePressure(event, id, pressure, materials, result) {
    event.custom({ type: 'pneumaticcraft:pressure_chamber', pressure: pressure, inputs: materials.map(function (entry) {
        var pair = typeof entry === 'string' ? [entry, 1] : entry
        var key = BC_TACZ_SHEETS[pair[0].replace(/^#/, '')] || pair[0]
        return global.bcPncrStack(key, pair[1])
    }), results: [result] }).id(id)
}

// Pack-authored costs override the native material bill, not the result tag
// or stack size. Entries without an upstream recipe are intentional additions
// from the previous integration (both muzzles and special melee ammunition).
function bcTaczCostOverrides() {
    return {
        'tacz:gun/deagle': ['kubejs:electrical_instrumentation_module', ['kubejs:brass_utility_assembly', 2], ['#forge:ingots/steel', 6], 'ae2:engineering_processor'],
        'tacz:ammo/338': ['kubejs:brass_utility_assembly', ['#forge:plates/copper', 8], ['#forge:gunpowder', 8], 'powergrid:integrated_circuit'],
        'tacz:attachments/scope_vudu': ['kubejs:ae_logic_package', 'kubejs:mountain_beryl_lens', 'powergrid:integrated_circuit', ['#forge:dusts/glowstone', 4]],
        'create_armorer:ammo/40mmhe': ['kubejs:electrical_instrumentation_module', ['#forge:ingots/copper', 8], ['#forge:gunpowder', 12], 'powergrid:integrated_circuit'],
        'applied_armorer:ammo/fluix_battery': ['kubejs:ae_logic_package', ['#forge:dusts/redstone', 16]],
        'immersive_armorer:ammo/burst_capacitor': [['#forge:glass', 4], 'powergrid:integrated_circuit', ['#forge:ingots/copper', 3]],
        'create_armorer:gun/pistol_auto_stress': [['kubejs:brass_utility_assembly', 2], 'create:precision_mechanism', ['#forge:ingots/copper', 12], ['#minecraft:logs', 5]],
        'applied_armorer:ammo/cluster_quartz_bullet': ['kubejs:ae_logic_package', ['#forge:ingots/copper', 12], ['#forge:gems/lapis', 2], ['#forge:gunpowder', 4]],
        'immersive_armorer:attachments/muzzle_refit_electromagnetic_accelerator': ['kubejs:electrical_instrumentation_module', 'powergrid:electric_motor', ['#forge:ingots/iron', 4], ['#forge:ingots/gold', 8]],
        'applied_armorer:attachments/muzzle_commander': ['kubejs:ae_logic_package', 'ae2:engineering_processor', ['#forge:ingots/gold', 8], ['#forge:gems/amethyst', 4]],
        'applied_armorer:ammo/melee': ['kubejs:ae_logic_package', ['#forge:ingots/iron', 2], '#forge:gems/amethyst'],
        'create_armorer:attachments/muzzle_refit_ap_grenade': ['kubejs:electrical_instrumentation_module', 'kubejs:brass_utility_assembly', ['create:precision_mechanism', 2], ['#forge:ingots/iron', 8], ['#forge:gunpowder', 8], 'minecraft:netherite_scrap'],
        'create_armorer:ammo/melee_weapon': ['kubejs:brass_utility_assembly', ['#forge:ingots/iron', 2], 'create:andesite_alloy'],
        'create_armorer:ammo/gas_pistol_ammo': ['kubejs:brass_utility_assembly', ['#forge:ingots/copper', 8], ['#forge:gunpowder', 2]],
        'applied_armorer:ammo/etched_quartz_bullet': ['kubejs:ae_logic_package', ['#forge:ingots/copper', 8], ['#forge:gems/lapis', 2], ['#forge:gunpowder', 2]],
        'immersive_armorer:ammo/20mm': ['kubejs:electrical_instrumentation_module', 'powergrid:integrated_circuit', ['#forge:ingots/copper', 24], ['#forge:ingots/gold', 8], ['#forge:gunpowder', 12], 'minecraft:netherite_scrap'],
        'applied_armorer:gun/moritz_gernade_gl3': ['kubejs:ae_logic_package', ['#forge:ingots/iron', 48], ['#forge:gems/quartz', 16], ['#forge:gems/diamond', 2]],
        'create_armorer:gun/gl_revolver_devastator': [['kubejs:brass_utility_assembly', 2], 'create:precision_mechanism', ['#forge:ingots/iron', 36], ['#forge:ingots/copper', 12], ['#minecraft:logs', 8]],
        'immersive_armorer:gun/assult_rifle': ['kubejs:electrical_instrumentation_module', 'powergrid:integrated_circuit', ['#forge:ingots/iron', 48], ['#forge:ingots/copper', 16], ['#minecraft:planks', 16]]
    }
}

ServerEvents.recipes(function (event) {
    if (!Platform.isLoaded('tacz')) return
    var original = {}, overrides = bcTaczCostOverrides(), orderCount = 0, pressureCount = 0
    var manual = { type: 'tacz:gun_smith_table_crafting', not: { id: 'tacz:misc/blood_strike_1' } }
    event.forEachRecipe(manual, function (recipe) {
        original[recipe.getId()] = JSON.parse('' + recipe.json)
    })
    // Retire the unpowered production route even if a future recipe cannot be
    // translated. The sole exception is a cosmetic painting, not equipment.
    event.remove(manual)
    if (!Platform.isLoaded('pneumaticcraft')) throw new Error('[tacz-pressure] missing PneumaticCraft')

    var additions = {
        'applied_armorer:attachments/muzzle_commander': 'attachment',
        'create_armorer:attachments/muzzle_refit_ap_grenade': 'attachment',
        'applied_armorer:ammo/melee': 'ammo',
        'create_armorer:ammo/melee_weapon': 'ammo'
    }
    Object.keys(additions).forEach(function (id) {
        if (original[id]) return
        // These namespaces are external gun packs, not Forge mod IDs.
        var namespace = id.split(':')[0]
        if (!Object.keys(original).some(function (existing) { return existing.indexOf(namespace + ':') === 0 })) return
        original[id] = { result: { type: additions[id], id: namespace + ':' + id.split('/')[1] } }
    })
    Object.keys(original).sort().forEach(function (id) {
        var data = original[id]
        if (overrides[id]) {
            data.materials = overrides[id].map(function (entry) {
                var input = typeof entry === 'string' ? [entry, 1] : entry
                return { item: global.bcRecipeIngredient(input[0]), count: input[1] }
            })
        }
        try {
            var path = id.replace(':', '/')
            var gate = bcTaczStage(id, data.result)
            var recipes = bcTaczPressureRecipes(id, bcTaczOutput(data.result), data.materials, gate, data.conditions)
            recipes.forEach(function (recipe, i) {
                event.custom(recipe).id('kubejs:tacz/pressure/' + path + (i ? '/stage_' + (i + 1) : ''))
                pressureCount++
            })
            // All orders are selectable in the base table's Misc tab; the
            // original Armorer filters exclude their own namespace elsewhere.
            var orderRecipe = { type: 'tacz:gun_smith_table_crafting',
                materials: [{ item: { item: 'minecraft:paper' }, count: 1 }],
                result: { type: 'custom', group: 'tacz:misc', item: bcTaczOrder(id, 0) } }
            if (data.conditions) orderRecipe.conditions = data.conditions
            event.custom(orderRecipe).id('kubejs:tacz/orders/' + path)
            orderCount++
        } catch (err) {
            console.error('[tacz-pressure] ' + id + ': ' + err)
        }
    })
    console.info('[tacz-pressure] installed ' + orderCount + ' paper orders and ' + pressureCount + ' chamber steps')

    // Build these directly in the chamber so a work order cannot be required
    // to bootstrap the gunsmith table. Preserve the exact BlockId variants.
    function station(id, pressure, materials, item) {
        event.remove({ id: id })
        bcTaczSimplePressure(event, 'kubejs:tacz/pressure/' + id.replace(':', '/'), pressure, materials,
            item ? { item: item, nbt: { BlockId: id } } : { item: id })
    }
    station('tacz:gun_smith_table', 1.5, [ ['#minecraft:planks', 3], ['create:iron_sheet', 4], 'create:brass_casing' ])
    station('tacz:ammo_workbench', 1.5, [ ['#forge:plates/copper', 2], 'tacz:ammo_box', ['#forge:plates/iron', 2],
        'kubejs:brass_utility_assembly', 'tacz:gun_smith_table' ], 'tacz:workbench_a')
    station('tacz:attachment_workbench', 1.5, [ ['#forge:glass_panes', 2], 'create:precision_mechanism',
        ['kubejs:brass_utility_assembly', 2], 'create:brass_casing', 'tacz:gun_smith_table' ], 'tacz:workbench_c')
    if (original['create_armorer:gun/pistol_auto_stress']) station('create_armorer:create_workbench', 1.5, [
        ['#forge:plates/brass', 2], 'create:precision_mechanism', ['create:brass_casing', 3], 'tacz:gun_smith_table' ], 'tacz:workbench_b')
    if (original['applied_armorer:gun/moritz_gernade_gl3']) station('applied_armorer:worckbench_applied_armorer', 4, [
        ['kubejs:sky_steel_sheet', 2], 'kubejs:ae_logic_package', ['ae2:engineering_processor', 3], 'ae2:controller' ], 'tacz:workbench_c')
    if (original['immersive_armorer:gun/assult_rifle']) station('immersive_armorer:workbench', 3.5, [
        ['#forge:plates/iron', 2], 'powergrid:electric_motor', ['kubejs:electrical_instrumentation_module', 2],
        'powergrid:conductive_casing', 'tacz:gun_smith_table' ], 'tacz:workbench_b')
    ;['create:iron_sheet', 'create:golden_sheet', '#forge:gems/diamond'].forEach(function (metal, level) {
        var id = ['iron', 'gold', 'diamond'][level] + '_ammo_box'
        event.remove({ id: 'tacz:' + id })
        bcTaczSimplePressure(event, 'kubejs:tacz/pressure/tacz/' + id, 1.5,
            [metal, ['#minecraft:planks', 7]], { item: 'tacz:ammo_box', nbt: { Level: level } })
    })
})
