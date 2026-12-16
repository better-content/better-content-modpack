#!/usr/bin/env kotlin

import kotlin.system.exitProcess

// Kotlin's script cache can retain __FILE__ from a byte-identical copied checkout.
// The release runner supplies its owning checkout explicitly for exact-pair evidence.
val root = System.getenv("BC_PACK_TEST_ROOT")?.let { java.io.File(it).canonicalFile }
    ?: __FILE__.canonicalFile.parentFile

if (args.firstOrNull() == "start-stop-stress") {
    val usage = "usage: ./test.main.kts start-stop-stress --server ZIP [--world same|fresh] [--minutes N] [--timeout-minutes N]"
    val keys = mapOf("--server" to "stressServer", "--world" to "stressWorld", "--minutes" to "stressMinutes",
        "--timeout-minutes" to "stressTimeout")
    val options = args.drop(1).chunked(2)
    require(options.all { it.size == 2 && it[0] in keys } && options.distinctBy { it[0] }.size == options.size &&
        options.any { it[0] == "--server" }) { usage }
    val command = listOf(root.resolve("gradlew").absolutePath, "--no-daemon", "--max-workers=2", "startStopStress") +
        options.map { (k, v) -> "-P${keys.getValue(k)}=${if (k == "--server") java.io.File(v).canonicalPath else v}" }
    exitProcess(ProcessBuilder(listOf(root.resolve("pack-test-lock.main.kts").absolutePath, "run", "test", "start-stop-stress", "--") + command)
        .directory(root).inheritIO().start().waitFor())
}

fun usage(): Nothing {
    System.err.println("usage: ./test.main.kts industrial-heat [--client ZIP --server ZIP]\n       ./test.main.kts emi-pages [--client ZIP --server ZIP]\n       ./test.main.kts dimension-fonts [--client ZIP --server ZIP]\n       ./test.main.kts smoke [--client ZIP --server ZIP] [--diagnose-from FAILED_RUN_JSON]\n       ./test.main.kts overworld-tele-soak [--client ZIP --server ZIP]\n       ./test.main.kts tele-soak [--client ZIP --server ZIP] [--diagnose-from FAILED_RUN_JSON]")
    exitProcess(2)
}
val tier = args.firstOrNull()?.takeIf { it in setOf("smoke", "overworld-tele-soak", "tele-soak", "dimension-fonts", "emi-pages", "industrial-heat") } ?: usage()
val options = linkedMapOf<String, String>()
var index = 1
while (index < args.size) {
    val option = args[index]
    if (option !in setOf("--client", "--server", "--diagnose-from") || option in options || index + 1 >= args.size) usage()
    options[option] = args[index + 1]
    index += 2
}
if (("--client" in options) != ("--server" in options)) usage()
if (tier !in setOf("smoke", "tele-soak") && "--diagnose-from" in options) usage()
if (options.values.any { it.isBlank() }) usage()
// Standing full-pack EULA/world approval is recorded in AGENTS.md; no per-run grant is needed.
val command = mutableListOf(root.resolve("gradlew").absolutePath, "--no-daemon", "--max-workers=2", "packSession",
    "-PsessionTier=$tier", "-PsessionMinutes=0")
options["--client"]?.let { command += "-PsessionClient=${java.io.File(it).canonicalPath}" }
options["--server"]?.let { command += "-PsessionServer=${java.io.File(it).canonicalPath}" }
options["--diagnose-from"]?.let { command += "-PsessionDiagnoseFrom=${java.io.File(it).canonicalPath}" }
// The lock wrapper validates inherited tokens as well as acquiring fresh locks.
val status = ProcessBuilder(listOf(root.resolve("pack-test-lock.main.kts").absolutePath, "run", "test", tier, "--") + command)
    .directory(root).inheritIO().start().waitFor()
exitProcess(status)
