// Run with Node to print the player table. The recipe test guards the checked-in copy.
const products = require('../kubejs/config/ore_products.json')
const title = key => key.split('_').map(s => s[0].toUpperCase()+s.slice(1)).join(' ')
const names = {gravel:'Gravel pile', sand:'Sand pile', clay:'Clay ball', redstone:'Redstone dust',
    lapis:'Lapis lazuli', calcite:'Calcite shard', amethyst:'Amethyst chip', emerald:'Emerald chip', diamond:'Diamond chip'}
const name = key => names[key] || title(key) + (products.nuggets[key] ? ' nugget' : '')
const lines = ['# Ore sifting: all 72 choices', '',
    'Use one crushed feed by hand or in either Sifter. Each row gives one of each guaranteed item.',
    'The two supplementary rolls are independent: you can get neither, either or both. Water changes the selection, not the odds.',
    '', 'See [processing depth](progression.md#processing-depth) for machines, costs and recovery of old stock.',
    'Generated from [ore products](../kubejs/config/ore_products.json) by `node scripts/ore_sifting_table.js`.']
for (const [family, split] of Object.entries(products.families)) {
    lines.push('', '## '+title(family), '',
        '| Mesh | State | Primary (100%) | Secondary (100%) | Supplementary A (10%) | Supplementary B (5%) |',
        '|---|---|---|---|---|---|')
    for (const mesh of ['string','andesite','zinc','brass']) for (const state of ['dry','wet']) {
        const items = [split.primary, ...split[mesh][state]].map(name)
        lines.push('| '+[title(mesh),title(state),...items].join(' | ')+' |')
    }
}
module.exports = lines.join('\n')+'\n'
if (require.main === module) process.stdout.write(module.exports)
