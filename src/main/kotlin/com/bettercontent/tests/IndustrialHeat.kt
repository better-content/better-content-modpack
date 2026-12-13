package com.bettercontent.tests

import com.fasterxml.jackson.databind.JsonNode
import com.fasterxml.jackson.databind.node.ObjectNode
import com.fasterxml.jackson.module.kotlin.jacksonObjectMapper
import java.nio.file.Files
import java.nio.file.Path
import java.nio.file.StandardCopyOption.ATOMIC_MOVE
import java.time.Duration
import java.util.UUID
import kotlin.io.path.writeText

internal interface HeatDriver {
    fun testHeat(phase: String)
    fun reopenSavedHeatFixture()
    fun requireHeatPassed()
}

/** Independent population, controls, minimum observation windows and cross-process state. */
internal object HeatContract {
    val mods = setOf("bc_heat_fixture", "better_industrial_heat", "better_manufacturing", "tconstruct", "create",
        "powergrid", "pneumaticcraft", "cold_sweat", "weather2", "ae2", "farmersdelight", "ubesdelight", "hexerei",
        "curios", "sophisticatedbackpacks", "better_drinking_water", "better_spicy_farmers", "kaleidoscope_cookery")
    private val state = mapOf("transfer" to .75, "envelope" to .75, "boiler" to 213.25, "cooler" to 75.0,
        "water" to 500.0, "firebox" to 400.0, "coal" to 3.0)
    private val cases = linkedMapOf(
        "grid_to_pneu" to (48 to "connected cut"), "pneu_to_grid" to (48 to "connected cut"),
        "pneu_balance" to (13 to "out in"), "grid_ceiling" to (4 to "linear saturated"), "grid_removal" to (4 to "removed live"),
        "rated_branch" to (15 to "rated connected cut"), "create_boiler" to (500 to "rated connected cut disconnected"),
        "boiler_face" to (12 to "faces"), "coolant_open" to (4 to "rated before converted collected"),
        "coolant_blocked" to (4 to "rated before converted blocked collected"), "ae2_finite_fixture" to (100 to "open backpressure"),
        "thermal_storage" to (100 to "cold cut hot"), "hexerei_drying" to (0 to "fresh stale"),
        "farmers_pot" to (0 to "raw dried"), "ubes_mat" to (0 to "raw dried"),
        "water_cup_handoff" to (0 to "paid unpaid"), "spice_placed_bite" to (0 to "older younger"),
        "curios_carried" to (200 to "seed settled"), "weather_ambient" to (100 to "before round"),
        "player_hot" to (360 to "baseline connected cut"), "player_cold" to (360 to "baseline connected cut"),
        "body_episodes" to (150 to "body transition"),
        "chunk_reload" to (88 to "rated before unloaded reconnect after"), "restart" to (28 to "reconnect after"))
    val ids get() = cases.keys
    fun expected(phase: String) = when (phase) {
        "qualify" -> ids - "restart"
        "restore" -> setOf("restart")
        else -> error("unexpected phase $phase")
    }
    fun verifyState(node: JsonNode) {
        require(node.isObject && node.size() == state.size && state.all { (key, value) ->
            node.path(key).isNumber && node.path(key).doubleValue() == value
        }) { "Unexpected machine snapshot: $node" }
    }
    fun verifyRoster(phase: String, rows: JsonNode) {
        require(rows.isArray && rows.map { it.path("id").asText() } == expected(phase).toList()) {
            "missing, duplicate or reordered heat cases: ${rows.map { it.path("id").asText() }}"
        }
    }
    private fun JsonNode.measure(name: String): Double {
        val n = path(name)
        require(n.isNumber && n.doubleValue().isFinite()) { "missing or invalid $name" }
        return n.doubleValue()
    }
    fun verifyCase(row: JsonNode) {
        val id = row.path("id").asText()
        val (minimum, labels) = cases.getValue(id)
        require(row.path("status").asText() == "passed" && !row.has("error")) { "$id: ${row.path("error")}" }
        val samples = row.path("samples")
        val elapsed = row.path("end").asLong() - row.path("start").asLong()
        require(row.path("start").isIntegralNumber && row.path("end").isIntegralNumber && elapsed >= minimum &&
            samples.isArray && samples.all { it.path("tick").isIntegralNumber && it.path("tick").asLong() in 0..elapsed && it.size() > 2 } &&
            samples.last().path("tick").asLong() == elapsed &&
            samples.map { it.path("label").asText() }.toSet() == labels.split(' ').toSet()) { "$id missing control or tick evidence" }
        // Recheck the highest-risk ledgers from the raw measurements, independent of the fixture's verdict.
        when (id) {
            "grid_ceiling" -> for (s in samples) {
                require(s.measure("debit") == 1.0 && kotlin.math.abs(s.measure("afterC") - s.measure("expectedC")) <= .002 &&
                    s.measure("beforeC") > s.measure("afterC")) { "nonlinear extraction: $s" }
            }
            "grid_removal" -> for (s in samples) {
                val live = s.path("label").asText() == "live"
                val amount = if (live) 1.0 else 0.0
                require(s.measure("accepted") == amount && s.measure("extracted") == amount &&
                    (live || (s.measure("afterReplacement") == 0.0 && s.measure("replacementDelta") == 0.0)))
            }
            "pneu_balance" -> for (s in samples) {
                val sign = if (s.path("label").asText() == "out") 1 else -1
                val debit = s.measure("cutHeat") - s.measure("liveHeat")
                val credit = (s.measure("liveK") - s.measure("cutK")) * s.measure("capacity")
                require(sign * debit > .01 && sign * credit > .01 && kotlin.math.abs(debit - credit) <= .02)
            }
            "grid_to_pneu", "pneu_to_grid" -> {
                val sign = if (id == "grid_to_pneu") 1 else -1
                val pairs = samples.chunked(2)
                require(pairs.size == 41 && pairs.all { it.size == 2 })
                pairs.forEachIndexed { i, pair ->
                    require(pair.map { it.path("label").asText() } == listOf("connected", "cut") &&
                        pair.all { it.measure("tick") == i + 8.0 } && pair[1].path("link").asText() == "air")
                    pair[0].measure("link")
                }
                fun delta(pair: List<JsonNode>, key: String) = pair[0].measure(key) - pair[1].measure(key)
                for ((key, direction) in mapOf("coilHeat" to -sign, "pnK" to sign, "east" to sign)) {
                    require(kotlin.math.abs(delta(pairs.first(), key)) < .001 && pairs.any { direction * delta(it, key) > .1 })
                }
            }
        }
        if (id == "chunk_reload" || id == "restart") {
            require(samples.map { it.path("label").asText() } == labels.split(' '))
            if (id == "chunk_reload") {
                verifyState(samples[1].path("state"))
                require(samples[2].path("resident").isBoolean && !samples[2].path("resident").asBoolean())
            }
            val before = samples[samples.size()-2]
            val after = samples.last()
            require(before.measure("source") == 280.0 && before.measure("sink") == 100.0 &&
                after.measure("source") < 280 && after.measure("sink") > 100 &&
                kotlin.math.abs(after.measure("source") + after.measure("pipe") + after.measure("sink") - 480.0) < .02)
            verifyState(after.path("state"))
        }
    }
}

