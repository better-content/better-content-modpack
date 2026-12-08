// priority: -101
// Optional outlets for the grout aggregates. The second ingredient is a mesh,
// not a second feed. Each native sifting recipe serves both hand and machine.
ServerEvents.recipes(event => {
    const gravel = 'subwild:gravel_pile', sand = 'subwild:sand_pile', red = 'subwild:red_sand_pile'
    const clay = 'minecraft:clay_ball', calcite = 'natures_spirit:calcite_shard'
    const quartz = 'minecraft:quartz'
    function roll(item, sixteenths) {
        return sixteenths === 16 ? {item: item} : {item: item, chance: sixteenths / 16}
    }
    // [dry results, wet results]; a single list is identical in both states.
    // An explicit null is an ineligible state, not a recipe that eats the feed.
    const profiles = {
        coarse: [[roll(gravel,12), roll(sand,4)]],
        conglomerate: [[roll(gravel,16)], [roll(gravel,12), roll('subwild:dirt_pile',4)]],
        mixed: [[roll(sand,12), roll(gravel,4)], [roll(sand,12), roll(quartz,1)]],
        sand: [[roll(sand,16)]], red: [[roll(red,16)]],
        fired: [[roll(sand,8)], [roll(clay,4)]],
        fines: [[roll(sand,8), roll(gravel,4)], [roll(sand,8), roll(clay,4)]],
        mud: [[roll(sand,8)], [roll(clay,8)]], kaolin: [[roll(sand,8)], [roll(clay,16)]],
        carbonate: [[roll(calcite,12), roll(gravel,4)]], chalk: [[roll(calcite,16)]],
        chert: [[roll('minecraft:flint',16)]], quartzite: [[roll(quartz,4)]],
        magma: [[roll('minecraft:magma_cream',16)], null],
        prismarine: [null, [roll('minecraft:prismarine_shard',16)]]
    }
    // Enumerate variants: names, colors, dimensions and stone tags are not assays.
    const roster = {
        minecraft: {
            coarse: 'andesite basalt blackstone cobbled_deepslate cobblestone mossy_cobblestone stone',
            fired: 'brown_terracotta light_gray_terracotta orange_terracotta red_terracotta terracotta white_terracotta yellow_terracotta',
            mixed: 'diorite granite', magma: 'magma_block', prismarine: 'prismarine',
            red: 'red_sandstone', sand: 'sandstone smooth_sandstone'
        },
        natures_spirit: {
            kaolin: 'brown_kaolin kaolin light_gray_kaolin white_kaolin yellow_kaolin',
            chert: 'chert', carbonate: 'travertine', chalk: 'white_chalk'
        },
        subwild: {
            coarse: 'hot_andesite hot_basalt hot_blackstone hot_stone molten_andesite molten_basalt molten_blackstone molten_stone mossy_andesite mossy_basalt mossy_blackstone mossy_stone wet_andesite wet_stone',
            mixed: 'hot_diorite hot_granite molten_diorite molten_granite mossy_diorite mossy_granite wet_diorite wet_granite',
            red: 'hot_red_sandstone molten_red_sandstone mossy_red_sandstone',
            sand: 'hot_sandstone hot_smooth_sandstone molten_sandstone molten_smooth_sandstone mossy_sandstone mossy_smooth_sandstone'
        },
        unearthed: {
            carbonate: 'beige_limestone cobbled_beige_limestone cobbled_deep_beige_limestone cobbled_deep_grey_limestone cobbled_deep_limestone cobbled_grey_limestone cobbled_limestone deep_beige_limestone deep_grey_limestone deep_limestone grey_limestone limestone',
            fines: 'cobbled_dark_slate cobbled_deep_phyllite cobbled_phyllite cobbled_slate dark_slate deep_phyllite deep_siltstone phyllite schist siltstone slate',
            conglomerate: 'conglomerate deep_conglomerate', coarse: 'deep_gabbro gabbro pillow_basalt',
            mixed: 'deep_granodiorite deep_rhyolite deep_weathered_rhyolite deep_white_granite granodiorite rhyolite weathered_rhyolite white_granite',
            mud: 'deep_mudstone mudstone', quartzite: 'quartzite'
        }
    }
    Object.keys(roster).forEach(ns => Object.keys(roster[ns]).forEach(profile => {
        const states = profiles[profile]
        const mesh = profile === 'magma' ? 'createsifter:brass_mesh' : 'createsifter:string_mesh'
        roster[ns][profile].split(' ').forEach(path => {
            const feed = 'kubejs:crushed_lining_' + ns + '_' + path
            ;[false,true].forEach(wet => {
                const results = states[wet && states.length > 1 ? 1 : 0]
                if (!results) return
                event.custom({type:'createsifter:sifting', ingredients:[{item:feed},{item:mesh}],
                    waterlogged:wet, processingTime:500, results:results})
                    .id('kubejs:lining_splits/' + ns + '/' + path + (wet ? '_wet' : '_dry'))
            })
        })
    }))
    // Whole vanilla obsidian already has this Wheels recipe. These inputs contain
    // one original host each; never give powder as a bonus for milling grout.
    ;['hot_obsidian','molten_obsidian','mossy_obsidian','wet_obsidian'].forEach(path => {
        event.custom({type:'create:crushing', ingredients:[{item:'subwild:'+path}], processingTime:500,
            results:[roll('create:powdered_obsidian',4)]}).id('kubejs:lining_splits/wheels/'+path)
    })
})
