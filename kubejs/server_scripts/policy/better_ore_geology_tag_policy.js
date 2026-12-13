// Realistic Ores host families are geological feedstocks, not generic ores.
// Excavated Variants mirrors its generated block attachments into item tags,
// so remove those generated item forms after the data-pack tags are assembled.
ServerEvents.tags('item', function (event) {
    var hostedFamily = /^excavated_variants:.*_(black_shale|brassroot|coal_measures|copper_bloom|highland_skarn|ghostpitch|embercrown|ironstone|tin_quartz)$/
    event.remove('forge:ores', hostedFamily)
    event.remove('c:ores', hostedFamily)
})

// EV attaches pickaxe to every generated ore. For soft hosts, switch only
// the effective tool; leave the ore's harvest tier and drops alone.
ServerEvents.tags('block', function (event) {
    var shovel = event.get('minecraft:mineable/shovel')
    var pickaxe = event.get('minecraft:mineable/pickaxe')
    var hosts = new Set()
    shovel.getObjectIds().forEach(function (id) { hosts.add(String(id)) })

    var ModifiedOre = Java.loadClass('dev.lukebemish.excavatedvariants.impl.ModifiedOreBlock')
    var blocks = Java.loadClass('net.minecraftforge.registries.ForgeRegistries').BLOCKS
    blocks.getEntries().forEach(function (entry) {
        var ore = entry.getValue()
        if (ore instanceof ModifiedOre && hosts.has(String(ore.stone.blockId))) {
            var id = String(entry.getKey().location())
            pickaxe.remove(id)
            shovel.add(id)
        }
    })
})
