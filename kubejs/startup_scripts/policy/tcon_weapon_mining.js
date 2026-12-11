// Use the pack's weapon/tool split, not sword_dig: even bare hands can break blocks.
const bcNonMiningWeapons = {}
JSON.parse(JsonIO.readString('kubejs/config/tcon_edps_catalogue.json')).weapons.forEach(function (row) {
    bcNonMiningWeapons[row.item] = true
})

// Stop the mining interaction before the block or its harvesting hooks run.
ForgeEvents.onEvent('net.minecraftforge.event.entity.player.PlayerInteractEvent$LeftClickBlock', function (event) {
    if (bcNonMiningWeapons[String(event.getItemStack().id)] === true) event.setCanceled(true)
})

// Also reject player breaks that reach the server without a normal left click.
ForgeEvents.onEvent('net.minecraftforge.event.level.BlockEvent$BreakEvent', function (event) {
    if (bcNonMiningWeapons[String(event.getPlayer().getMainHandItem().id)] === true) event.setCanceled(true)
})
