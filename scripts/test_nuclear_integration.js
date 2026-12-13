// Run both registry configurations against the real pack scripts, without deploying a mod.
const assert = require('node:assert/strict')
const fs = require('node:fs'), vm = require('node:vm')
const products = require('../kubejs/config/ore_products.json')
const prefix = 'better_ore_geology:compat/createsifter/sifting/'
const stock = 'kubejs:metal_stock/'
function load(nuclear) {
    const added = new Map(), tags = new Map(), removed = new Set()
    const put = data => ({id: key => added.set(key,data)})
    const context = vm.createContext({
        Platform:{isLoaded: id => id === 'better_nuclear_engineering' ? nuclear : id === 'better_manufacturing'},
        Item:{exists: id => nuclear || !id.startsWith('better_nuclear_engineering:')},
        JsonIO:{readString: file => fs.readFileSync(__dirname+'/../'+file,'utf8'),read: file => require('../'+file)},
        Ingredient:{of:()=>({itemIds:['test:raw']})}, console,
        ServerEvents:{tags: (type, fn) => fn({add(id, val) {tags.set(id, (tags.get(id)||[]).concat(val))}}),
            recipes: fn => fn({custom: put, shaped: put, shapeless:(output,ingredients)=>put({output,ingredients}),
                remove(filter){if(filter.id) removed.add(filter.id)},replaceInput(){},forEachRecipe(filter, cb) {
                    if (filter.id && /uranium\/nugget_(gold|sand)_cast$/.test(filter.id)) cb({serialize(){},json:JSON.stringify({
                        fluid:{tag:'forge:molten_uranium',amount:10},result:{tag:'forge:nuggets/uranium'}})})
                }})}
    })
    for(const file of ['processing/family_splits','processing/metal_stock','processing/ore_sifting_and_spouting',
        'compat/retained/refactor__balance__165_protection_pixel_post_ae2_gates']) {
        vm.runInContext(fs.readFileSync(__dirname+'/../kubejs/server_scripts/'+file+'.js','utf8'),context,{filename:file})
    }
    return {get: key => JSON.parse(JSON.stringify(added.get(key))),tags,removed}
}
const old = load(false), current = load(true)
for(const [family,m] of [['ghostpitch','uranium'],['embercrown','thorium']]) {
    const fresh=products.nuclear_nuggets[m], legacy=products.nuggets[m]
    assert.equal(fresh,'better_nuclear_engineering:'+m+'_nugget')
    for(const mesh of ['string','andesite','zinc','brass']) for(const state of ['wet','dry']) {
        const id=prefix+family+'/'+mesh+'_'+state, baseline=old.get(id)
        assert.deepEqual(baseline.results[0],{item:legacy})
        baseline.results[0].item=fresh
        assert.deepEqual(current.get(id),baseline)
    }
    assert.deepEqual(current.get('kubejs:sifting/raw_'+m+'_string_wet').results,[{item:fresh,count:4}])
    assert.equal(current.get('kubejs:geology/recover/'+m).output,'4x '+fresh)
    assert.deepEqual(current.tags.get('better_ore_geology:radioactive_forms/'+m+'/final_forms'),[legacy,fresh])
    assert(require('../config/almostunified/unify.json').ignoredItems.includes(fresh))
    const payment=[{item:legacy},{item:fresh}]
    const sheet=current.get('kubejs:protection_pixel/heat_resistant_ceramic_sheet')
    assert.equal(sheet.ingredients.filter(i=>JSON.stringify(i)===JSON.stringify(payment)).length,4)
    if(m==='thorium') {
        assert.deepEqual(current.get('kubejs:create/mechanical_crafting/protection_pixel/tosaki_helmet_lava_diving').key.T,payment)
        for(const item of [legacy,fresh]) assert.equal(current.get(stock+'melt/'+item.replace(':','/')).result.amount,10)
        for(const form of ['thorium_ingot','thorium_dust']) {
            const id='better_nuclear_engineering:compacting/'+form
            assert(!old.removed.has(id) && current.removed.has(id))
            assert.deepEqual(current.get(stock+'melt/better_nuclear_engineering/'+form).result,{fluid:'better_ore_geology:molten_thorium',amount:90})
        }
        for(const mode of ['multi_use','single_use']) {
            assert.equal(current.get(stock+'cast/'+fresh.replace(':','/')+'/'+mode).result,fresh)
            const target=current.get(stock+'cast/better_nuclear_engineering/thorium_ingot/'+mode)
            assert.deepEqual(target.fluid,{fluid:'better_ore_geology:molten_thorium',amount:90})
            assert.equal(target.cast.tag,'tconstruct:casts/'+mode+'/ingot')
        }
    } else for(const cast of ['gold','sand']) {
        const recipe=current.get('tconstruct:smeltery/casting/metal/uranium/nugget_'+cast+'_cast')
        assert.equal(recipe.fluid.amount,10);assert.equal(recipe.result,fresh)
    }
}
console.log('PASS nuclear provider switch, mesh conservation, saved stacks, stock, tags and payments')
