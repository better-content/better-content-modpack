// Stable, tank-only fluids; TCon already supplies molten constantan for the Cu-Ni stock.
StartupEvents.registry('fluid', event => {
    if (!Platform.isLoaded('creatingspace')) return
    ;[['reinforced_copper','Reinforced Copper',0xc27d55], ['monel','Monel',0xb4aa83],
        ['inconel','Inconel',0xa7989e], ['hastelloy','Hastelloy',0x8994a9]].forEach(row => {
        event.create('molten_' + row[0]).displayName('Molten ' + row[1]).thickTexture(row[2]).noBucket().noBlock()
    })
})
