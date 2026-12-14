package com.bettercontent.tests

import com.fasterxml.jackson.module.kotlin.jacksonObjectMapper
import org.junit.jupiter.api.Assertions.*
import org.junit.jupiter.api.Tag
import org.junit.jupiter.api.Test
import java.io.File

@Tag("fast")
class StarcatcherRewardsTest {
    private val root = File("kubejs")
    private val mapper = jacksonObjectMapper()

    @Test fun upstreamFishTreasureAndSatchelsAreNotOverridden() {
        for (path in listOf("assets/starcatcher", "data/starcatcher", "data/kubejs/starcatcher/fish/flotsam",
                "data/kubejs/recipes/fish", "data/kubejs/recipes/starcatcher")) {
            assertFalse(root.resolve(path).walkTopDown().any { it.extension == "json" }, path)
        }
        val hints = mapper.readTree(root.resolve("config/hover_annotations.json")).toString()
        assertFalse(hints.contains("survival.fishing."))
        assertFalse(hints.contains("waterlogged_satchel"))
    }

    @Test fun packDoesNotRemoveVanillaRodsOrSubstituteHooks() {
        for (file in root.walkTopDown().filter { it.extension == "js" }) {
            val source = file.readText()
            for (id in listOf("minecraft:fishing_rod", "tconstruct:fishing_rod", "starcatcher:humble_rod",
                    "starcatcher:rod_from_vanilla", "starcatcher:hook", "starcatcher/primitive_hook_flint")) {
                assertFalse(source.contains(id), "$id in $file")
            }
        }
        val policy = mapper.readTree(root.resolve("config/crafting_policy.json")).toString()
        assertFalse(policy.contains("non_starcatcher_rods"))
        assertFalse(root.resolve("data/forge/tags/items/tools/fishing_rods.json").exists())
        assertFalse(root.resolve("data/tconstruct/tinkering/station_layouts/fishing_rod.json").exists())
        val index = File("index.toml").readText()
        for (path in listOf("assets/starcatcher/", "data/kubejs/recipes/starcatcher/",
                "data/tconstruct/tinkering/station_layouts/fishing_rod.json")) {
            assertFalse(index.contains("kubejs/$path"), path)
        }
    }

    @Test fun nativeFishingAndSellingProvidersArePinnedTogether() {
        for ((slug, id) in mapOf("starcatcher" to 10265816, "wds-selling-bin" to 10143079,
                "fancy-tab-sections" to 9621974, "libtooltips" to 10232894)) {
            val lines = File("mods/$slug.pw.toml").readLines()
            assertTrue("file-id = $id" in lines, slug)
            assertTrue("side = \"both\"" in lines, slug)
        }
    }
}
