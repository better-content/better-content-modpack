// Reuse native nuggets everywhere else. All six use the same grayscale base.
StartupEvents.registry('item', event => {
    const products = JSON.parse(String(JsonIO.readString('kubejs/config/ore_products.json')))
    Object.keys(products.tints).forEach(metal => {
        event.create(products.nuggets[metal])
            .displayName(metal.charAt(0).toUpperCase() + metal.slice(1) + ' Nugget')
            .texture('kubejs:item/ore_nugget_base').color(0, products.tints[metal])
            .tag('forge:nuggets').tag('forge:nuggets/' + metal)
    })
})
