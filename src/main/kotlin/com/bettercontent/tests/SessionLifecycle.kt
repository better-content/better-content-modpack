package com.bettercontent.tests

import java.time.Duration

enum class SessionTier(val selector: String) {
    SMOKE("smoke"), OVERWORLD_TELE_SOAK("overworld-tele-soak"), TELE_SOAK("tele-soak"), DIMENSION_FONTS("dimension-fonts"), EMI_PAGES("emi-pages"), INDUSTRIAL_HEAT("industrial-heat");

    val isTeleSoak: Boolean get() = this == OVERWORLD_TELE_SOAK || this == TELE_SOAK
}

data class SessionRequest(val tier: SessionTier, val minutes: Long = 0) {
    init {
        require(minutes == 0L) { "runtime tiers have fixed durations; --minutes is unsupported" }
    }
    val connectedDuration: Duration get() = if (tier == SessionTier.OVERWORLD_TELE_SOAK) Duration.ofHours(1) else Duration.ZERO
}

interface SessionDriver {
    fun startServer()
    fun awaitServerReady()
    fun connectClient()
    fun awaitClientJoined()
    /** Must verify current server membership AND fresh receipt in the real client, not a stale log marker. */
    fun heartbeat()
    fun ensureConnected()
    fun disconnectClient()
    fun saveAndStopServer()
    fun validate()
}

interface SessionClock {
    fun nanos(): Long
    fun sleep(duration: Duration)
}

object MonotonicSessionClock : SessionClock {
    override fun nanos(): Long = System.nanoTime()
    override fun sleep(duration: Duration) = Thread.sleep(duration.toMillis())
}

/** Ordinary campaigns have one lifecycle; heat explicitly verifies a second boot of its saved fixture. */
internal fun runLifecycle(request: SessionRequest, driver: SessionDriver, clock: SessionClock = MonotonicSessionClock,
    replay: DiagnosticReplay? = null) {
    if (request.tier == SessionTier.INDUSTRIAL_HEAT) {
        val heat = driver as? HeatDriver ?: error("Heat requires the instrumented two-client driver")
        for (phase in listOf("qualify", "restore")) {
            if (phase == "restore") heat.reopenSavedHeatFixture()
            driver.startServer()
            driver.awaitServerReady()
            driver.connectClient()
            driver.awaitClientJoined()
            driver.heartbeat()
            heat.testHeat(phase)
            driver.disconnectClient()
            driver.saveAndStopServer()
            driver.validate()
        }
        heat.requireHeatPassed()
        return
    }
    driver.startServer()
    driver.awaitServerReady()
    driver.connectClient()
    driver.awaitClientJoined()
    driver.heartbeat()
    when (request.tier) {
        SessionTier.INDUSTRIAL_HEAT -> error("heat lifecycle handled above")
        SessionTier.EMI_PAGES -> (driver as? EmiPagesDriver ?: error("EMI sweep requires a real client")).testEmiPages()
        SessionTier.DIMENSION_FONTS -> (driver as? DimensionFontDriver ?: error("Font suite requires a real-client Font driver")).testDimensionFonts()
        SessionTier.TELE_SOAK, SessionTier.OVERWORLD_TELE_SOAK -> runTeleSoak(
            driver as? TeleSoakDriver ?: error("Tele Soak requires an instrumented real-client driver"),
            clock, replay, overworldOnly = request.tier == SessionTier.OVERWORLD_TELE_SOAK)
        SessionTier.SMOKE -> driver.ensureConnected()
    }
    driver.disconnectClient()
    driver.saveAndStopServer()
    driver.validate()
}