internal class HeatSession(private val evidence: SessionEvidence) {
    private val mapper = jacksonObjectMapper()
    private val dir = evidence.directory
    val peerRoot: Path = evidence.fixture.resolve("heat-peer")
    val peerLog: Path = dir.resolve("peer.log")
    private val results = HeatContract.ids.associateWith { "untested" }.toMutableMap()
    private val clientReceipts = mutableSetOf<String>()
    private lateinit var fixtureHash: String
    private lateinit var mods: JsonNode

    fun install(server: Path, client: Path) {
        val forge = evidence.root.resolve("test-support/forge")
        Commands.run(listOf("./gradlew", "--offline", "--no-daemon", "--max-workers=2", "-PheatApiDir=${server.resolve("mods")}",
            "reobfHeatFixtureJar"), forge, dir.resolve("fixture-build.log"))
        val jar = Files.copy(forge.resolve("build/reobfHeatFixtureJar/output.jar"), dir.resolve("heat-fixture.jar"))
        java.util.jar.JarFile(jar.toFile()).use { archive ->
            require(archive.manifest.mainAttributes.getValue("MixinConfigs") == null &&
                archive.getEntry("META-INF/mods.toml") != null && archive.getEntry("pack.mcmeta") != null &&
                archive.getEntry("com/bettercontent/heattest/HeatFixture.class") != null &&
                archive.getEntry("com/bettercontent/heattest/HeatClient.class") != null &&
                archive.entries().asSequence().none { it.name.endsWith(".class") && !it.name.startsWith("com/bettercontent/heattest/") }) {
                "heat fixture is incomplete or picked up unrelated support classes/mixins"
            }
        }
        fixtureHash = Hashes.sha256(jar)
        for (root in listOf(client,server)) {
            // Same fail-closed classification as the pack's other nonshipping Forge fixture.
            val policy = root.resolve("kubejs/config/crafting_policy.json")
            require(Files.isRegularFile(policy, java.nio.file.LinkOption.NOFOLLOW_LINKS) && Files.size(policy) in 1..1_048_576)
            val before = Hashes.sha256(policy)
            val contract = mapper.readTree(policy.toFile())
            require(contract.path("schema").asText() == "bc.crafting_policy.v1")
            val namespaces = contract.path("namespaces") as ObjectNode
            require(!namespaces.has("bc_heat_fixture")) { "candidate already contains heat instrumentation" }
            namespaces.putObject("bc_heat_fixture").put("primary_role", "infrastructure").put("support_state", "not_applicable")
            policy.writeText(mapper.writerWithDefaultPrettyPrinter().writeValueAsString(contract) + "\n")
            evidence.event("heat_fixture_policy", mapOf("side" to if (root == server) "server" else "client",
                "candidate_policy_sha256" to before, "fixture_policy_sha256" to Hashes.sha256(policy)))
            Files.copy(jar,root.resolve("mods/bc-heat-fixture.jar"))
        }
        // Copy only the fresh, already materialized client before either process can modify it.
        Files.walk(client).use { paths -> paths.forEach { source ->
            require(!Files.isSymbolicLink(source)) { "unsafe client path $source" }
            Files.copy(source, peerRoot.resolve(client.relativize(source)))
        } }
        evidence.event("heat_fixture_installed", mapOf("sha256" to fixtureHash, "seed" to 424242,
            "config_sha256" to Hashes.sha256(server.resolve("config/better_industrial_heat-common.toml")),
            "expected" to HeatContract.ids, "profiles" to listOf("qualify","restore")))
        summary()
    }

