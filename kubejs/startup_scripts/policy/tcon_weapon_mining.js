// Use the pack's weapon/tool split, not sword_dig: even bare hands can break blocks.
const bcNonMiningWeapons = {}
JSON.parse(JsonIO.readString('kubejs/config/tcon_edps_catalogue.json')).weapons.forEach(function (row) {
    bcNonMiningWeapons[row.item] = true
})

function bcDenyWeaponMining(stack, event) {
    const item = String(stack.id)
    if (bcNonMiningWeapons[item] !== true) return false
    if (item !== 'additionalweaponry:butcher_knife') return true
    // Match ButcherKnifeDurability's four cut targets; leave harvesting to the normal break path.
    const block = String(event.getLevel().getBlock(event.getPos()).id)
    return block !== 'minecraft:grass' && block !== 'minecraft:tall_grass' &&
        block !== 'minecraft:fern' && block !== 'minecraft:large_fern'
}

// Stop the mining interaction before the block or its harvesting hooks run.
ForgeEvents.onEvent('net.minecraftforge.event.entity.player.PlayerInteractEvent$LeftClickBlock', function (event) {
    if (bcDenyWeaponMining(event.getItemStack(), event)) event.setCanceled(true)
})

// Also reject player breaks that reach the server without a normal left click.
ForgeEvents.onEvent('net.minecraftforge.event.level.BlockEvent$BreakEvent', function (event) {
    if (bcDenyWeaponMining(event.getPlayer().getMainHandItem(), event)) event.setCanceled(true)
})
