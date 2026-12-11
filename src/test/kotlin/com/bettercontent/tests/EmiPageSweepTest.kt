package com.bettercontent.tests

import org.junit.jupiter.api.Assertions.*
import org.junit.jupiter.api.Test

class EmiPageSweepTest {
    @Test fun computesCoverageFromTheLiveGridIncludingSingleAndPartialPages() {
        for ((entries, capacity) in listOf(1 to 12, 4 to 2, 7 to 3, 977 to 4)) {
            val sweep = EmiPageSweep()
            for ((page, offset) in (0 until entries step capacity).withIndex()) {
                sweep.observe(page, entries, capacity, minOf(entries - offset, capacity))
                assertFalse(sweep.complete, "still need observed wrap")
            }
            sweep.observe(0, entries, capacity, minOf(entries, capacity))
            assertTrue(sweep.complete)
            assertEquals((entries + capacity - 1) / capacity, sweep.visited)
        }
    }

    @Test fun rejectsSkippedStuckEarlyWrapAndInconsistentFrames() {
        fun started() = EmiPageSweep().apply { observe(0, 5, 2, 2) }
        assertThrows(IllegalStateException::class.java) { started().observe(2, 5, 2, 1) }
        assertThrows(IllegalStateException::class.java) { started().observe(0, 5, 2, 2) }
        val mid = started().apply { observe(1, 5, 2, 2) }
        assertThrows(IllegalStateException::class.java) { mid.observe(1, 5, 2, 2) }
        assertThrows(IllegalStateException::class.java) { mid.observe(2, 5, 2, 2) } // partial last page
        assertThrows(IllegalStateException::class.java) { started().observe(1, 5, 2, 0) }
        assertThrows(IllegalStateException::class.java) { started().observe(1, 4, 2, 2) }
        assertThrows(IllegalStateException::class.java) { started().observe(1, 5, 3, 2) }
        assertThrows(IllegalStateException::class.java) { EmiPageSweep().observe(0, 0, 2, 0) }
        assertThrows(IllegalStateException::class.java) { EmiPageSweep().observe(0, 5, 0, 0) }
    }
}
