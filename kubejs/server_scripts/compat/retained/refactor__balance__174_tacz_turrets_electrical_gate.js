// Gate the TaCZ Turrets workbench, not a nonexistent turret item. The upstream
// recipe produces an NBT-marked TaCZ workbench; retain that BlockId on our result.
ServerEvents.recipes(function (event) {
    if (!Platform.isLoaded('tacz_turrets')) return

    event.remove({ id: 'tacz_turrets:turret_workbench' })
    event.custom({
        type: 'pneumaticcraft:pressure_chamber', pressure: 4,
        inputs: [
            global.bcPncrStack('kubejs:electrical_instrumentation_module', 2),
            global.bcPncrStack('powergrid:conductive_casing', 3),
            global.bcPncrStack('powergrid:redstone_relay', 2),
            global.bcPncrStack('powergrid:electric_motor', 1),
            global.bcPncrStack('kubejs:ae_logic_package', 1)
        ],
        results: [{ item: 'tacz:workbench_b', nbt: { BlockId: 'tacz_turrets:turret_workbench' } }]
    }).id('kubejs:tacz_turrets/electrical_turret')
})
