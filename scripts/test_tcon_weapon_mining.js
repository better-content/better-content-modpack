// Exercise both shipping Forge callbacks against the real weapon catalogue.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const read = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8')
const handlers = new Map()
vm.runInNewContext(read('kubejs/startup_scripts/policy/tcon_weapon_mining.js'), {
    JsonIO: { readString: read },
    ForgeEvents: { onEvent: (type, callback) => handlers.set(type, callback) }
})

const knife = 'additionalweaponry:butcher_knife'
for (const [type, stackAccess] of [
    ['net.minecraftforge.event.entity.player.PlayerInteractEvent$LeftClickBlock', id => ({ getItemStack: () => ({ id }) })],
    ['net.minecraftforge.event.level.BlockEvent$BreakEvent', id => ({ getPlayer: () => ({ getMainHandItem: () => ({ id }) }) })]
]) {
    function check(item, block, denied) {
        const pos = {}
        let canceled = false
        handlers.get(type)({
            ...stackAccess(item), getPos: () => pos,
            getLevel: () => ({ getBlock: p => { assert.equal(p, pos); return { id: block } } }),
            setCanceled: flag => { assert.equal(flag, true); canceled = flag }
        })
        assert.equal(canceled, denied, `${type}: ${item} on ${block}`)
    }
    for (const plant of ['minecraft:grass', 'minecraft:tall_grass', 'minecraft:fern', 'minecraft:large_fern']) {
        check(knife, plant, false)
        check('additionalweaponry:cutlass', plant, true)
    }
    for (const other of ['minecraft:grass_block', 'minecraft:stone', 'minecraft:seagrass']) check(knife, other, true)
    check('minecraft:iron_pickaxe', 'minecraft:stone', false)
}
console.log('Butcher Knife grass/fern exception and non-breaking controls passed for both Forge handlers')
