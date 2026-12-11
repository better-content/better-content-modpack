// Exercise the shipping LootJS callback: Sky Stone is not an extra drop and
// the exception must not exempt the whole meteor table from progression policy.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const root = path.join(__dirname, '..')
const rules = []
const builder = matches => ({
  removeLoot: id => rules.push({ id, matches }),
  apply: () => {}, // separate potion delivery predicate
})
vm.runInNewContext(fs.readFileSync(path.join(root, 'kubejs/server_scripts/policy/global_loot_progression.js'), 'utf8'), {
  Java: { loadClass: () => ({ ITEM: { keySet: () => ({ iterator: () => ({ hasNext: () => false }) }) } }) },
  JsonIO: { read: p => JSON.parse(fs.readFileSync(path.join(root, p))) },
  Item: { exists: () => true },
  LootJS: { modifiers: callback => callback({
    addLootTableModifier: pattern => builder(table => pattern.test(table)),
    addLootTypeModifier: () => builder(() => false),
  }) },
})
const sky = 'ae2:sky_stone_block', own = 'ae2:blocks/sky_stone_block'
const removes = (table, id) => rules.some(rule => rule.id === id && rule.matches(table))
assert.equal(removes(own, sky), false)
assert.equal(removes(own, 'ae2:certus_quartz_crystal'), true)
for (const table of ['ae2:blocks/quartz_cluster', 'ae2:blocks/sky_stone_block_other', 'minecraft:chests/simple_dungeon']) {
  assert.equal(removes(table, sky), true, table)
  assert.equal(removes(table, 'ae2:certus_quartz_crystal'), true, table)
}
assert.equal(removes('minecraft:empty', sky), false)
console.log('Sky Stone table exception and Certus/chest controls passed')
