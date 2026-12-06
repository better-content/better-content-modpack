// priority: -100004
// Run after pack recipe edits so removed routes stay removed and live ingredient
// rewrites are paid. Do not convert other mods' recipes for the same outputs.
ServerEvents.recipes(event => {
    const ids = new Set(['kubejs:dragon_ecology/mechanical_elytra', 'kubejs:precision_factory/quark_crafter',
        'kubejs:thermal_pressure/airtight_machine_block', 'kubejs:powered_works/refinement/crushing_wheels'])
    ;['oc2r', 'complicated_bees', 'powergrid', 'trackwork', 'vs_clockwork'].forEach(mod => {
        const prefix = ['vs_clockwork', 'powergrid'].includes(mod) ? 'mechanical_crafting/' : ''
        global.lineOutputs[mod].split(' ').forEach(name => ids.add(mod + ':' + prefix + name))
    })
    global.lineOutputs.prettypipes.split(' ').forEach(name => ids.add('kubejs:meteor_logistics/high_' + name))
    const lines = {}
    function collect(recipe, queued) {
        if (recipe.removed) return
        const id = String(recipe.getId())
        if (!ids.has(id) && !id.startsWith('kubejs:create/mechanical_crafting/protection_pixel/')) return
        if (queued) recipe.serialize()
        const data = JSON.parse(String(recipe.json))
        // Custom mechanical serializers can transfer part data. A static Create
        // output would silently discard it; never replace those here.
        if (data.type !== 'create:mechanical_crafting') return
        lines[id] = { recipe: recipe, data: data }
    }
    event.forEachRecipe({ type: 'create:mechanical_crafting' }, r => collect(r, false))
    if (event.addedRecipes) event.addedRecipes.forEach(r => collect(r, true))
    Object.keys(lines).forEach(id => {
        const line = lines[id], data = line.data
        const parts = []
        data.pattern.join('').split('').forEach(symbol => {
            if (symbol !== ' ') parts.push(data.key[symbol])
        })
        const blank = 'kubejs:unfinished_' + data.result.item.replace(':', '_')
        if (!Item.exists(blank)) throw new Error('Missing assembly blank for ' + id)
        const work = { item: blank }
        // Cutting one original ingredient selects this build without a new fee.
        event.custom({ type: 'minecraft:stonecutting', ingredient: parts.shift(), result: blank, count: 1 })
            .id('kubejs:assembly_blanks/' + data.result.item.replace(':', '/'))
        line.recipe.removed = true
        event.custom({ type: 'create:sequenced_assembly', ingredient: work, transitionalItem: work,
            sequence: parts.map(part => ({ type: 'create:deploying', ingredients: [work, part], results: [work] })),
            results: [data.result], loops: 1 }).id(id)
    })
})
