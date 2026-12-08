package com.bettercontent.tests

import com.fasterxml.jackson.module.kotlin.jacksonObjectMapper
import org.junit.jupiter.api.Assertions.*
import org.junit.jupiter.api.Tag
import org.junit.jupiter.api.Test
import java.io.File

@Tag("fast")
class StarcatcherRewardsTest {
    private val data = File("kubejs/data")
    private val mapper = jacksonObjectMapper()
    private val finds = data.resolve("kubejs/starcatcher/fish/flotsam").walkTopDown()
        .filter { it.extension == "json" }.map { it to mapper.readTree(it) }.toList()
    private val gaff = "better_rehooked_grappling:anglers_gaff"

    @Test fun regionalFindsDoNotPolluteOtherDimensionsOrRequireTackle() {
        assertTrue(finds.isNotEmpty())
        for ((file, find) in finds) {
            val wr = find.required("world_restrictions")
            assertEquals(listOf("minecraft:overworld"), wr.required("dimensions").map { it.asText() }, file.path)
            assertEquals(listOf("minecraft:water"), wr.required("fluids").map { it.asText() }, file.path)
            assertTrue(wr.required("biomes").size() + wr.required("biomes_tags").size() > 0 || wr.required("below_y").asInt() < 50, file.path)
            assertTrue(find.required("base_chance").asInt() > 0, file.path)
            assertFalse(find.required("has_guide_entry").asBoolean(), file.path)
            assertTrue(find.required("skips_minigame").asBoolean(), file.path)
            assertTrue(find.required("bait_restrictions").required("correct_baits").isEmpty, file.path)
        }
        val jackpot = finds.single { it.second.at("/catch_info/item").textValue() == gaff }.second
        assertEquals(listOf("starcatcher:is_ocean"), jackpot.at("/world_restrictions/biomes_tags").map { it.asText() })
        assertEquals(1, jackpot.required("base_chance").asInt())
    }

    @Test fun namedFishKeepTheirCatchAndReplaceOnlyTheTreasureSlot() {
        val bonuses = mapOf("downfall_bream" to "sereneseasons:calendar", "sludge_catfish" to "hexerei:herb_jar",
            "icetooth_sturgeon" to "cold_sweat:thermometer")
        for ((fish, item) in bonuses) {
            val def = mapper.readTree(data.resolve("starcatcher/starcatcher/fish/$fish.json"))
            assertEquals("starcatcher:$fish", def.at("/catch_info/item").textValue())
            assertEquals(item, def.at("/catch_info/treasure").textValue())
            assertFalse(def.required("skips_minigame").asBoolean())
        }
    }

    @Test fun everyNonCosmeticSatchelRollPaysOneNonemptyItem() {
        val dir = data.resolve("starcatcher/loot_tables/waterlogged_satchel")
        assertFalse(dir.resolve("cosmetics.json").exists())
        assertFalse(dir.resolve("waterlogged_satchel.json").exists()) // native 1:6 split
        val pool = mapper.readTree(dir.resolve("extra_loot.json")).required("pools").single()
        assertEquals(1, pool.required("rolls").asInt())
        assertFalse(pool.has("conditions"))
        val ids = pool.required("entries").map { entry ->
            assertEquals("minecraft:item", entry.required("type").asText())
            assertTrue(entry.required("weight").asInt() > 0)
            assertFalse(entry.has("conditions")) // the opener cannot handle an empty result list
            entry.required("name").asText()
        }
        assertEquals(ids.size, ids.distinct().size)
        assertTrue("starcatcher:fish_radar" in ids)
        assertFalse(gaff in ids || ids.any { it.startsWith("minecraft:") })
    }
}
