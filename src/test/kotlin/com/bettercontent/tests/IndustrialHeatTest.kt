package com.bettercontent.tests

import com.fasterxml.jackson.module.kotlin.jacksonObjectMapper
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.Test

/** Validator controls only; these are not Minecraft results. */
class IndustrialHeatTest {
    private val mapper = jacksonObjectMapper()

    @Test fun populationCannotBeEmptyDuplicateOrSilentlyLoseAnIntegration() {
        val roster = HeatContract.expected("qualify").map { mapOf("id" to it) }
        assertEquals(23, roster.size)
        HeatContract.verifyRoster("qualify", mapper.valueToTree(roster))
        for (bad in listOf(emptyList(), roster.drop(1), roster + roster.first(), roster.reversed(),
            roster.dropLast(1) + mapOf("id" to "restart"))) {
            assertThrows(IllegalArgumentException::class.java) { HeatContract.verifyRoster("qualify",mapper.valueToTree(bad)) }
        }
    }

    @Test fun greenStatusCannotHideTheKnownCeilingLossOrAMissingControl() {
        val good = """{"id":"grid_ceiling","start":20,"end":24,"status":"passed","samples":[
            {"tick":4,"label":"linear","beforeC":1100,"expectedC":1096.0733,"afterC":1096.0733,"debit":1},
            {"tick":4,"label":"saturated","beforeC":1300,"expectedC":1296.0733,"afterC":1296.0733,"debit":1}]}"""
        HeatContract.verifyCase(mapper.readTree(good))
        for (bad in listOf(good.replace("\"afterC\":1296", "\"afterC\":1196"), good.replace("linear","saturated"),
            good.replace("passed","failed"), good.replace("\"debit\":1","\"debit\":0"), good.replace("24,", "23,"))) {
            assertThrows(IllegalArgumentException::class.java) { HeatContract.verifyCase(mapper.readTree(bad)) }
        }
    }

    @Test fun aMovingSourceAndPipeWithAnUnchangedSinkCannotPass() {
        val samples = (8..48).flatMap { tick -> listOf("connected", "cut").map { label ->
            val moved = tick > 8 && label == "connected"
            mapOf("tick" to tick,"label" to label,"coilHeat" to if (moved) 200 else 300,
                "pnK" to 295,"east" to if (moved) 180 else 100,"link" to if (label=="cut") "air" else 150)
        } }
        val row = mapOf("id" to "grid_to_pneu","start" to 100,"end" to 148,"samples" to samples,"status" to "passed")
        assertThrows(IllegalArgumentException::class.java) { HeatContract.verifyCase(mapper.valueToTree(row)) }
    }

    @Test fun snapshotMustMatchAllMachinesAndContainRealNumbers() {
        val snapshot = """{"boiler":213.25,"transfer":0.75,"envelope":0.75,"cooler":75,"water":500,"firebox":400,"coal":3}"""
        HeatContract.verifyState(mapper.readTree(snapshot))
        for (bad in listOf(snapshot.replace("500", "0"),snapshot.replace("500", "\"500\""),snapshot.replace("0.75", "1"),"{}")) {
            assertThrows(IllegalArgumentException::class.java) { HeatContract.verifyState(mapper.readTree(bad)) }
        }
    }

    private class Driver(private val fail: String? = null) : SessionDriver, HeatDriver {
        val calls = mutableListOf<String>()
        private fun record(name:String) { calls += name; check(name != fail) }
        override fun startServer() = record("start")
        override fun awaitServerReady() = record("ready")
        override fun connectClient() = record("connect")
        override fun awaitClientJoined() = record("joined")
        override fun heartbeat() = record("heartbeat")
        override fun ensureConnected() = record("connected")
        override fun disconnectClient() = record("disconnect")
        override fun saveAndStopServer() = record("save")
        override fun validate() = record("validate")
        override fun testHeat(phase:String) = record(phase)
        override fun reopenSavedHeatFixture() = record("reopen")
        override fun requireHeatPassed() = record("gate")
    }

    @Test fun restartRequiresCompleteFirstSaveAndFreshJoin() {
        val request = SessionRequest(SessionTier.INDUSTRIAL_HEAT)
        val good = Driver()
        runLifecycle(request,good)
        fun boot(phase:String) = listOf("start","ready","connect","joined","heartbeat",phase,"disconnect","save","validate")
        assertEquals(boot("qualify") + "reopen" + boot("restore") + "gate", good.calls)
        for (failure in listOf("save","validate","restore","gate")) {
            val bad = Driver(failure)
            assertThrows(IllegalStateException::class.java) { runLifecycle(request,bad) }
            if (failure == "save" || failure == "validate") assertFalse("reopen" in bad.calls)
        }
    }
}
