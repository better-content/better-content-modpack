// priority: -100
// Override the standalone geology recipes only in the pack. Keep the item IDs
// for saved stacks, and never retag whole deposits as conventional metal ores.
ServerEvents.tags('item', event => {
    ;['ironstone','black_shale','embercrown'].forEach(family => {
        const tag = 'kubejs:geology_payment/' + family
        event.add(tag, ['better_ore_geology:' + family, 'better_ore_geology:deepslate_' + family])
        event.add(tag, new RegExp('^excavated_variants:.+_' + family + '$'))
    })
    event.add('better_ore_geology:radioactive_forms/uranium/final_forms', 'fallout_wastelands_:uranium_nugget')
    event.add('better_ore_geology:radioactive_forms/thorium/final_forms', 'kubejs:thorium_nugget')
    if (Platform.isLoaded('better_nuclear_engineering')) {
        const nuclear = JSON.parse(String(JsonIO.readString('kubejs/config/ore_products.json'))).nuclear_nuggets
        Object.keys(nuclear).forEach(m => event.add('better_ore_geology:radioactive_forms/' + m + '/final_forms', nuclear[m]))
    }
})
ServerEvents.recipes(event => {
    const geo = 'better_ore_geology:'
    const products = JSON.parse(String(JsonIO.readString('kubejs/config/ore_products.json')))
    const nugget = products.nuggets
    if (Platform.isLoaded('better_nuclear_engineering')) Object.keys(products.nuclear_nuggets).forEach(m => {
        nugget[m] = products.nuclear_nuggets[m]
    })
    function product(key) {
        const id = nugget[key] || products.minerals[key]
        if (!id || !Item.exists(id)) throw new Error('Missing ore product: ' + key + ' (' + id + ')')
        return id
    }
    // Only old saves supply these inputs. Preserve the previous 40 mB of
    // recoverable metal; tungsten was a single non-melting carbide payment.
    Object.keys(nugget).forEach(metal => {
        event.shapeless((metal === 'tungsten' ? '1x ' : '4x ') + product(metal), [geo + metal + '_concentrate'])
            .id('kubejs:geology/recover/' + metal)
    })
    Object.keys(products.families).forEach(family => {
        const split = products.families[family]
        const primary = product(split.primary)
        const feed = geo + 'crushed_' + family
        const secondaries = new Set()
        ;['string', 'andesite', 'zinc', 'brass'].forEach(mesh => {
            ;['dry', 'wet'].forEach(state => {
                const id = geo + 'compat/createsifter/sifting/' + family + '/' + mesh + '_' + state
                // Each row lists the guaranteed secondary and two independent bonuses.
                const row = split[mesh][state].map(product)
                if (row.length !== 3 || new Set([primary].concat(row)).size !== 4 || secondaries.has(row[0])) {
                    throw new Error('Invalid or duplicate sift output: ' + id)
                }
                secondaries.add(row[0])
                const recipe = {
                    type: 'createsifter:sifting', processingTime: 500,
                    ingredients: [{item: feed}, {item: 'createsifter:' + mesh + '_mesh'}],
                    results: [{item: primary}, {item: row[0]}, {item: row[1], chance: 0.10}, {item: row[2], chance: 0.05}]
                }
                if (state === 'wet') recipe.waterlogged = true
                event.remove({id: id})
                event.custom(recipe).id(id)
            })
        })
        ;['create/rinsing', 'pneumaticcraft/separation', 'bloodmagic/separation',
            family === 'tin_quartz' ? 'hexerei/diamond_assay' : 'hexerei/separation'].forEach(route => {
            event.remove({id: geo + 'compat/' + route + '/' + family})
        })
        event.shapeless(feed, [geo + 'rinsed_' + family]).id('kubejs:geology/recover/' + family)
    })

    // Adapt only the named slot. Clone the loaded recipe so pack-edited costs,
    // ritual fields, quantities and all pre-existing payment choices survive.
    function adapt(id, change) {
        event.forEachRecipe({id: id}, r => {
            r.serialize()
            const data = JSON.parse(String(r.json))
            change(data)
            event.remove({id: id})
            event.custom(data).id(id)
        })
    }
    function plus(original, items) {
        return [].concat(original).concat(items.map(item => item.charAt(0) === '#' ? {tag: item.slice(1)} : {item: item}))
    }
    const iron = geo + 'ore_chunk_ironstone'
    // Keep the old 160 mB raw-silver payment within the crafting grid: 90 +
    // 7 x 10. The raw melt returns at most 120 mB, not a stock multiplier.
    event.shapeless('occultism:raw_silver', ['#forge:ingots/silver'].concat(Array(7).fill(nugget.silver)))
        .id('kubejs:geology/raw_silver_assay')
    adapt('occultism:ritual/summon_foliot_crusher', d => {
        const payment = {iron: iron, copper: geo + 'ore_chunk_copper_bloom'}
        d.ingredients = d.ingredients.map(i => {
            const alt = payment[String(i.tag).replace('forge:raw_materials/', '')]
            return alt ? plus(i, [alt]) : i
        })
        // Occultism charges one item per bowl. Keep the original raw-gold
        // choice intact and use a separate 4-nugget (40 mB) variant.
        const alternate = JSON.parse(JSON.stringify(d))
        const index = alternate.ingredients.findIndex(i => i.tag === 'forge:raw_materials/gold')
        if (index < 0) throw new Error('Missing Foliot gold payment')
        alternate.ingredients.splice(index, 1, {item:nugget.gold}, {item:nugget.gold}, {item:nugget.gold}, {item:nugget.gold})
        event.custom(alternate).id('kubejs:geology/foliot_crusher_nuggets')
    })
    function adaptKey(id, selectors, items) {
        adapt(id, d => {
            const keys = Object.keys(d.key).filter(k => selectors.indexOf(d.key[k].item || d.key[k].tag) !== -1)
            if (keys.length !== 1) throw new Error('Missing or ambiguous geology payment in ' + id)
            d.key[keys[0]] = plus(d.key[keys[0]], items)
        })
    }
    adaptKey('goety:empty_focus_craft2', ['forge:raw_materials/iron', 'minecraft:raw_iron'], [iron])
    adapt('twilightforest:material/raw_ironwood', d => {
        d.ingredients = d.ingredients.map(i => i.item === 'minecraft:raw_iron' || i.tag === 'forge:raw_materials/iron' ? plus(i, [iron]) : i)
    })
    adaptKey('prettypipes:tag_filter_modifier', ['minecraft:iron_ore','forge:ores/iron'], ['#kubejs:geology_payment/ironstone'])
    adaptKey('twilightforest:carminite_reactor', ['minecraft:redstone_ore','forge:ores/redstone'], ['#kubejs:geology_payment/black_shale'])
    adaptKey('rats:upgrades/idol_upgrade', ['minecraft:raw_gold_block','forge:storage_blocks/raw_gold'], ['minecraft:gold_block'])
})
