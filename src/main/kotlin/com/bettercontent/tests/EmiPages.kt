package com.bettercontent.tests

import java.nio.file.Files
import java.nio.file.Path
import java.time.Duration

internal interface EmiPagesDriver {
    fun testEmiPages()
}

/** Judge only observed post-render frames. A repeated page is not an end-of-list detector. */
internal class EmiPageSweep {
    var visited = 0
        private set
    var complete = false
        private set
    private var entries = 0
    private var capacity = 0

    fun observe(page: Int, stacks: Int, slots: Int, visible: Int) {
        check(!complete) { "extra EMI frame after wrap" }
        if (visited == 0) {
            check(stacks > 0 && slots > 0) { "empty EMI roster or layout: $stacks entries, $slots cells" }
            entries = stacks
            capacity = slots
        }
        check(stacks == entries && slots == capacity) { "EMI roster size or page capacity changed during sweep" }
        val pages = 1 + (entries - 1) / capacity
        val expected = if (visited == pages) 0 else visited
        check(page == expected) { "expected EMI page $expected (zero-based), saw $page after visiting $visited/$pages" }
        val expectedVisible = minOf(capacity, entries - page * capacity)
        check(visible == expectedVisible) { "EMI page $page contains $visible entries; expected $expectedVisible" }
        if (visited == pages) complete = true else visited++
    }
}

internal fun awaitEmiPageSweep(log: Path, client: ManagedProcess, evidence: SessionEvidence, ensureConnected: () -> Unit) {
    val sweep = EmiPageSweep()
    val record = Regex("emi_page_sweep\\.js#\\d+: BC_EMI_(PAGE|WRAP|FAIL) (.*)$")
    var offset = 0L
    var partial = ""
    while (!sweep.complete) {
        val before = sweep.visited
        client.waitUntil(if (before == 0) Duration.ofMinutes(3) else Duration.ofSeconds(60),
            "EMI index frame after $before visited pages; see $log") {
            ensureConnected()
            if (!Files.isRegularFile(log)) return@waitUntil false
            val slice = readLogFrom(log, offset)
            offset = slice.nextOffset
            val lines = (partial + slice.text).split('\n')
            partial = lines.last()
            for (line in lines.dropLast(1)) {
                val match = record.find(line.trimEnd()) ?: continue
                val (kind, message) = match.destructured
                check(kind != "FAIL") { "EMI scroll probe failed: $message" }
                val row = message.split(' ').map(String::toInt)
                check(row.size == 4) { "malformed EMI frame: $message" }
                val (page, stacks, slots, visible) = row
                evidence.event("emi_index_frame", mapOf("page_zero_based" to page, "index_entries" to stacks,
                    "cells_per_page" to slots, "page_entries" to visible))
                sweep.observe(page, stacks, slots, visible)
                check(sweep.complete == (kind == "WRAP")) { "missing or unexpected EMI scroll-wrap receipt" }
            }
            sweep.complete || sweep.visited > before
        }
    }
    evidence.event("emi_index_swept", mapOf("pages_visited" to sweep.visited))
}
