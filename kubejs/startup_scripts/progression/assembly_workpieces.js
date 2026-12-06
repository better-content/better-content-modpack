// A distinct blank lets players select a line even when two builds start with
// identical ingredients. Blanks have no use as finished machines or materials.
global.lineOutputs = {
    create: 'crushing_wheel', minecraft: 'elytra', quark: 'crafter', kubejs: 'airtight_machine_block',
    prettypipes: 'high_crafting_module high_filter_module high_high_priority_module high_low_priority_module high_retrieval_module',
    protection_pixel: 'armorloadplatform powerengine heatoverlockingmechanism equipmentkit armorplatekit chestplatelining leggingslining socks_boots linkplate_helmet linkplate_chestplate linkplate_leggings linkplate_boots steamectoskeleton suspjetpack maneuveringwing tosaki_helmet tosaki_chestplate tosaki_leggings',
    oc2r: 'computer charger disk_drive flash_memory_flasher keyboard network_connector network_hub projector redstone_interface',
    complicated_bees: 'mellarium_base mellarium_energy_cell mellarium_frame_housing_1 mellarium_frame_housing_2 mellarium_frame_housing_3 mellarium_output_hatch mellarium_skybox mellarium_temporal_simulator',
    powergrid: 'basin_heater crt electric_motor generator_commutator generator_induction_rotor integrated_circuit punch_card_reader',
    trackwork: 'phys_track suspension_track', vs_clockwork: 'gas_thruster'
}
StartupEvents.registry('item', event => {
    Object.keys(global.lineOutputs).forEach(mod => {
        global.lineOutputs[mod].split(' ').forEach(name => {
            event.create('unfinished_' + mod + '_' + name).texture('create:item/incomplete_precision_mechanism')
        })
    })
})
