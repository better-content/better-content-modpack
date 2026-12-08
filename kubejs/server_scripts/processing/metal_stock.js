// priority: -100005
// Run after furnace normalization and native recipe clash repairs. The list is
// derived from actual inputs AND outputs; never remove a craft merely because
// it uses a nugget or produces a metal component.
ServerEvents.recipes(event => {
    const policy = JsonIO.read('kubejs/config/metal_stock.json')
    const retired = new Set()
    policy.removed_ids.forEach(id => { retired.add(String(id)); event.remove({id: String(id)}) })
    // Exact-ID lookups only see originalRecipes in the pinned KubeJS build.
    const queued = new Map()
    if (event.addedRecipes) event.addedRecipes.forEach(r => {
        const id = String(r.getId())
        if (retired.has(id)) r.removed = true
        else if (!r.removed) queued.set(id,r)
    })
    function rewrite(id, change) {
        let recipe = queued.get(id)
        if (!recipe) event.forEachRecipe({id:id}, r => { recipe = r })
        if (!recipe) return
        recipe.serialize()
        const d = JSON.parse(String(recipe.json))
        change(d)
        event.remove({id:id})
        recipe.removed = true
        event.custom(d).id(id)
    }
    // Each change retains native quantities, ore multipliers, and byproducts.
    function setHeat(d,target) {
        if (d.type === 'forge:conditional') { d.recipes.forEach(branch => setHeat(branch.recipe,target)); return }
        if (typeof d.temperature !== 'number') throw new Error('Expected numeric melting temperature in '+d.type)
        d.temperature = target === 800 ? target : Math.max(target,d.temperature)
    }
    policy.heat.forEach(row => rewrite(String(row[0]), d => setHeat(d,Number(row[1]))))
    const path = id => String(id).replace(':','/')
    function melt(item, fluid, amount, minHeat) {
        const heat = minHeat || (fluid === 'tconstruct:molten_iron' ? 800 : fluid === 'tconstruct:molten_copper' ? 500 : fluid === 'tconstruct:molten_netherite' ? 1250 : 950)
        event.custom({type:'tconstruct:melting', ingredient:{item:item}, result:{fluid:fluid,amount:amount}, temperature:heat,
            time: amount <= 10 ? 20 : amount <= 90 ? 80 : 180}).id('kubejs:metal_stock/melt/'+path(item))
    }
    ;[policy.stock_melts, policy.former_furnace_feeds].forEach(rows => rows.forEach(r => melt(String(r[0]),String(r[1]),Number(r[2]))))
    function cast(fluid,item,amount) {
        const base = 'kubejs:metal_stock/cast/'+path(item)
        if (amount === 810) {
            event.custom({type:'tconstruct:casting_basin',fluid:{fluid:fluid,amount:amount},result:item,cooling_time:180}).id(base)
        } else {
            // The pinned Rhino redeclares a captured block-scoped const on repeated casts.
            var shape = amount === 10 ? 'nugget' : 'ingot'
            ;['multi_use','single_use'].forEach(mode => event.custom({type:'tconstruct:casting_table',
                cast:{tag:'tconstruct:casts/'+mode+'/'+shape},cast_consumed:mode === 'single_use',
                fluid:{fluid:fluid,amount:amount},result:item,cooling_time:amount === 10 ? 20 : 60}).id(base+'/'+mode))
        }
    }
    policy.specialty.forEach(row => {
        const item = String(row[0]), fluid = 'kubejs:molten_stock_'+row[1], amount = Number(row[2])
        melt(item,fluid,amount,Number(row[3]))
        if (row[4]) cast(fluid,item,amount)
    })
    const fo = 'fallout_wastelands_:'
    ;[['tin','tinnugget','tiningot','tin_block'],['lead','lead_nugget','lead_ingot','lead_block'],
        ['aluminum','aluminiumnugget','aluminum_ingot','aluminum_block']].forEach(row => {
        ;[10,90,810].forEach((amount,i) => cast('tconstruct:molten_'+row[0],fo+row[i+1],amount))
    })
    cast('kubejs:molten_andesite_alloy','create:andesite_alloy_block',810)
    // Alex's solid uranium is the canonical 90 mB form. It must NOT return
    // ore multiplication or a copper foundry bonus when remelted after casting.
    melt('alexscaves:uranium','tconstruct:molten_uranium',90)
    cast('tconstruct:molten_uranium','alexscaves:uranium',90)
    event.replaceInput({mod:'fallout_wastelands_'},fo+'steelnugget','#forge:nuggets/steel')

    // The three concentrated assay payments and the raw-silver ritual route
    // keep their exact inputs; don't invent nuggets for unprovided metals.
    const fractions = {iron:'minecraft:iron_nugget',copper:'tconstruct:copper_nugget',tin:fo+'tinnugget',zinc:'create:zinc_nugget',
        aluminum:fo+'aluminiumnugget',lead:fo+'lead_nugget',cobalt:'tconstruct:cobalt_nugget'}
    function portion(output) {
        const m = /^better_ore_geology:(\w+)_concentrate$/.exec(output.item || '')
        if (m && fractions[m[1]]) {output.item = fractions[m[1]]; output.count = (output.count || 1)*4}
    }
    ;['ironstone','copper_bloom','tin_quartz','brassroot','evaporite_beds','hotstone','black_shale','coal_measures'].forEach(f => {
        const compat='better_ore_geology:compat/'
        rewrite(compat+'pneumaticcraft/separation/'+f,d => d.results.forEach(portion))
        rewrite(compat+'bloodmagic/separation/'+f,d => portion(d.output))
        if(f !== 'tin_quartz') rewrite(compat+'hexerei/separation/'+f,d => portion(d.output))
    })
})
