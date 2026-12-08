// priority: -100
// Pack products only: standalone geology keeps provider-independent recipes. Each
// feed/mesh/water combination has one recipe for both hand and powered sifting.
// Local item selectors only: keep alternate host blocks usable without adding
// any family host to a global ore item tag.
ServerEvents.tags('item', event => {
    ;['ironstone','black_shale'].forEach(family => {
        const tag = 'kubejs:geology_payment/' + family
        event.add(tag, ['better_ore_geology:' + family, 'better_ore_geology:deepslate_' + family])
        event.add(tag, new RegExp('^excavated_variants:.+_' + family + '$'))
    })
})
ServerEvents.recipes(event => {
    const geo = 'better_ore_geology:'
    // family: [basic portion, wet fraction, selective washed fraction, fine fraction]
    const splits = {
        coal_measures: ['minecraft:coal', 'bloodmagic:sulfur', 'bloodmagic:sulfur', 'bloodmagic:sulfur'],
        ironstone: ['minecraft:iron_nugget', 'minecraft:clay_ball', 'minecraft:clay_ball', 'minecraft:clay_ball'],
        copper_bloom: ['tconstruct:copper_nugget', 'fallout_wastelands_:aluminiumnugget', geo + 'gold_concentrate', 'fallout_wastelands_:aluminiumnugget'],
        tin_quartz: ['fallout_wastelands_:tinnugget', 'minecraft:quartz', 'minecraft:quartz', geo + 'emerald_chip'],
        brassroot: ['create:zinc_nugget', 'fallout_wastelands_:lead_nugget', geo + 'silver_concentrate', 'occultism:silver_dust'],
        evaporite_beds: ['minecraft:calcite', geo + 'rock_salt', 'bloodmagic:saltpeter', 'bloodmagic:saltpeter'],
        hotstone: ['alexscaves:uranium_shard', 'fallout_wastelands_:lead_nugget', 'tconstruct:cobalt_nugget', 'fallout_wastelands_:lead_nugget'],
        black_shale: ['minecraft:redstone', 'minecraft:soul_sand', 'minecraft:soul_sand', 'minecraft:soul_sand']
    }
    Object.keys(splits).forEach(family => {
        const p = splits[family]
        ;['string', 'andesite', 'zinc', 'brass'].forEach(mesh => {
            ;[false, true].forEach(wet => {
                const id = geo + 'compat/createsifter/sifting/' + family + '/' + mesh + (wet ? '_wet' : '_dry')
                let results = [{ item: p[0] }]
                if (!wet && family === 'brassroot' && mesh === 'brass') results = [{ item: 'occultism:silver_dust' }]
                else if (!wet && mesh === 'zinc' && (family === 'copper_bloom' || family === 'brassroot')) results = [{ item: p[1] }]
                else if (wet && mesh === 'andesite') results = [{ item: p[2] }]
                else if (wet) {
                    results.push({ item: mesh === 'brass' ? p[3] : p[1], chance: mesh === 'string' ? 0.125 : 0.25 })
                    if (mesh === 'brass' && family === 'tin_quartz') results.push({ item: geo + 'amethyst_chip', chance: 0.125 })
                }
                const recipe = { type: 'createsifter:sifting', ingredients: [{ item: geo + 'crushed_' + family }, { item: 'createsifter:' + mesh + '_mesh' }], processingTime: 500, results: results }
                if (wet) recipe.waterlogged = true
                event.remove({ id: id })
                event.custom(recipe).id(id)
            })
        })
    })
    // Four selected fractions buy one unrefined ritual payment. No crusher,
    // smelter, rich random roll, or conversion from a finished silver ingot.
    event.shapeless('occultism:raw_silver', Array(4).fill(geo + 'silver_concentrate')).id('kubejs:geology/raw_silver_assay')
    // Four feeds pay one magnet-compatible unit (9.2 expected nuggets), in
    // lieu of the standard pressure assay. A different feed prevents ambiguity.
    event.custom({type: 'pneumaticcraft:pressure_chamber', pressure: 2,
        inputs: [{type: 'pneumaticcraft:stacked_item', item: geo + 'crushed_ironstone', count: 4}],
        results: [{item: 'create:crushed_raw_iron'}]}).id('kubejs:geology/magnetic_iron_fraction')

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
    adapt('occultism:ritual/summon_foliot_crusher', d => {
        const payment = { iron: iron, gold: geo + 'gold_concentrate', copper: geo + 'ore_chunk_copper_bloom' }
        d.ingredients = d.ingredients.map(i => {
            const alt = payment[String(i.tag).replace('forge:raw_materials/', '')]
            return alt ? plus(i, [alt]) : i
        })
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
