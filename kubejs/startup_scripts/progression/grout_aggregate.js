// Stable IDs retain the original rock identity through milling and storage.
StartupEvents.registry('item', event => {
    // Preserve the former four-shard calcite yield without the old biome provider.
    event.create('calcite_shard').displayName('Calcite Shard')
        .texture('kubejs:item/crushed_lining_base').color(0, '#eae7df')
    const colors = JsonIO.read('kubejs/config/grout_tints.json')
    const palette = JsonIO.read('kubejs/data/kubejs/tags/items/grout_linings.json').values
    function register(id, tint) {
        const name = id.split(':')[1].split('_').map(s => s.charAt(0).toUpperCase()+s.slice(1)).join(' ')
        if (!tint) throw new Error('Missing grout aggregate tint: '+id)
        event.create('crushed_lining_'+id.replace(':','_')).displayName('Crushed '+name)
            .texture('kubejs:item/crushed_lining_base').color(0,String(tint))
    }
    palette.forEach(source => register(String(source), colors[String(source)]))
    // Keep Build 114 inventory stacks readable; neither moss is milled or accepted in grout.
    register('minecraft:moss_block', '#596e2d')
    register('natures_spirit:red_moss_block', '#7d3933')
})
