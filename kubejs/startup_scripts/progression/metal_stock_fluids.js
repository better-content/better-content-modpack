// Stable tank-only fluids for native stock that has no molten counterpart.
// No new metal source, ore, alloy, bucket, or world block. Keep these IDs when
// changing recipes so a saved tank remains readable across pack updates.
StartupEvents.registry('fluid', event => {
    const names = JsonIO.read('kubejs/config/stock_only_metals.json')
    Object.keys(names).forEach(m => event.create('molten_stock_'+m)
        .displayName('Molten '+names[m]).thickTexture(0xe3a666).noBucket().noBlock())
})
