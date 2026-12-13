// Only enabled two-metal Tinkers charges. Honor allowIngotlessAlloys: a
// molten charge does not require a stock ingot. No solid feed or new alloy.
ServerEvents.recipes(event => {
    function alloy(first, units, second, result) {
        const id = 'tconstruct:smeltery/alloys/molten_' + result
        event.forEachRecipe({id: id}, nativeRecipe => {
            if (nativeRecipe.removed) return
            const input = (metal, n) => ({fluid: 'tconstruct:molten_' + metal, amount: 90 * n})
            const output = input(result, units + 1)
            event.custom({type: 'create:mixing', heatRequirement: 'heated',
                ingredients: [input(first, units), input(second, 1)], results: [output]})
                .id('kubejs:geology/mixing/' + result)
            const tank = (metal, n) => ({type: 'pneumaticcraft:fluid', fluid: 'tconstruct:molten_' + metal, amount: 90 * n})
            event.custom({type: 'pneumaticcraft:fluid_mixer', pressure: 2, time: 300,
                input1: tank(first, units), input2: tank(second, 1), fluid_output: output})
                .id('kubejs:geology/fluid_mixer/' + result)
        })
    }
    alloy('copper', 1, 'zinc', 'brass')
    alloy('gold', 1, 'silver', 'electrum')
    alloy('copper', 1, 'gold', 'rose_gold')
    alloy('copper', 1, 'nickel', 'constantan')
    alloy('copper', 3, 'tin', 'bronze')
    alloy('iron', 2, 'nickel', 'invar')
    alloy('aluminum', 3, 'copper', 'duralumin')
})
