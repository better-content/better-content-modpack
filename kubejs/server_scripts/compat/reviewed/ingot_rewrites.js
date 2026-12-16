// priority: -100006
// After assembly_lines and metal_stock: the live blanks, deployments and melts
// are separate recipes. Only the listed IDs and loose input metals are in scope.
ServerEvents.recipes(event => {
    const policy = JsonIO.read('kubejs/config/brass_inputs.json')
    const queued = new Map()
    // The pinned KubeJS exact-ID filter sees original recipes only. Prefer the
    // last live replacement, including those produced by earlier scripts.
    if (event.addedRecipes) event.addedRecipes.forEach(r => {
        if (!r.removed) queued.set(String(r.getId()), r)
    })

    function edit(id, change) {
        let recipe = queued.get(id)
        if (!recipe) event.forEachRecipe({id: id}, r => { if (!r.removed) recipe = r })
        if (!recipe) {
            console.warn('[brass] No live recipe: ' + id)
            return
        }
        recipe.serialize()
        const data = JSON.parse(String(recipe.json))
        // Queued shaped/shapeless builders keep a placeholder until KubeJS creates the recipe.
        if (data.type === 'unknown') data.type = String(recipe.getType())
        if (!change(data)) {
            console.warn('[brass] Input no longer matches: ' + id)
            return
        }
        recipe.removed = true
        event.custom(data).id(id)
    }

    // Keep output stacks, NBT, predicates, tool parts, settings and counts intact.
    // An ingredient may be nested in a counted stack, a ritual or a deployment.
    function replaceInputs(data, replacements) {
        let changed = false
        function visit(value) {
            if (Array.isArray(value)) {
                value.forEach(visit)
            } else if (value && typeof value === 'object') {
                if (typeof value.tag === 'string' && replacements.has('#' + value.tag)) {
                    value.tag = 'forge:ingots/brass'
                    changed = true
                } else if (typeof value.item === 'string' && replacements.has(value.item)) {
                    value.item = 'create:brass_ingot'
                    changed = true
                }
                Object.keys(value).forEach(k => {
                    if (k !== 'nbt' && k !== 'conditions') visit(value[k])
                })
            }
        }
        Object.keys(data).forEach(k => {
            if (/^(key|ingredients?|inputs?\d*|pedestalItems|extra_items|activation_item|repairMaterial|additives)$/.test(k)) visit(data[k])
        })
        if (data.sequence) data.sequence.forEach(step => {
            if (step.type === 'create:deploying') visit(step.ingredients[1])
        })
        return changed
    }

    // Once the metal no longer selects the product, use orientation instead.
    // Preserve the vanilla clock and piston layouts, including Skyroot pistons.
    function distinguish(id, data) {
        if (id.startsWith('ae2:network/cells/fluid_') || id === 'supplementaries:turn_table' ||
                id === 'oc2r:network_tunnel_module') {
            data.pattern.reverse()
        } else if (id === 'supplementaries:altimeter') {
            const rim = data.pattern[0].charAt(1)
            data.pattern = [rim + ' ' + rim, ' ' + data.pattern[1].charAt(1) + ' ', rim + ' ' + rim]
        } else if (id === 'malum:cornered_weave' || id === 'malum:dreaded_weave') {
            data.type = 'minecraft:crafting_shaped'
            data.pattern = id === 'malum:cornered_weave' ? ['SB'] : ['S', 'B']
            data.key = {S: {item: 'malum:esoteric_spool'}, B: {item: 'create:brass_ingot'}}
            delete data.ingredients
        } else if (id === 'bloodmagic:soulforge/input_routing_node') {
            // Soul Forge order is not a selector. The output node still pays dust.
            data.input2 = {item: 'minecraft:redstone_torch'}
        }
    }

    policy.groups.forEach(group => {
        const replacements = new Set()
        group.inputs.forEach(input => {
            const metal = String(input)
            if (metal === 'ae2:metal_ingots') {
                replacements.add('#ae2:metal_ingots')
            } else {
                replacements.add('#forge:ingots/' + metal)
                replacements.add('minecraft:' + metal + '_ingot')
                replacements.add(metal + '_ingot')
            }
        })
        group.recipes.forEach(name => {
            const id = String(name)
            function convert(data) {
                if (data.type === 'forge:conditional') {
                    let any = false
                    data.recipes.forEach(branch => { if (convert(branch.recipe)) any = true })
                    return any
                }
                if (!replaceInputs(data, replacements)) return false
                distinguish(id, data)
                return true
            }
            edit(id, convert)
        })
    })

    // Both alternate shield layouts must pay for the recoverable brass, too.
    ;['skyroot', 'wood'].forEach(wood => edit('aether:' + wood + '_zanite_vanilla_shield', data => {
        data.key.B = {item: 'create:brass_ingot'}
        data.pattern[2] = 'B' + data.pattern[2].slice(1)
        return true
    }))

    // Follow the pack's brass stock heat. Retain native damage scaling, melt
    // times and all unrelated fluid returns (including glass and amethyst).
    const melting = 'tconstruct:smeltery/melting/'
    function brassMelt(data) {
        let changed = false
        ;[data.result].concat(data.byproducts || []).forEach(fluid => {
            if (/^forge:molten_(iron|gold|copper)$/.test(fluid.tag)) {
                fluid.tag = 'forge:molten_brass'
                changed = true
            }
        })
        if (changed) data.temperature = Math.max(950, data.temperature)
        return changed
    }
    ;['metal/iron/cauldron', 'metal/iron/crossbow', 'metal/iron/tripwire',
        'metal/gold/clock', 'metal/gold/powered_rail', 'amethyst/spyglass',
        'metal/cobalt/scorched_duct', 'metal/cobalt/seared_duct', 'scorched/lantern',
        'seared/fluid_cannon', 'seared/lantern', 'seared/seared_casting_tank'
    ].forEach(path => edit(melting + path, brassMelt))

    // Shared melts also accept untouched items such as furnaces, bars and
    // stonecutters. Split those entries rather than changing an entire tag.
    function split(path, items) {
        edit(melting + 'metal/' + path, data => {
            const part = JSON.parse(JSON.stringify(data))
            if (!brassMelt(part)) return false
            const selected = items.map(item => ({item: item}))
            part.ingredient = selected.length === 1 ? selected[0] : selected
            if (path === 'iron/nugget_3') {
                // Nether batch: 6 ingots (540 mB) for 32 rails. 32 * 16 = 512 mB.
                part.result.amount = 16
            }
            if (Array.isArray(data.ingredient)) {
                var rest = data.ingredient.filter(entry => items.indexOf(entry.item) === -1)
                if (!rest.length || data.ingredient.length - rest.length !== items.length) return false
                data.ingredient = rest.length === 1 ? rest[0] : rest
            } else {
                // The shield shares a tag with iron tools, not a literal item array.
                data.ingredient = {type: 'forge:difference', base: data.ingredient, subtracted: part.ingredient}
            }
            event.custom(part).id('kubejs:brass/recovery/' + path)
            return true
        })
    }
    split('iron/ingot_1', ['minecraft:activator_rail', 'minecraft:detector_rail', 'minecraft:piston', 'minecraft:sticky_piston'])
    split('iron/ingot_2', ['minecraft:smithing_table'])
    split('iron/ingot_5', ['minecraft:hopper', 'minecraft:minecart'])
    split('iron/nugget_3', ['minecraft:rail'])
    split('iron/shovel', ['minecraft:shield'])
    split('copper/smeltery_io', ['tconstruct:seared_chute'])
    // Brush is the sole member in the pinned pack. Do not redirect future tools.
    edit(melting + 'metal/copper/shovel', data => {
        data.ingredient = {item: 'minecraft:brush'}
        return brassMelt(data)
    })
    edit('tconstruct:smeltery/casting/metal/gold/clock', data => {
        data.fluid.tag = 'forge:molten_brass'
        return true
    })
    edit('tconstruct:tables/recycling/crossbow', data => {
        data.results['tconstruct:ingot'].tag = 'forge:ingots/brass'
        return true
    })
})
