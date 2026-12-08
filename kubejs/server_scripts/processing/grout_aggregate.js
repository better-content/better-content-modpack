// priority: -101
// After generic rock-tag substitutions: these recipes must consume exact hosts.
ServerEvents.recipes(event => {
    const mill = 'kaleidoscope_cookery:millstone'
    const prefix = 'kaleidoscope_cookery:millstone/'
    const palette = JsonIO.read('kubejs/data/kubejs/tags/items/grout_linings.json').values
    // These exact native mill inputs now make aggregate. Polished/smooth
    // building blocks retain their other ordinary crafting/stoneworking routes.
    ;['polished_andesite_from_andesite','polished_basalt_from_basalt','polished_blackstone_from_blackstone',
      'polished_deepslate_from_cobbled_deepslate','polished_diorite_from_diorite','polished_granite_from_granite',
      'smooth_red_sandstone_from_red_sandstone','smooth_sandstone_from_sandstone'].forEach(id => event.remove({id:prefix+id}))
    ;[['cobblestone_from_stone','forge:stone','minecraft:cobblestone'],
      ['smooth_stone_from_cobblestone','forge:cobblestone','minecraft:smooth_stone']].forEach(row => {
        event.remove({id:prefix+row[0]})
        event.custom({type:mill, ingredient:{type:'forge:difference',base:{tag:row[1]},subtracted:{tag:'kubejs:grout_linings'}},
            result:{item:row[2]}}).id(prefix+row[0])
    })
    palette.forEach(source => {
        const id = String(source)
        event.custom({type:mill, ingredient:{item:id},result:{item:'kubejs:crushed_lining_'+id.replace(':','_')}})
            .id('kubejs:grout_milling/'+id.replace(':','/'))
    })
})
