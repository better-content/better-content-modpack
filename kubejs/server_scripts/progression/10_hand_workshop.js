// The ordinary Create workshop does not depend on these metallurgical recipes.
function bcRegisterDistinctGroutRecipes(event) {
    var palette = JsonIO.read('kubejs/data/kubejs/tags/items/grout_linings.json').values
    // Any three distinct indexes have two bit positions that project them onto
    // three different corners of a square. Merge one of the two diagonals:
    // exactly one of those merges keeps the three occupied corners separate.
    // Each vanilla shapeless recipe then has three disjoint ingredient groups.
    for (var low = 1; low < palette.length; low *= 2) {
        for (var high = low * 2; high < palette.length; high *= 2) {
            for (var flip = 0; flip < 2; flip++) {
                var groups = [[], [], []]
                // JsonIO returns a Java list; its forEach callback has no index.
                for (var index = 0; index < palette.length; index++) {
                    var first = (index & low) ? 1 : 0
                    var second = (index & high) ? 1 : 0
                    groups[first + (second ^ flip)].push({ item: 'kubejs:crushed_lining_' + String(palette[index]).replace(':', '_') })
                }
                if (groups[0].length && groups[1].length && groups[2].length) {
                    event.custom({
                        type: 'minecraft:crafting_shapeless',
                        ingredients: groups.concat([{ item: 'minecraft:clay_ball' }]),
                        result: { item: 'tconstruct:grout', count: 3 }
                    }).id('kubejs:hand_workshop/grout/linings_' + low + '_' + high + '_' + flip)
                }
            }
        }
    }
}

ServerEvents.recipes(function (event) {
    // TCon's native cast recipes consume these blanks in the Part Builder
    // material slot. Keep the blank inputs visible in EMI so cast making does
    // not depend on discovering an implicit table action.
    // Four-sand T, not the sandstone square; retain original handmade cost/yield.
    event.shaped('4x tconstruct:blank_sand_cast', ['SSS', ' S '], {
        S: 'minecraft:sand'
    }).id('kubejs:hand_workshop/tconstruct/blank_sand_cast')
    event.shaped('4x tconstruct:blank_red_sand_cast', ['SSS', ' S '], {
        S: 'minecraft:red_sand'
    }).id('kubejs:hand_workshop/tconstruct/blank_red_sand_cast')

    // Replace clay/sand defaults, keeping the same native grout and Seared Brick IDs.
    event.remove({ output: 'tconstruct:grout' })
    event.remove({ input: 'tconstruct:grout' })
    bcRegisterDistinctGroutRecipes(event)
    event.smelting('tconstruct:seared_brick', 'tconstruct:grout')
        .id('kubejs:hand_workshop/grout/seared_brick')
    event.blasting('tconstruct:seared_brick', 'tconstruct:grout')
        .id('kubejs:hand_workshop/grout/seared_brick_blasting')

    // Keep the existing stone conversion restrictions; grout no longer relies on them.
    ;[
        'unearthed:slate_from_smooth_stone',
        'unearthed:quartzite_from_smooth_sandstone',
        'unearthed:quartzite_from_smooth_red_sandstone',
        'unearthed:phyllite_from_slate', 'unearthed:schist_from_phyllite',
        'unearthed:gabbro'
    ].forEach(function (id) { event.remove({ id: id }) })

    event.remove({ type: 'minecraft:crafting_shaped', output: 'create:andesite_alloy' })
    event.remove({ type: 'minecraft:crafting_shapeless', output: 'create:andesite_alloy' })
    event.remove({ type: 'create:mixing', output: 'create:andesite_alloy' })
    event.remove({ id: 'tconstruct:compat/create/andesite_alloy_iron' })
    event.remove({ id: 'tconstruct:compat/create/andesite_alloy_zinc' })

    ;[['iron', 'forge:molten_iron'], ['zinc', 'forge:molten_zinc']].forEach(function (route) {
        event.custom({
            type: 'tconstruct:alloy',
            inputs: [
                { tag: 'tconstruct:seared_stone', amount: 90 },
                { tag: route[1], amount: 90 }
            ],
            result: { fluid: 'kubejs:molten_andesite_alloy', amount: 180 },
            temperature: 800
        }).id('kubejs:hand_workshop/alloying/andesite_alloy_' + route[0])
    })

    // Preserve upstream's efficient Melter route alongside the automated alloy path.
    ;[['iron', 'forge:molten_iron', 20], ['zinc', 'forge:molten_zinc', 16]].forEach(function (route) {
        event.custom({
            type: 'tconstruct:casting_basin',
            cast: { item: 'minecraft:andesite' },
            cast_consumed: true,
            fluid: { tag: route[1], amount: 10 },
            result: 'create:andesite_alloy',
            cooling_time: route[2]
        }).id('kubejs:hand_workshop/casting/andesite_alloy_' + route[0] + '_melter')
    })

    event.custom({
        type: 'tconstruct:casting_table',
        cast: { tag: 'tconstruct:casts/multi_use/ingot' },
        fluid: { fluid: 'kubejs:molten_andesite_alloy', amount: 90 },
        result: 'create:andesite_alloy',
        cooling_time: 50
    }).id('kubejs:hand_workshop/casting/andesite_alloy_ingot')

    event.remove({ id: 'create:crafting/kinetics/hand_crank' })
    var handCrankParts = Platform.isLoaded('better_manufacturing')
    var handCrankKey = { P: '#minecraft:planks', A: '#forge:ingots/iron', S: 'create:shaft' }
    if (handCrankParts) handCrankKey.H = 'tconstruct:tool_handle'
    event.shaped('create:hand_crank', handCrankParts ? ['PPP', ' A ', 'HS '] : ['PPP', ' A ', ' S '], handCrankKey)
        .id('kubejs:hand_workshop/hand_crank')

    // Pinned Create 6.0.8 has only the removed shaped hand-crank recipe;
    // no native cutting or deploying output needs a separate part-paid route.
})
