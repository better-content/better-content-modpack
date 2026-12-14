// Audit-only. Ask the real callbacks which known IDs they target. This is not a
// simulation of item availability, modifier order, LootContext or potion NBT.
const fs = require('node:fs')
const vm = require('node:vm')
const ids = JSON.parse(fs.readFileSync(0, 'utf8'))
const known = new Set(ids)
const policies = { all: [], chest_context: [], conversions: {}, predicates: [] }
const capture = scope => ({
  removeLoot(id) { policies[scope].push(id) },
  replaceLoot(from, to, preserve) { policies.conversions[from] = {to, preserve} },
  apply(predicate) { policies.predicates.push(String(predicate)) }
})
const ctx = vm.createContext({
  Java: {loadClass: () => ({ITEM: {keySet: () => ({iterator() {
    let i = 0
    return {hasNext: () => i < ids.length, next: () => ids[i++]}
  }})}})},
  Platform: {isLoaded: id => id === 'better_ore_geology'},
  JsonIO: {read: file => JSON.parse(fs.readFileSync(file, 'utf8'))},
  Item: {exists: id => known.has(id)},
  LootJS: {modifiers: register => register({
    addLootTableModifier(pattern) {
      if (!pattern.test('minecraft:chests/abandoned_mineshaft') || pattern.test('minecraft:empty')) {
        throw new Error('Review new global loot scope: ' + pattern)
      }
      return capture('all')
    },
    addLootTypeModifier: () => capture('chest_context')
  })}
})
for (const script of ['global_loot_progression.js', 'ore_raw_material_loot.js']) {
  const path = 'kubejs/server_scripts/policy/' + script
  vm.runInContext(fs.readFileSync(path, 'utf8'), ctx, {filename: path})
}
policies.potion_predicate = String(ctx.bcIsDisabledPotionDelivery)
process.stdout.write(JSON.stringify(policies))
