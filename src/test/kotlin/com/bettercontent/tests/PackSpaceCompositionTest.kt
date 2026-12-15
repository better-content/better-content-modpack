package com.bettercontent.tests

import com.fasterxml.jackson.module.kotlin.jacksonObjectMapper
import org.junit.jupiter.api.Assertions.*
import org.junit.jupiter.api.Tag
import org.junit.jupiter.api.Test
import java.nio.file.Files
import java.nio.file.Path
import java.security.MessageDigest

/** Requested pack membership; source presence alone does not qualify runtime behavior. */
@Tag("fast")
class PackSpaceCompositionTest {
    private val root = Path.of(System.getProperty("bc.repo.root"))

    @Test fun activeSourcesAndPinnedCreatingSpaceAreExplicit() {
        val manifest = jacksonObjectMapper().readTree(root.resolve("gradle/active-custom-mods.json").toFile())
        val mods = manifest.path("mods")
        // Settlement Roads retired after World Management replaced Buried Encounters.
        // ChemLib Hazards is a compile-only fixture and must not ship.
        assertEquals(48, mods.size())
        val rows = mods.associateBy { it.path("repository").asText() }
        assertEquals(mods.size(), rows.size, "active repository identities must be unique")
        val indexed = Files.readString(root.resolve("index.toml"))
        for (repository in listOf("better-electrochemistry", "better-arena-trials", "better-buried-encounters", "better-chemlib-hazards", "better-settlement-roads", "better-spaceflight")) {
            assertFalse(rows.containsKey(repository), "$repository must remain inactive")
            assertFalse(indexed.contains("mods/$repository-"), "$repository must not be exported")
            Files.list(root.resolve("mods")).use { files ->
                assertFalse(files.anyMatch { it.fileName.toString().startsWith("$repository-") },
                    "$repository must not remain in the runtime mods directory")
            }
        }
        for (recipe in listOf("aqueous_copper_ii_sulfate", "copper_sheet_deposition")) {
            val relative = "kubejs/data/better_content/recipes/chemistry/electrical/$recipe.json"
            assertFalse(Files.exists(root.resolve(relative)), "retired Electrochemistry recipe: $recipe")
            assertFalse(indexed.contains(relative), "retired recipe must not be exported: $recipe")
        }
        for ((repository, id) in listOf(
            "better-abyssal-city" to "better_abyssal_city",
            "better-bee-swarms" to "better_bee_swarms",
            "better-compat-fixes" to "better_compat_fixes",
            "better-manufacturing" to "better_manufacturing",
            "better-nuclear-engineering" to "better_nuclear_engineering",
            "better-seasonal-daylight" to "better_seasonal_daylight",
            "better-seasonal-trees" to "better_seasonal_trees",
            "better-world-management" to "better_world_management"
        )) {
            val row = rows.getValue(repository)
            assertEquals(id, row.path("modId").asText())
            val relative = "mods/${row.path("artifact").asText()}"
            val entry = Regex("(?m)^file = \"${Regex.escape(relative)}\"\\r?\\nhash = \"([a-f0-9]{64})\"$").find(indexed)
            assertNotNull(entry, "indexed local-cache SHA-256 is required: $repository")
            // A Git clone contains metadata, not JAR bytes. Validate cached bytes when
            // present; the packager separately requires every selected JAR to exist.
            val cached = root.resolve(relative)
            if (Files.exists(cached)) {
                assertTrue(Files.isRegularFile(cached), repository)
                val sha = MessageDigest.getInstance("SHA-256").digest(Files.readAllBytes(cached))
                    .joinToString("") { "%02x".format(it) }
                assertEquals(entry!!.groupValues[1], sha, repository)
            }
        }
        assertFalse(rows.containsKey("dynamic-trees-dimension-compat"))
        assertFalse(Files.exists(root.resolve("mods/dynamic-trees-dimension-compat-0.1.1.jar")))
        assertFalse(Files.exists(root.resolve("mods/simpledaylengthextender.pw.toml")))
        val dependency = "mods/create-creating-space.pw.toml"
        val pin = Files.readString(root.resolve(dependency))
        assertTrue(pin.contains("13b2545ab6bda86d0851a4f8c127966dc1a3befb"))
        assertTrue(pin.contains("file-id = 8640738"))
        assertTrue(indexed.contains("file = \"$dependency\""))
        for (path in listOf("config/creatingspace-common.toml", "config/creatingspace-client.toml",
            "defaultconfigs/creatingspace-server.toml")) {
            assertFalse(Files.exists(root.resolve(path)), path)
        }
        val policy = jacksonObjectMapper().readTree(root.resolve("kubejs/config/crafting_policy.json").toFile()).path("namespaces")
        assertEquals("world", policy.path("better_abyssal_city").path("primary_role").asText())
        assertEquals("gameplay_system", policy.path("creatingspace").path("primary_role").asText())
        assertFalse(policy.has("better_spaceflight"))
        assertFalse(policy.has("better_electrochemistry"))
        assertFalse(policy.has("better_arena_trials"))
        val parser = jacksonObjectMapper()
        val plains = parser.readTree(root.resolve(
            "kubejs/data/creatingspace/worldgen/biome/moon_plains.json").toFile())
        assertEquals(listOf(listOf("creatingspace:moon/aluminum_ore", "creatingspace:moon/cobalt_ore",
            "creatingspace:moon/nickel_ore")), plains.path("features").map { step -> step.map { it.asText() } })
        fun route(ns: String, name: String) = parser.readTree(root.resolve(
            "kubejs/data/$ns/creatingspace/rocket_accessible_dimension/$name.json").toFile())
        val orbit = route("creatingspace", "earth_orbit").path("adjacentDimensions")
        val original = mapOf("minecraft:overworld" to 200, "creatingspace:moon_orbit" to 600,
            "creatingspace:mars_orbit" to 1000, "creatingspace:venus" to 2200)
        val peers = mapOf("twilightforest" to "twilight_forest", "better_abyssal_city" to "abyssal",
            "fallout_wastelands_" to "wastelands")
        assertEquals(original.size + peers.size, orbit.size())
        for ((id, cost) in original) assertEquals(cost, orbit.path(id).path("deltaV").asInt())
        for ((ns, name) in peers) {
            assertEquals(3000, orbit.path("$ns:$name").path("deltaV").asInt())
            val inbound = route(ns, name).path("adjacentDimensions")
            assertEquals(1, inbound.size())
            assertEquals(2000, inbound.path("creatingspace:earth_orbit").path("deltaV").asInt())
        }
    }
}
