// Installed only into the emi-pages disposable client. Never write EMI's page field.
;(function () {
    const Inventory = Java.loadClass('net.minecraft.client.gui.screens.inventory.InventoryScreen')
    const Minecraft = Java.loadClass('net.minecraft.client.Minecraft')
    let screen = null, wheel = null, scrolled = false, stopped = false
    let reload, manager, indexType, api, sidebars

    function fail(reason) {
        stopped = true
        console.error('BC_EMI_FAIL ' + reason)
    }

    ForgeEvents.onEvent('net.minecraftforge.event.TickEvent$ClientTickEvent', event => {
        if (stopped || event.phase.name() != 'END') return
        try {
            // Rhino can redeclare block constants when these event callbacks repeat.
            var mc = Minecraft.getInstance()
            if (screen == null) {
                if (mc.player == null || mc.screen != null || mc.getOverlay() != null) return
                if (!reload) reload = Java.loadClass('dev.emi.emi.runtime.EmiReloadManager')
                if (!reload.isLoaded()) return
                manager = Java.loadClass('dev.emi.emi.screen.EmiScreenManager')
                indexType = Java.loadClass('dev.emi.emi.config.SidebarType').INDEX
                api = Java.loadClass('dev.emi.emi.api.EmiApi')
                sidebars = Java.loadClass('dev.emi.emi.runtime.EmiSidebars')
                screen = new Inventory(mc.player)
                mc.setScreen(screen)
            } else if (mc.screen != screen) {
                fail('inventory closed during sweep')
            } else if (wheel != null) {
                // Dispatch one notch through the actual EMI wheel handler between rendered frames.
                if (!manager.mouseScrolled(wheel.x, wheel.y, -1)) fail('index did not consume scroll')
                wheel = null
                scrolled = true
            }
        } catch (e) { fail(e) }
    })

    ForgeEvents.onEvent('net.minecraftforge.client.event.ScreenEvent$Render$Post', event => {
        if (stopped || screen == null || wheel != null || event.getScreen() != screen) return
        try {
            // The pack searches its index sidebar. Avoid Rhino's ambiguous SidebarSide/SidebarType overload.
            var panel = manager.getSearchPanel()
            if (panel == null || !panel.getType().equals(indexType) || !panel.isVisible() || manager.isDisabled()) return fail('no visible index sidebar')
            if (String(api.getSearchText()) != '') return fail('filtered index')
            var space = panel.space
            if (space == null || space.pageSize <= 0) return fail('no index cells')
            var entries = space.getStacks().size()
            if (!reload.isLoaded() || entries == 0 || entries != sidebars.getStacks(indexType).size()) {
                if (!scrolled) return // asynchronous first search; runner bounds readiness
                return fail('live sidebar no longer shows the complete index')
            }
            var page = panel.page
            var wrap = page == 0 && scrolled
            console.info((wrap ? 'BC_EMI_WRAP ' : 'BC_EMI_PAGE ') + page + ' ' + entries + ' ' + space.pageSize + ' ' + space.getPage(page).size())
            if (wrap) {
                stopped = true // host accepts wrap only after the complete contiguous roster
            } else {
                wheel = {x: space.getRawX(0) + 9, y: space.getRawY(0) + 9}
            }
        } catch (e) { fail(e) }
    })
})()