    private fun summary() = mapper.writerWithDefaultPrettyPrinter().writeValue(dir.resolve("heat-results.json").toFile(),
        mapOf("cases" to results,"client_receipts" to clientReceipts))

    fun observe(phase: String, server: ManagedProcess, serverRoot: Path, client: Path, checkConnection: () -> Unit) {
        val report = serverRoot.resolve("heat-$phase.json")
        val clients = mapOf("SmokeClient" to client,"HeatPeer" to peerRoot)
        for (root in clients.values + listOf(serverRoot)) {
            require(Hashes.sha256(root.resolve("mods/bc-heat-fixture.jar")) == fixtureHash)
        }
        require(!Files.exists(report)) { "stale heat report" }
        server.send("bc_heat $phase")
        server.waitUntil(Duration.ofMinutes(12),"$phase heat report") {
            checkConnection(); Files.isRegularFile(report)
        }
        val data = mapper.readTree(Files.copy(report,dir.resolve(report.fileName)).toFile())
        require(data.path("phase").asText() == phase && data.path("seed").asLong() == 424242L)
        val loaded = data.path("mods")
        require(HeatContract.mods.all { loaded.path(it).asText().isNotBlank() }) { "missing mods: ${HeatContract.mods.filterNot(loaded::has)}" }
        if (phase == "qualify") mods = loaded else require(mods == loaded) { "mod roster changed on restart" }
        val rows = data.path("cases")
        HeatContract.verifyRoster(phase, rows)
        val reportHash = Hashes.sha256(report)
        val projection = serverRoot.resolve("kubejs/config/world_axioms_runtime.json")
        val hearth = Files.isRegularFile(projection) && mapper.readTree(projection.toFile()).path("selected").any {
            it.asText() == "captive_hearth"
        }
        for (row in rows) {
            val id = row.path("id").asText()
            val error = runCatching {
                HeatContract.verifyCase(row)
                if (id == "create_boiler") {
                    val craft = row.path("samples").any { it.path("recipe").asText() == "kubejs:world_axioms/captive_hearth/firebox" }
                    require(hearth == craft) { "firebox recipe disagrees with active captive_hearth projection" }
                    evidence.event("heat_firebox_source", mapOf("captive_hearth" to hearth, "rated_craft" to craft))
                }
            }.exceptionOrNull()
            results[id] = if (error == null) "passed" else "failed"
            evidence.event("heat_case", mapOf("id" to id,"status" to results[id], "reason" to error?.message,
                "samples" to row.path("samples").size(), "report_sha256" to reportHash))
        }
        summary()
        if (results[if (phase=="qualify") "chunk_reload" else "restart"] != "passed") return
        for ((name, root) in clients) {
            val nonce = UUID.randomUUID().toString()
            val trigger = root.resolve("heat-request.txt")
            val response = root.resolve("heat-client.json")
            require(!Files.exists(trigger) && !Files.exists(response))
            val temp = root.resolve("heat-request.tmp")
            temp.writeText(nonce)
            Files.move(temp,trigger,ATOMIC_MOVE)
            server.waitUntil(Duration.ofSeconds(90),"$name heat client state") { checkConnection(); Files.isRegularFile(response) }
            val node = mapper.readTree(Files.move(response,dir.resolve("$phase-$name.json")).toFile())
            Files.delete(trigger)
            require(node.path("nonce").asText()==nonce && node.path("name").asText()==name)
            HeatContract.verifyState(node.path("state"))
            clientReceipts.add("$phase:$name")
            evidence.event("heat_client_snapshot",mapOf("phase" to phase,"player" to name,"state" to node.path("state")))
            summary()
        }
    }

    fun requireRestartFixture() {
        check(results["chunk_reload"] == "passed" && clientReceipts.size == 2) {
            "No verified saved state for restart; inspect heat-results.json and heat-qualify.json"
        }
    }

    fun requirePassed() {
        val missing = results.filterValues { it != "passed" }
        check(missing.isEmpty() && clientReceipts.size == 4) { "heat cases: $missing; client receipts: $clientReceipts" }
    }
}
