// Run the shipped hover compiler with every optional integration enabled.
// The client normally logs and skips invalid rows instead of failing startup.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')

const read = file => fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8')
const lines = new Map()
const warnings = []
const script = 'kubejs/client_scripts/guidance/10_hover_annotations.js'
vm.runInNewContext(read(script), {
    JsonIO: { read: file => JSON.parse(read(file)) },
    Platform: { isLoaded: () => true },
    Text: { gray: String, red: String },
    console: { warn: warning => warnings.push(warning), info: console.info },
    ItemEvents: { tooltip: register => register({
        add(target, text) {
            if (!lines.has(target)) lines.set(target, [])
            lines.get(target).push(text)
        }
    }) }
}, { filename: script })
assert.deepEqual(warnings, [])
const { annotations } = JSON.parse(read('kubejs/config/hover_annotations.json'))
for (const row of annotations) {
    const { item, items, tag } = row.selector
    for (const target of items || [item || '#' + tag]) {
        for (const line of row.lines) {
            assert.ok(lines.get(target)?.includes(line), `Missing hover line for ${target}: ${line}`)
        }
    }
}
assert.ok(lines.has('create:brass_ingot'), 'Missing molten brass guidance')
