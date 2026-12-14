// Creating Space 1.7.21: retain the native blueprint/engine NBT recipes and lunar loot.
ServerEvents.tags('item', event => {
    if (!Platform.isLoaded('creatingspace')) return
    // 1.7.21 misspells just the item entry, invalidating the entire shared tag and its consumers.
    event.remove('forge:storage_blocks', 'creatingspace:raw_aluminium_block')
    event.add('forge:storage_blocks', 'creatingspace:raw_aluminum_block')
    // Constantan is the existing TCon copper/nickel alloy. One stock, not two
    // competing automatic smeltery reactions for copper and nickel.
    ;[['ingots','ingot'],['nuggets','nugget'],['plates','sheet']].forEach(pair =>
        event.add('forge:'+pair[0]+'/constantan','creatingspace:copronickel_'+pair[1]))
    ;['aluminum','cobalt'].forEach(m => {
        event.remove('forge:ingots/'+m, 'creatingspace:'+m+'_ingot')
        event.remove('forge:nuggets/'+m, 'creatingspace:'+m+'_nugget')
    })
    ;['aluminum','cobalt','nickel'].forEach(m => event.remove('forge:ores/'+m,'creatingspace:raw_'+m))
})

ServerEvents.recipes(event => {
    if (!Platform.isLoaded('creatingspace')) return
    const cs = 'creatingspace:', tc = 'tconstruct:', root = 'kubejs:aerospace/'
    const drop = name => event.remove({id:cs+name})
    const molten = m => (['reinforced_copper','monel','inconel','hastelloy'].includes(m) ? 'kubejs:' : tc)+'molten_'+m
    const stock = (m, units) => ({fluid:molten(m),amount:90*units})
    const alloy = (m, temp, a, na, b, nb) => event.custom({type:'tconstruct:alloy', temperature:temp,
        inputs:[stock(a,na),stock(b,nb)],result:stock(m,na+nb)}).id(root+'alloy/'+m)
    // Stage the nickel alloys through distinct feed pairs. None competes with
    // Cu+Ni -> constantan or Fe+Ni -> invar. All reactions conserve metal volume.
    ;['reinforced_copper','copronickel','monel','inconel','hastelloy'].forEach(m => {
        drop('alloy_recipe/'+m+'_ingot_mixing')
        drop('crafting/'+m+'_ingot_from_nuggets'); drop('crafting/'+m+'_nuggets_from_ingot')
        drop('crafting/'+m+'_block'); drop('crafting/'+m+'_ingot_from_block')
    })
    alloy('reinforced_copper',950,'copper',2,'steel',1)
    alloy('monel',975,'constantan',2,'nickel',1)
    alloy('inconel',1000,'nickel',2,'steel',1)
    const hastelloyInputs = [
        stock('inconel',2),
        stock('cobalt',1),
        {fluid:'better_ore_geology:molten_molybdenum',amount:40}
    ]
    // Four 10 mB molybdenum nuggets per batch. Keep the Inconel and cobalt charges.
    event.custom({type:'tconstruct:alloy', temperature:1000, inputs:hastelloyInputs,
        result:{fluid:molten('hastelloy'),amount:hastelloyInputs.reduce((sum,input) => sum + input.amount,0)}})
        .id(root+'alloy/hastelloy')
    ;['reinforced_copper','monel','inconel','hastelloy'].forEach(m => {
        ;[['ingot',90],['nugget',10],['sheet',90]].forEach(pair => {
            const form = pair[0], amount = pair[1], item = cs+m+'_'+form
            event.custom({type:'tconstruct:melting',ingredient:{item:item},result:{fluid:molten(m),amount:amount},
                temperature:950,time:form==='nugget'?20:80}).id(root+'remelt/'+m+'_'+form)
            if (form==='sheet') return // Form the sheet on the native Create press.
            ;['multi_use','single_use'].forEach(mode => {
                event.custom({type:'tconstruct:casting_table',cast:{tag:'tconstruct:casts/'+mode+'/'+form},
                    cast_consumed:mode==='single_use',fluid:{fluid:molten(m),amount:amount},result:item,
                    cooling_time:form==='nugget'?20:60}).id(root+'cast/'+m+'_'+form+'/'+mode)
            })
        })
    })
    // No cold stock resizing. Leave raw ore storage (not refined stock) alone.
    ;['nickel','cobalt','aluminum'].forEach(m => {
        drop('crafting/'+m+'_nugget'); drop('crafting/'+m+'_ingot_from_nuggets')
        drop('crafting/'+m+'_block'); drop('crafting/'+m+'_ingot_from_block')
    })
    // Scope duplicate cooking cuts to this mod. TCon's raw stock melting and
    // the existing BOG preflight supplies remain; do not tag entire BOG families as metal ores.
    ;['aluminum','cobalt','nickel'].forEach(m => {
        ;['minecraft:smelting','minecraft:blasting'].forEach(type => event.remove({mod:'creatingspace',type:type,output:cs+m+'_ingot'}))
    })
    drop('cobalt_ore'); drop('crushed_raw_cobalt')
    // Suit salvage uses the same stock as its input. The injector sequence is gone.
    event.replaceOutput({id:cs+'advanced_spacesuit_fabric'},cs+'cobalt_nugget','tconstruct:cobalt_nugget')
    drop('cobalt_sheet')
    ;[['aluminum','fallout_wastelands_:aluminum_ingot'],['cobalt','tconstruct:cobalt_ingot']].forEach(row =>
        event.custom({type:'create:pressing',ingredients:[{item:row[1]}],results:[{item:cs+row[0]+'_sheet'}]}).id(root+'press/'+row[0]))
    // Exact IDs: preserve crafting/rocket_controls_reset (requires an existing controller).
    const machines = 'crafting/machines/'
    drop(machines+'rocket_casing'); drop(machines+'rocket_controls'); drop(machines+'cryogenic_tank')
    event.custom({type:'create:mechanical_crafting',pattern:['ACA','CIC','ACA'],key:{A:{item:cs+'aluminum_sheet'},
        C:{item:'tconstruct:cobalt_ingot'},I:{item:cs+'inconel_sheet'}},result:{item:cs+'rocket_casing'}}).id(root+'rocket_casing')
    global.bcPncrPressure(event,root+'rocket_controls',cs+'rocket_controls',1,4.5,[
        'create:controls','kubejs:electrical_control_module','kubejs:electrical_instrumentation_module',
        cs+'rocket_casing','create:redstone_link','create:precision_mechanism'])
    global.bcPncrPressure(event,root+'cryogenic_tank',cs+'cryogenic_tank',1,4,[
        'create:fluid_tank',{id:cs+'nickel_sheet',count:4},{id:'minecraft:red_wool',count:4},
        'kubejs:pressure_seal',cs+'reinforced_copper_sheet'])
    event.replaceInput({id:cs+machines+'mechanical_electrolyzer'},'create:copper_casing',cs+'rocket_casing')
    event.replaceInput({id:cs+machines+'air_liquefier'},'create:brass_casing',cs+'rocket_casing')
})
