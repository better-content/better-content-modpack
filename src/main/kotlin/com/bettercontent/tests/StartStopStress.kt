package com.bettercontent.tests

import com.fasterxml.jackson.module.kotlin.jacksonObjectMapper
import java.nio.file.Files
import java.nio.file.Path
import java.nio.file.StandardOpenOption
import java.time.Duration
import java.time.Instant
import java.util.Properties
import kotlin.io.path.*

private fun prepareServer(zip: Path, directory: Path): Path {
    ZipContracts.extract(zip, directory)
    val server = directory.resolve(ZipContracts.soleTopLevelDirectory(zip))
    require(!server.resolve("world").exists()) { "packaged world is not a disposable test input" }
    for (name in listOf("run.sh", "run-forge.sh", "better-world-management-server.sh")) {
        val file = server.resolve(name)
        if (file.exists()) check(file.toFile().setExecutable(true)) { "cannot enable $file" }
    }
    val path = server.resolve("server.properties")
    val props = Properties().apply { Files.newInputStream(path).use(::load) }
    props.putAll(mapOf("server-ip" to "127.0.0.1", "server-port" to freePort().toString(), "level-name" to "world",
        "online-mode" to "false", "enable-rcon" to "false", "enable-query" to "false"))
    Files.newOutputStream(path).use { props.store(it, "Disposable restart stress server") }
    server.resolve("eula.txt").writeText("eula=true\n")
    return server
}

private fun awaitPlayable(server: ManagedProcess, supervised: Boolean, timeout: Duration) {
    val done = Regex("Done \\([0-9.]+s\\)!.*For help")
    var finalLaunch = !supervised
    var offset = 0L
    var partial = ""
    server.waitUntil(timeout, "playable server startup") {
        val slice = readLogFrom(server.log, offset)
        offset = slice.nextOffset
        val lines = (partial + slice.text).split('\n')
        partial = lines.last()
        lines.dropLast(1).any { line ->
            check(!line.contains("Failed to start the minecraft server")) { "startup failed: ${server.log}" }
            if (line.contains("launching current world under lifecycle supervision")) finalLaunch = true
            finalLaunch && done.containsMatchIn(line)
        }
    }
}

// Keep only one console request outstanding. A slow or unhealthy sample breaks the streak.
private fun awaitHealthyTicks(server: ManagedProcess, timeout: Duration, report: (Double) -> Unit) {
    var offset: Long? = null
    var lastSample: Long? = null
    var healthySince: Long? = null
    server.waitUntil(timeout, "sustained healthy Forge TPS") {
        val now = System.nanoTime()
        val pending = offset
        if (pending == null) {
            if (lastSample?.let { now - it >= Duration.ofSeconds(1).toNanos() } != false) {
                offset = Files.size(server.log)
                server.send("forge tps")
            }
            return@waitUntil false
        }
        val tps = runCatching { TeleSoakProbes.overallTps(readLogFrom(server.log, pending).text) }.getOrNull()
            ?: return@waitUntil false
        if (lastSample?.let { now - it > Duration.ofSeconds(5).toNanos() } == true) healthySince = null
        lastSample = now
        offset = null
        healthySince = if (tps >= 19.0) healthySince ?: now else null
        report(tps)
        healthySince?.let { now - it >= Duration.ofSeconds(30).toNanos() } == true
    }
}

private fun awaitReleased(process: ManagedProcess, lock: Path, timeout: Duration) {
    val started = System.nanoTime()
    while (true) {
        val live = process.trackedPids.any { pid -> ProcessHandle.of(pid).map { it.isAlive }.orElse(false) }
        if (!live && java.nio.channels.FileChannel.open(lock, StandardOpenOption.WRITE).use { channel ->
                channel.tryLock()?.use { true } ?: false
            }) return
        check(System.nanoTime() - started < timeout.toNanos()) { "server processes or world lock not released: $lock" }
        Thread.sleep(250)
    }
}

fun main(args: Array<String>) {
    require(!System.getenv("BC_PACK_TEST_LOCK_TOKEN").isNullOrBlank()) { "use ./test.main.kts start-stop-stress" }
    val zip = Path.of(args[1]).toRealPath()
    require(zip.isRegularFile()) { "expected packaged server ZIP" }
    val mode = args[2].also { require(it in setOf("same", "fresh")) { "--world must be same or fresh" } }
    val minutes = args[3].toInt().also { require(it > 0) { "--minutes must be positive" } }
    val timeout = Duration.ofMinutes(args[4].toInt().also { require(it > 0) { "--timeout-minutes must be positive" } }.toLong())
    val budget = Duration.ofMinutes(minutes.toLong()).toNanos()
    val parent = Path.of(args[0], "generated/test-evidence").createDirectories()
    val run = Files.createTempDirectory(parent, "start-stop-stress-")
    println("Stress evidence: $run")
    val mapper = jacksonObjectMapper()
    var cycle = 0
    fun event(type: String, vararg details: Pair<String, Any?>) {
        val record = mapOf("time" to Instant.now().toString(), "cycle" to cycle, "type" to type) + details
        Files.writeString(run.resolve("events.jsonl"), mapper.writeValueAsString(record) + "\n",
            StandardOpenOption.CREATE, StandardOpenOption.APPEND)
    }
    try {
        val digest = Hashes.sha256(zip)
        event("started", "server" to zip.toString(), "sha256" to digest, "world_mode" to mode, "minutes" to minutes,
            "phase_timeout_minutes" to timeout.toMinutes())
        val start = System.nanoTime()
        lateinit var server: Path
        var savedHash: String? = null
        do {
            cycle++
            val directory = Files.createDirectory(run.resolve("cycle-$cycle"))
            if (cycle == 1 || mode == "fresh") server = prepareServer(zip, directory.resolve("fixture"))
            val save = server.resolve("world/level.dat")
            if (cycle > 1 && mode == "same") check(Hashes.sha256(save) == savedHash) { "saved world changed between boots" }
            val log = directory.resolve("server.log")
            event("starting", "server_root" to server.toString())
            ManagedProcess("server", listOf("./run.sh", "nogui"), server, log).use { process ->
                awaitPlayable(process, server.resolve("better-world-management-server.sh").isRegularFile(), timeout)
                event("startup_marker", "pid" to process.pid)
                val beforeList = Files.size(log)
                process.send("list") // Console equivalent of /list; no player or client needed.
                val listReply = Regex("""There are \d+ of a max of \d+ players online:""")
                process.waitUntil(timeout, "fresh list command reply") {
                    listReply.containsMatchIn(readLogFrom(log, beforeList).text)
                }
                event("ready", "command" to "list", "pid" to process.pid)
                awaitHealthyTicks(process, timeout) { tps -> event("overall_tps", "tps" to tps) }
                event("settled")
                stopAndSaveServer(process, log, timeout)
                awaitReleased(process, save.resolveSibling("session.lock"), timeout)
            }
            validateWorldSave(save)
            savedHash = Hashes.sha256(save)
            event("stopped_and_saved", "level_dat_sha256" to savedHash)
            event("cycle_complete")
        } while (System.nanoTime() - start < budget)
        check(Hashes.sha256(zip) == digest) { "input ZIP changed during stress run" }
        event("passed")
    } catch (failure: Throwable) {
        event("failed", "error" to failure.stackTraceToString())
        throw failure
    }
}
