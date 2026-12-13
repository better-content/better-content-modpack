// Keep the original thorium ID registered even with Nuclear Engineering: saved
// stacks can still be melted, paid or converted. New sift outputs are selected at recipe load.
StartupEvents.registry('item', event => {
    const products = JSON.parse(String(JsonIO.readString('kubejs/config/ore_products.json')))
    Object.keys(products.tints).forEach(metal => {
        event.create(products.nuggets[metal])
            .displayName(metal.charAt(0).toUpperCase() + metal.slice(1) + ' Nugget')
            .texture('kubejs:item/ore_nugget_base').color(0, products.tints[metal])
            .tag('forge:nuggets').tag('forge:nuggets/' + metal)
    })
})
