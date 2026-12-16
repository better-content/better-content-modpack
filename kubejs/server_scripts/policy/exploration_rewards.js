// priority: 50
// Generated from scripts/loot/rewards.json. Exact IDs only; the progression filters run separately.
// These supplements run after Forge additions, not in the raw tables shared with mob backpacks.
LootJS.modifiers(event => {
    function roll(ctx, probability, total, choices) {
        const random = ctx.getRandom()
        if (probability < 1 && random.nextFloat() >= probability) return
        let ticket = random.nextInt(total)
        for (let i = 0; i < choices.length; ++i) {
            const option = choices[i]
            ticket -= option[3]
            if (ticket < 0) {
                const count = option[1] === option[2] ? option[1] : option[1] + random.nextInt(option[2] - option[1] + 1)
                ctx.getLoot().add(Item.of(option[0], count))
                return
            }
        }
    }
    event.addLootTableModifier(
        "aether:chests/dungeon/bronze/bronze_dungeon",
        "aether:chests/dungeon/bronze/bronze_dungeon_reward",
        "aether:chests/dungeon/gold/gold_dungeon_reward",
        "aether:chests/dungeon/silver/silver_dungeon",
        "aether:chests/dungeon/silver/silver_dungeon_reward",
        "aether:chests/ruined_portal",
        "alexscaves:chests/abyssal_ruins",
        "alexscaves:chests/caveman_house",
        "alexscaves:chests/forlorn_ruins",
        "alexscaves:chests/gingerbread_town",
        "alexscaves:chests/licowitch_tower",
        "alexscaves:chests/licowitch_tower_secret",
        "alexscaves:chests/magnetic_ruins",
        "alexscaves:chests/toxic_ruins",
        "alexscaves:chests/underground_cabin_abyssal_chasm",
        "alexscaves:chests/underground_cabin_candy_cavity",
        "alexscaves:chests/underground_cabin_forlorn_hollows",
        "alexscaves:chests/underground_cabin_magnetic_caves",
        "alexscaves:chests/underground_cabin_primordial_caves",
        "alexscaves:chests/underground_cabin_toxic_caves",
        "alexscaves:chests/witch_hut",
        "artifacts:chests/campsite_barrel",
        "artifacts:chests/campsite_chest",
        "better_content:expeditions/beach_command",
        "better_content:expeditions/challenge_tower",
        "better_content:expeditions/coven_post",
        "better_content:expeditions/cursed_pyramid",
        "better_content:expeditions/dungeon_core",
        "better_content:expeditions/frosted_prison",
        "better_content:expeditions/garrison",
        "better_content:expeditions/lab_reserve",
        "better_content:expeditions/lookout"
    )
        .removeLoot('better_tinkers_loot_affixes:affixed_part_cache')
        .removeLoot('better_tinkers_loot_affixes:recasting_flux')
        .removeLoot('better_tinkers_loot_affixes:shearing_flux')
        .removeLoot('better_tinkers_loot_affixes:grafting_flux')
        .removeLoot('better_tinkers_loot_affixes:ruinous_flux')
    event.addLootTableModifier(
        "better_content:expeditions/monastery_reliquary",
        "better_content:expeditions/ocean_mothership",
        "better_content:expeditions/osprey",
        "better_content:expeditions/ossuary",
        "better_content:expeditions/penitentiary",
        "better_content:expeditions/ruined_citadel",
        "better_content:expeditions/sunken_cargo",
        "better_content:expeditions/sunken_treasury",
        "better_content:expeditions/trapped_monolith",
        "better_content:expeditions/village_trade",
        "better_content:expeditions/void_archive",
        "better_content:expeditions/void_workshop",
        "better_content:expeditions/watch_library",
        "better_content:expeditions/watchtower",
        "better_content:expeditions/wilden_den",
        "bloodmagic:chests/mines/decent_loot",
        "bloodmagic:chests/mines/food_loot",
        "bloodmagic:chests/mines/mine_key_loot",
        "bloodmagic:chests/mines/ore_loot",
        "bloodmagic:chests/simple_dungeon/bastion",
        "bloodmagic:chests/simple_dungeon/crypt",
        "bloodmagic:chests/simple_dungeon/entrance_chest",
        "bloodmagic:chests/simple_dungeon/farm_parts",
        "bloodmagic:chests/simple_dungeon/farm_tools",
        "bloodmagic:chests/simple_dungeon/food",
        "bloodmagic:chests/simple_dungeon/library",
        "bloodmagic:chests/simple_dungeon/nether",
        "bloodmagic:chests/simple_dungeon/potion_ingredients",
        "bloodmagic:chests/simple_dungeon/simple_armoury",
        "bloodmagic:chests/simple_dungeon/simple_blacksmith",
        "bloodmagic:chests/standard_dungeon/decent_alchemy",
        "bloodmagic:chests/standard_dungeon/decent_loot"
    )
        .removeLoot('better_tinkers_loot_affixes:affixed_part_cache')
        .removeLoot('better_tinkers_loot_affixes:recasting_flux')
        .removeLoot('better_tinkers_loot_affixes:shearing_flux')
        .removeLoot('better_tinkers_loot_affixes:grafting_flux')
        .removeLoot('better_tinkers_loot_affixes:ruinous_flux')
    event.addLootTableModifier(
        "bloodmagic:chests/standard_dungeon/enchanting_loot",
        "bloodmagic:chests/standard_dungeon/great_loot",
        "bloodmagic:chests/standard_dungeon/mines_key",
        "bloodmagic:chests/standard_dungeon/poor_loot",
        "bloodmagic:chests/standard_dungeon/strong_alchemy",
        "cataclysm:chests/abandoned",
        "cataclysm:chests/abandoned_treasure",
        "cataclysm:chests/acropolis_treasure",
        "cataclysm:chests/amethyst_nest_chest",
        "cataclysm:chests/desert_treasure",
        "cataclysm:chests/frosted_prison_treasure",
        "fallout_wastelands_:chests/ammotier_1",
        "fallout_wastelands_:chests/bo_stier_1",
        "fallout_wastelands_:chests/cannibaltier_1",
        "fallout_wastelands_:chests/civiliantier_1",
        "fallout_wastelands_:chests/factorytier_1",
        "fallout_wastelands_:chests/foodtier_1",
        "fallout_wastelands_:chests/hospitaltier_1",
        "fallout_wastelands_:chests/industrialtier_1",
        "fallout_wastelands_:chests/lobocheststier_1",
        "fallout_wastelands_:chests/militarytier_1",
        "fallout_wastelands_:chests/militarytier_2",
        "fallout_wastelands_:chests/militarytier_3",
        "fallout_wastelands_:chests/raider",
        "fallout_wastelands_:chests/raiderchest",
        "fallout_wastelands_:chests/raidertier_1",
        "fallout_wastelands_:chests/scavangertier_1",
        "fallout_wastelands_:chests/sciencetier_1",
        "fallout_wastelands_:chests/scraptier_1",
        "fallout_wastelands_:chests/trashtier_1",
        "goety:chests/assembly_treasure",
        "goety:chests/crypt_book"
    )
        .removeLoot('better_tinkers_loot_affixes:affixed_part_cache')
        .removeLoot('better_tinkers_loot_affixes:recasting_flux')
        .removeLoot('better_tinkers_loot_affixes:shearing_flux')
        .removeLoot('better_tinkers_loot_affixes:grafting_flux')
        .removeLoot('better_tinkers_loot_affixes:ruinous_flux')
    event.addLootTableModifier(
        "goety:chests/crypt_loot",
        "goety:chests/crypt_tomb",
        "goety:chests/crypt_urn",
        "goety:chests/dark_manor_apothecary",
        "goety:chests/dark_manor_attic",
        "goety:chests/dark_manor_clutter",
        "goety:chests/dark_manor_loom",
        "goety:chests/dark_manor_treasure",
        "goety:chests/graveyard_loot",
        "goety:chests/graveyard_treasure",
        "goety:chests/ruined_monastery_alchemy",
        "goety:chests/ruined_monastery_clutter",
        "goety:chests/ruined_monastery_crypt",
        "goety:chests/ruined_monastery_loot",
        "goety:chests/shack_attic",
        "goety:chests/shack_basement",
        "goety:chests/shack_book",
        "goety:chests/shack_loot",
        "goety:chests/shack_potion",
        "goety:chests/shack_treasure",
        "goety:chests/shrine_loot",
        "goety:chests/shrine_treasure",
        "goety:chests/sorcerous_keep_barrel",
        "goety:chests/sorcerous_keep_loom",
        "goety:chests/sorcerous_keep_loot",
        "goety:chests/sorcerous_keep_treasure",
        "goety:chests/spider_den_loot",
        "goety:chests/spider_den_sac",
        "goety:chests/spider_den_treasure",
        "hexerei:chests/courier_package",
        "hexerei:chests/dark_coven_basic",
        "hexerei:chests/dark_coven_coffer"
    )
        .removeLoot('better_tinkers_loot_affixes:affixed_part_cache')
        .removeLoot('better_tinkers_loot_affixes:recasting_flux')
        .removeLoot('better_tinkers_loot_affixes:shearing_flux')
        .removeLoot('better_tinkers_loot_affixes:grafting_flux')
        .removeLoot('better_tinkers_loot_affixes:ruinous_flux')
    event.addLootTableModifier(
        "hexerei:chests/nature_coven_coffer",
        "hexerei:chests/nature_coven_crow",
        "hexerei:chests/nature_coven_herbs",
        "lootr:chests/elytra",
        "minecraft:chests/abandoned_mineshaft",
        "minecraft:chests/ancient_city",
        "minecraft:chests/ancient_city_ice_box",
        "minecraft:chests/basic_chest",
        "minecraft:chests/bastion_bridge",
        "minecraft:chests/bastion_hoglin_stable",
        "minecraft:chests/bastion_other",
        "minecraft:chests/bastion_treasure",
        "minecraft:chests/buried_treasure",
        "minecraft:chests/chest_level_1",
        "minecraft:chests/chest_level_2",
        "minecraft:chests/chest_level_3",
        "minecraft:chests/desert_pyramid",
        "minecraft:chests/end_city_treasure",
        "minecraft:chests/farm_drop",
        "minecraft:chests/firewell_d",
        "minecraft:chests/igloo_chest",
        "minecraft:chests/jungle_temple",
        "minecraft:chests/nether_bridge",
        "minecraft:chests/pillager_outpost",
        "minecraft:chests/ruined_portal",
        "minecraft:chests/shater",
        "minecraft:chests/shipwreck_map",
        "minecraft:chests/shipwreck_supply",
        "minecraft:chests/shipwreck_treasure",
        "minecraft:chests/simple_dungeon",
        "minecraft:chests/spawn_bonus_chest",
        "minecraft:chests/stronghold_corridor"
    )
        .removeLoot('better_tinkers_loot_affixes:affixed_part_cache')
        .removeLoot('better_tinkers_loot_affixes:recasting_flux')
        .removeLoot('better_tinkers_loot_affixes:shearing_flux')
        .removeLoot('better_tinkers_loot_affixes:grafting_flux')
        .removeLoot('better_tinkers_loot_affixes:ruinous_flux')
    event.addLootTableModifier(
        "minecraft:chests/stronghold_crossing",
        "minecraft:chests/stronghold_library",
        "minecraft:chests/underwater_ruin_big",
        "minecraft:chests/underwater_ruin_small",
        "minecraft:chests/village/village_butcher",
        "minecraft:chests/village/village_cartographer",
        "minecraft:chests/village/village_desert_house",
        "minecraft:chests/village/village_fisher",
        "minecraft:chests/village/village_fletcher",
        "minecraft:chests/village/village_mason",
        "minecraft:chests/village/village_plains_house",
        "minecraft:chests/village/village_savanna_house",
        "minecraft:chests/village/village_shepherd",
        "minecraft:chests/village/village_snowy_house",
        "minecraft:chests/village/village_taiga_house",
        "minecraft:chests/village/village_tannery",
        "minecraft:chests/village/village_temple",
        "minecraft:chests/woodland_mansion",
        "pneumaticcraft:chests/mechanic_house",
        "savage_and_ravage:chests/enclosure",
        "takesapillage:chests/bastille/center",
        "takesapillage:chests/bastille/church",
        "takesapillage:chests/bastille/farm",
        "takesapillage:chests/bastille/gallows",
        "takesapillage:chests/bastille/graveyard",
        "the_deep_void:chests/cult_temple",
        "the_deep_void:chests/hunter_cabin",
        "the_deep_void:chests/void_chest_common",
        "the_deep_void:chests/void_chest_treasure",
        "twilightforest:chests/aurora_cache",
        "twilightforest:chests/aurora_room",
        "twilightforest:chests/basement"
    )
        .removeLoot('better_tinkers_loot_affixes:affixed_part_cache')
        .removeLoot('better_tinkers_loot_affixes:recasting_flux')
        .removeLoot('better_tinkers_loot_affixes:shearing_flux')
        .removeLoot('better_tinkers_loot_affixes:grafting_flux')
        .removeLoot('better_tinkers_loot_affixes:ruinous_flux')
    event.addLootTableModifier(
        "twilightforest:chests/darktower_boss",
        "twilightforest:chests/darktower_cache",
        "twilightforest:chests/darktower_key",
        "twilightforest:chests/fancy_well",
        "twilightforest:chests/foundation_basement",
        "twilightforest:chests/graveyard",
        "twilightforest:chests/hedge_maze",
        "twilightforest:chests/hill_1",
        "twilightforest:chests/hill_2",
        "twilightforest:chests/hill_3",
        "twilightforest:chests/labyrinth_dead_end",
        "twilightforest:chests/labyrinth_room",
        "twilightforest:chests/labyrinth_vault",
        "twilightforest:chests/labyrinth_vault_jackpot",
        "twilightforest:chests/quest_grove_dropper",
        "twilightforest:chests/stronghold_boss",
        "twilightforest:chests/stronghold_cache",
        "twilightforest:chests/stronghold_room",
        "twilightforest:chests/tower_library",
        "twilightforest:chests/tower_room",
        "twilightforest:chests/tree_cache",
        "twilightforest:chests/troll_garden",
        "twilightforest:chests/troll_vault",
        "twilightforest:chests/troll_vault_with_lamp",
        "twilightforest:chests/well",
        "wares:chests/village/desert_warehouse",
        "wares:chests/village/plains_warehouse",
        "wares:chests/village/savanna_warehouse",
        "wares:chests/village/snowy_warehouse",
        "wares:chests/village/taiga_warehouse",
        "wythers:chests/village/forest_ruins_big_house"
    )
        .removeLoot('better_tinkers_loot_affixes:affixed_part_cache')
        .removeLoot('better_tinkers_loot_affixes:recasting_flux')
        .removeLoot('better_tinkers_loot_affixes:shearing_flux')
        .removeLoot('better_tinkers_loot_affixes:grafting_flux')
        .removeLoot('better_tinkers_loot_affixes:ruinous_flux')
    event.addLootTableModifier('bloodmagic:chests/mines/smithy_loot').apply(ctx => {
        roll(ctx, 1, 10, [["minecraft:iron_nugget", 8, 15, 3], ["minecraft:coal", 3, 6, 2], ["minecraft:leather", 2, 3, 2], ["minecraft:copper_ingot", 1, 3, 2], ["minecraft:iron_ingot", 1, 2, 1]])
    })
    event.addLootTableModifier('bloodmagic:chests/standard_dungeon/decent_smithy').apply(ctx => {
        roll(ctx, 1, 10, [["minecraft:iron_nugget", 8, 15, 3], ["minecraft:coal", 3, 6, 2], ["minecraft:leather", 2, 3, 2], ["minecraft:copper_ingot", 1, 3, 2], ["minecraft:iron_ingot", 1, 2, 1]])
    })
    event.addLootTableModifier('goety:chests/blacksmith_loot').apply(ctx => {
        roll(ctx, 1, 10, [["minecraft:iron_nugget", 8, 15, 3], ["minecraft:coal", 3, 6, 2], ["minecraft:leather", 2, 3, 2], ["minecraft:copper_ingot", 1, 3, 2], ["minecraft:iron_ingot", 1, 2, 1]])
    })
    event.addLootTableModifier('goety:chests/blacksmith_treasure').apply(ctx => {
        roll(ctx, 1, 7, [["goety:jade", 1, 2, 2], ["minecraft:copper_ingot", 2, 4, 3], ["minecraft:emerald", 1, 2, 2]])
        roll(ctx, 0.055, 1, [["relics:rage_glove", 1, 1, 1]])
    })
    event.addLootTableModifier('minecraft:chests/abandoned_mineshaft').apply(ctx => {
        roll(ctx, 0.6, 9, [["minecraft:rail", 7, 12, 4], ["minecraft:powered_rail", 2, 3, 1], ["minecraft:torch", 6, 12, 2], ["minecraft:coal", 4, 7, 2]])
        roll(ctx, 0.075, 1, [["better_mining_lamp:better_mining_lamp", 1, 1, 1]])
    })
    event.addLootTableModifier('minecraft:chests/ancient_city').apply(ctx => {
        roll(ctx, 0.4, 3, [["minecraft:echo_shard", 1, 1, 1], ["minecraft:experience_bottle", 2, 4, 1], ["minecraft:amethyst_shard", 3, 6, 1]])
        roll(ctx, 0.015, 1, [["relics:shadow_glaive", 1, 1, 1]])
    })
    event.addLootTableModifier('minecraft:chests/ancient_city_ice_box').apply(ctx => {
        roll(ctx, 1, 4, [["farmersdelight:hot_cocoa", 1, 1, 1], ["farmersdelight:apple_cider", 1, 1, 1], ["better_industrial_heat:dried_mutton", 2, 4, 1], ["minecraft:charcoal", 5, 8, 1]])
    })
    event.addLootTableModifier('minecraft:chests/bastion_bridge').apply(ctx => {
        roll(ctx, 0.09, 5, [["relics:bastion_ring", 1, 1, 3], ["relics:blazing_flask", 1, 1, 1], ["relics:space_dissector", 1, 1, 1]])
    })
    event.addLootTableModifier('minecraft:chests/bastion_hoglin_stable').apply(ctx => {
        roll(ctx, 0.6, 7, [["minecraft:gold_nugget", 6, 12, 3], ["minecraft:leather", 2, 4, 2], ["minecraft:cooked_porkchop", 2, 4, 2]])
    })
    event.addLootTableModifier('minecraft:chests/bastion_other').apply(ctx => {
        roll(ctx, 0.4, 7, [["minecraft:gold_nugget", 6, 12, 3], ["minecraft:leather", 2, 4, 2], ["minecraft:cooked_porkchop", 2, 4, 2]])
    })
    event.addLootTableModifier('minecraft:chests/bastion_treasure').apply(ctx => {
        roll(ctx, 1, 7, [["minecraft:emerald", 1, 3, 2], ["minecraft:gold_ingot", 1, 2, 2], ["minecraft:amethyst_shard", 3, 5, 2], ["minecraft:experience_bottle", 1, 2, 1]])
    })
    event.addLootTableModifier('minecraft:chests/buried_treasure').apply(ctx => {
        roll(ctx, 1, 3, [["minecraft:gold_ingot", 1, 2, 1], ["minecraft:prismarine_crystals", 4, 7, 1], ["minecraft:nautilus_shell", 1, 1, 1]])
        roll(ctx, 0.12, 2, [["artifacts:lucky_scarf", 1, 1, 1], ["relics:amphibian_boot", 1, 1, 1]])
    })
    event.addLootTableModifier('minecraft:chests/desert_pyramid').apply(ctx => {
        roll(ctx, 0.24, 7, [["minecraft:emerald", 1, 3, 2], ["minecraft:gold_ingot", 1, 2, 2], ["minecraft:amethyst_shard", 3, 5, 2], ["minecraft:experience_bottle", 1, 2, 1]])
    })
    event.addLootTableModifier('minecraft:chests/end_city_treasure').apply(ctx => {
        roll(ctx, 0.027, 4, [["relics:enders_hand", 1, 1, 1], ["relics:shadow_glaive", 1, 1, 1], ["relics:elytra_booster", 1, 1, 1], ["relics:chorus_inhibitor", 1, 1, 1]])
    })
    event.addLootTableModifier('minecraft:chests/jungle_temple').apply(ctx => {
        roll(ctx, 1, 3, [["minecraft:cocoa_beans", 4, 8, 1], ["minecraft:emerald", 2, 3, 1], ["minecraft:bamboo", 5, 9, 1]])
    })
    event.addLootTableModifier('minecraft:chests/nether_bridge').apply(ctx => {
        roll(ctx, 0.7, 5, [["minecraft:fire_charge", 2, 4, 1], ["minecraft:magma_cream", 1, 2, 1], ["minecraft:crying_obsidian", 1, 2, 1], ["minecraft:gold_nugget", 5, 10, 2]])
    })
    event.addLootTableModifier('minecraft:chests/pillager_outpost').apply(ctx => {
        roll(ctx, 0.35, 5, [["better_industrial_heat:dried_porkchop", 2, 4, 2], ["minecraft:baked_potato", 3, 6, 2], ["farmersdelight:bacon_sandwich", 1, 1, 1]])
    })
    event.addLootTableModifier('minecraft:chests/ruined_portal').apply(ctx => {
        roll(ctx, 0.6, 7, [["minecraft:flint", 3, 6, 2], ["minecraft:iron_nugget", 6, 12, 2], ["minecraft:obsidian", 1, 1, 2], ["minecraft:fire_charge", 1, 3, 1]])
    })
    event.addLootTableModifier('minecraft:chests/shipwreck_supply').apply(ctx => {
        roll(ctx, 1, 6, [["better_industrial_heat:dried_cod", 3, 5, 3], ["better_industrial_heat:dried_salmon", 2, 4, 2], ["minecraft:dried_kelp", 5, 9, 1]])
        roll(ctx, 0.45, 5, [["farmersdelight:rope", 3, 6, 3], ["minecraft:string", 4, 8, 1], ["minecraft:leather", 2, 3, 1]])
    })
    event.addLootTableModifier('minecraft:chests/shipwreck_treasure').apply(ctx => {
        roll(ctx, 1, 3, [["minecraft:gold_ingot", 1, 2, 1], ["minecraft:prismarine_crystals", 4, 7, 1], ["minecraft:nautilus_shell", 1, 1, 1]])
        roll(ctx, 0.11, 2, [["relics:amphibian_boot", 1, 1, 1], ["relics:jellyfish_necklace", 1, 1, 1]])
    })
    event.addLootTableModifier('minecraft:chests/simple_dungeon').apply(ctx => {
        roll(ctx, 0.36, 7, [["minecraft:torch", 6, 12, 4], ["minecraft:lantern", 1, 1, 2], ["minecraft:coal", 3, 5, 1]])
        roll(ctx, 0.012, 2, [["artifacts:night_vision_goggles", 1, 1, 1], ["artifacts:panic_necklace", 1, 1, 1]])
    })
    event.addLootTableModifier('minecraft:chests/spawn_bonus_chest').apply(ctx => {
        roll(ctx, 1, 7, [["minecraft:torch", 6, 12, 4], ["minecraft:lantern", 1, 1, 2], ["minecraft:coal", 3, 5, 1]])
        roll(ctx, 1, 4, [["better_industrial_heat:dried_beef", 2, 4, 1], ["better_industrial_heat:dried_chicken", 2, 4, 1], ["farmersdelight:egg_sandwich", 1, 1, 1], ["minecraft:bread", 2, 4, 1]])
    })
    event.addLootTableModifier('minecraft:chests/stronghold_corridor').apply(ctx => {
        roll(ctx, 0.5, 8, [["minecraft:paper", 4, 9, 3], ["minecraft:book", 1, 2, 2], ["minecraft:ink_sac", 2, 4, 2], ["minecraft:feather", 2, 4, 1]])
    })
    event.addLootTableModifier('minecraft:chests/stronghold_crossing').apply(ctx => {
        roll(ctx, 0.58, 6, [["better_industrial_heat:dried_cod", 3, 5, 3], ["better_industrial_heat:dried_salmon", 2, 4, 2], ["minecraft:dried_kelp", 5, 9, 1]])
    })
    event.addLootTableModifier('minecraft:chests/stronghold_library').apply(ctx => {
        roll(ctx, 0.6, 3, [["minecraft:book", 2, 4, 1], ["minecraft:lapis_lazuli", 3, 6, 1], ["minecraft:experience_bottle", 1, 2, 1]])
    })
    event.addLootTableModifier('minecraft:chests/underwater_ruin_big').apply(ctx => {
        roll(ctx, 1, 6, [["minecraft:dried_kelp", 4, 7, 3], ["minecraft:prismarine_shard", 2, 5, 2], ["minecraft:glass_bottle", 1, 3, 1]])
        roll(ctx, 0.038, 5, [["artifacts:snorkel", 1, 1, 2], ["artifacts:charm_of_sinking", 1, 1, 2], ["relics:aqua_walker", 1, 1, 1]])
    })
    event.addLootTableModifier('minecraft:chests/underwater_ruin_small').apply(ctx => {
        roll(ctx, 1, 6, [["minecraft:dried_kelp", 4, 7, 3], ["minecraft:prismarine_shard", 2, 5, 2], ["minecraft:glass_bottle", 1, 3, 1]])
        roll(ctx, 0.038, 5, [["artifacts:snorkel", 1, 1, 2], ["artifacts:charm_of_sinking", 1, 1, 2], ["relics:aqua_walker", 1, 1, 1]])
    })
    event.addLootTableModifier('minecraft:chests/village/village_armorer').apply(ctx => {
        roll(ctx, 1, 10, [["minecraft:iron_nugget", 8, 15, 3], ["minecraft:coal", 3, 6, 2], ["minecraft:leather", 2, 3, 2], ["minecraft:copper_ingot", 1, 3, 2], ["minecraft:iron_ingot", 1, 2, 1]])
    })
    event.addLootTableModifier('minecraft:chests/village/village_toolsmith').apply(ctx => {
        roll(ctx, 1, 10, [["minecraft:iron_nugget", 8, 15, 3], ["minecraft:coal", 3, 6, 2], ["minecraft:leather", 2, 3, 2], ["minecraft:copper_ingot", 1, 3, 2], ["minecraft:iron_ingot", 1, 2, 1]])
    })
    event.addLootTableModifier('minecraft:chests/village/village_weaponsmith').apply(ctx => {
        roll(ctx, 1, 10, [["minecraft:iron_nugget", 8, 15, 3], ["minecraft:coal", 3, 6, 2], ["minecraft:leather", 2, 3, 2], ["minecraft:copper_ingot", 1, 3, 2], ["minecraft:iron_ingot", 1, 2, 1]])
    })
    event.addLootTableModifier('minecraft:chests/woodland_mansion').apply(ctx => {
        roll(ctx, 1, 3, [["minecraft:book", 2, 4, 1], ["minecraft:lapis_lazuli", 3, 6, 1], ["minecraft:experience_bottle", 1, 2, 1]])
        roll(ctx, 0.023, 6, [["relics:midnight_robe", 1, 1, 3], ["artifacts:villager_hat", 1, 1, 2], ["relics:magic_mirror", 1, 1, 1]])
    })
    event.addLootTableModifier('twilightforest:chests/labyrinth_room').apply(ctx => {
        roll(ctx, 1, 7, [["twilightforest:maze_wafer", 2, 4, 2], ["twilightforest:red_thread", 4, 7, 3], ["minecraft:paper", 5, 8, 2]])
        roll(ctx, 0.08, 1, [["twilightforest:maze_map_focus", 1, 1, 1]])
    })
    // Optional plant integrations register only with their ingredient mods present.
    const drinks = [
        'better_drinking_water:apple_juice',
        'better_drinking_water:bayberry_juice',
        'better_drinking_water:beetroot_juice',
        'better_drinking_water:belladonna_juice',
        'better_drinking_water:bittergold_tonic',
        'better_drinking_water:blackbough_cordial',
        'better_drinking_water:blackwake_reserve',
        'better_drinking_water:blueberry_juice',
        'better_drinking_water:bluehour_cordial',
        'better_drinking_water:bluewind_infusion',
        'better_drinking_water:blushpetal_tea',
        'better_drinking_water:bogclear_tonic',
        'better_drinking_water:bramblefoot_fizz',
        'better_drinking_water:cabbage_juice',
        'better_drinking_water:cane_juice',
        'better_drinking_water:canefire_brew',
        'better_drinking_water:carrot_juice',
        'better_drinking_water:cascara_tonic',
        'better_drinking_water:chorus_juice',
        'better_drinking_water:clearbrook_infusion',
        'better_drinking_water:cloudbreak_cordial',
        'better_drinking_water:cloudwhite_remedy',
        'better_drinking_water:coconut_juice',
        'better_drinking_water:coconut_milk',
        'better_drinking_water:coffee_cherry_juice',
        'better_drinking_water:copperpetal_tea',
        'better_drinking_water:corn_milk',
        'better_drinking_water:cranberry_juice',
        'better_drinking_water:dawnheart_cordial',
        'better_drinking_water:desert_turnip_juice',
        'better_drinking_water:dockside_bitter',
        'better_drinking_water:dreamwalker_tea',
        'better_drinking_water:duneward_kvass',
        'better_drinking_water:durian_juice',
        'better_drinking_water:duskberry_cordial',
        'better_drinking_water:duskmelon_juice',
        'better_drinking_water:duskmelon_tonic',
        'better_drinking_water:earlight_juice',
        'better_drinking_water:earlight_kvass',
        'better_drinking_water:embergold_tonic',
        'better_drinking_water:emberpetal_tea',
        'better_drinking_water:enchanted_cloudbreak',
        'better_drinking_water:enchanted_skyberry_juice',
        'better_drinking_water:evening_lilac_tea',
        'better_drinking_water:featherfall_nectar',
        'better_drinking_water:fig_juice',
        'better_drinking_water:firethorn_guard',
        'better_drinking_water:firethorn_juice',
        'better_drinking_water:garlic_juice',
        'better_drinking_water:ginger_juice',
        'better_drinking_water:glow_berry_juice',
        'better_drinking_water:goldeneye_tonic',
        'better_drinking_water:goldrush_fizz',
        'better_drinking_water:gravebloom_draught',
        'better_drinking_water:greenbound_fizz',
        'better_drinking_water:greenward_kvass',
        'better_drinking_water:grimberry_juice',
        'better_drinking_water:grimberry_rush',
        'better_drinking_water:groveguard_tonic',
        'better_drinking_water:hamimelon_juice',
        'better_drinking_water:harvestgold_brew',
        'better_drinking_water:hawberry_juice',
        'better_drinking_water:hearthfire_ginger_tea',
        'better_drinking_water:hearthroot_infusion',
        'better_drinking_water:ivorypetal_tea',
        'better_drinking_water:kelp_juice',
        'better_drinking_water:kiwi_juice',
        'better_drinking_water:lemon_juice',
        'better_drinking_water:lemongrass_infusion',
        'better_drinking_water:lychee_juice',
        'better_drinking_water:mandrake_fortifier',
        'better_drinking_water:mango_juice',
        'better_drinking_water:mangosteen_juice',
        'better_drinking_water:marshlight_infusion',
        'better_drinking_water:meadowrest_tea',
        'better_drinking_water:melon_juice',
        'better_drinking_water:mulberry_juice',
        'better_drinking_water:nightshade_veil',
        'better_drinking_water:olive_juice',
        'better_drinking_water:onion_juice',
        'better_drinking_water:orange_juice',
        'better_drinking_water:orchard_soother',
        'better_drinking_water:palmshelter_cordial',
        'better_drinking_water:peach_juice',
        'better_drinking_water:pear_juice',
        'better_drinking_water:peony_heartcordial',
        'better_drinking_water:persimmon_juice',
        'better_drinking_water:pineapple_juice',
        'better_drinking_water:potato_juice',
        'better_drinking_water:pumpkin_juice',
        'better_drinking_water:pumpkin_seed_milk',
        'better_drinking_water:redpetal_tea',
        'better_drinking_water:rice_milk',
        'better_drinking_water:rose_hip_juice',
        'better_drinking_water:salmonberry_cordial',
        'better_drinking_water:salmonberry_juice',
        'better_drinking_water:skyberry_juice',
        'better_drinking_water:sourceberry_juice',
        'better_drinking_water:spellbloom_tonic',
        'better_drinking_water:stillwater_infusion',
        'better_drinking_water:summerheart_cordial',
        'better_drinking_water:summerheart_reserve',
        'better_drinking_water:suncrest_tonic',
        'better_drinking_water:sungrain_kvass',
        'better_drinking_water:sunward_tea',
        'better_drinking_water:sweet_berry_juice',
        'better_drinking_water:thornhide_brew',
        'better_drinking_water:tideward_infusion',
        'better_drinking_water:tomato_juice',
        'better_drinking_water:torchberry_juice',
        'better_drinking_water:torchlight_tonic',
        'better_drinking_water:ube_milk',
        'better_drinking_water:violetguard_tea',
        'better_drinking_water:voidstep_elixir',
        'better_drinking_water:warped_veil',
        'better_drinking_water:wheat_milk',
        'better_drinking_water:white_apple_juice',
        'better_drinking_water:whiteclove_tonic',
        'better_drinking_water:widows_whisper'
    ].filter(id => Item.exists(id))
    if (!drinks.length) return
    function addDrink(ctx) {
        const random = ctx.getRandom()
        if (random.nextFloat() < 0.15) {
            ctx.getLoot().add(Item.of(drinks[random.nextInt(drinks.length)], 1))
        }
    }
    event.addLootTableModifier(
        "aether:chests/dungeon/bronze/bronze_dungeon",
        "aether:chests/dungeon/silver/silver_dungeon",
        "aether:chests/ruined_portal",
        "alexscaves:chests/abyssal_ruins",
        "alexscaves:chests/caveman_house",
        "alexscaves:chests/forlorn_ruins",
        "alexscaves:chests/gingerbread_town",
        "alexscaves:chests/licowitch_tower",
        "alexscaves:chests/magnetic_ruins",
        "alexscaves:chests/toxic_ruins",
        "alexscaves:chests/witch_hut",
        "artifacts:chests/campsite_barrel",
        "better_content:expeditions/coven_post",
        "better_content:expeditions/ocean_mothership",
        "better_content:expeditions/sunken_cargo",
        "better_content:expeditions/village_trade",
        "better_content:expeditions/void_workshop",
        "better_content:expeditions/watch_library",
        "bloodmagic:chests/mines/decent_loot",
        "bloodmagic:chests/mines/food_loot",
        "bloodmagic:chests/mines/ore_loot",
        "bloodmagic:chests/mines/smithy_loot",
        "bloodmagic:chests/simple_dungeon/bastion",
        "bloodmagic:chests/simple_dungeon/crypt",
        "bloodmagic:chests/simple_dungeon/farm_parts",
        "bloodmagic:chests/simple_dungeon/farm_tools",
        "bloodmagic:chests/simple_dungeon/food",
        "bloodmagic:chests/simple_dungeon/library",
        "bloodmagic:chests/simple_dungeon/nether",
        "bloodmagic:chests/simple_dungeon/potion_ingredients",
        "bloodmagic:chests/simple_dungeon/simple_armoury",
        "bloodmagic:chests/simple_dungeon/simple_blacksmith"
    ).apply(addDrink)
    event.addLootTableModifier(
        "bloodmagic:chests/standard_dungeon/decent_alchemy",
        "bloodmagic:chests/standard_dungeon/decent_loot",
        "bloodmagic:chests/standard_dungeon/decent_smithy",
        "bloodmagic:chests/standard_dungeon/enchanting_loot",
        "bloodmagic:chests/standard_dungeon/poor_loot",
        "bloodmagic:chests/standard_dungeon/strong_alchemy",
        "cataclysm:chests/abandoned",
        "fallout_wastelands_:chests/ammotier_1",
        "fallout_wastelands_:chests/bo_stier_1",
        "fallout_wastelands_:chests/cannibaltier_1",
        "fallout_wastelands_:chests/civiliantier_1",
        "fallout_wastelands_:chests/factorytier_1",
        "fallout_wastelands_:chests/foodtier_1",
        "fallout_wastelands_:chests/hospitaltier_1",
        "fallout_wastelands_:chests/industrialtier_1",
        "fallout_wastelands_:chests/lobocheststier_1",
        "fallout_wastelands_:chests/militarytier_1",
        "fallout_wastelands_:chests/militarytier_2",
        "fallout_wastelands_:chests/raider",
        "fallout_wastelands_:chests/raiderchest",
        "fallout_wastelands_:chests/raidertier_1",
        "fallout_wastelands_:chests/scavangertier_1",
        "fallout_wastelands_:chests/sciencetier_1",
        "fallout_wastelands_:chests/scraptier_1",
        "fallout_wastelands_:chests/trashtier_1",
        "forgottenruins:chest/exterior",
        "forgottenruins:chest/farming",
        "forgottenruins:chest/interior",
        "goety:chests/blacksmith_loot",
        "goety:chests/crypt_loot",
        "goety:chests/dark_manor_apothecary",
        "goety:chests/dark_manor_attic"
    ).apply(addDrink)
    event.addLootTableModifier(
        "goety:chests/dark_manor_clutter",
        "goety:chests/dark_manor_loom",
        "goety:chests/graveyard_loot",
        "goety:chests/ruined_monastery_alchemy",
        "goety:chests/ruined_monastery_clutter",
        "goety:chests/ruined_monastery_crypt",
        "goety:chests/ruined_monastery_loot",
        "goety:chests/shack_attic",
        "goety:chests/shack_basement",
        "goety:chests/shack_book",
        "goety:chests/shack_loot",
        "goety:chests/shack_potion",
        "goety:chests/shrine_loot",
        "goety:chests/sorcerous_keep_barrel",
        "goety:chests/sorcerous_keep_loom",
        "goety:chests/sorcerous_keep_loot",
        "goety:chests/spider_den_loot",
        "hexerei:chests/dark_coven_basic",
        "hexerei:chests/nature_coven_crow",
        "hexerei:chests/nature_coven_herbs",
        "iceandfire:chest/myrmex_desert_food_chest",
        "iceandfire:chest/myrmex_jungle_food_chest",
        "iceandfire:chest/village_scribe",
        "kaisyn:outpost/common/armory",
        "kaisyn:outpost/common/food",
        "kaisyn:outpost/exclusives/outpost_beach_barrel",
        "kaisyn:outpost/exclusives/outpost_mediterranean_barrel",
        "kaisyn:outpost/exclusives/outpost_rustic_barrel",
        "kaisyn:village/exclusives/village_classic_blacksmith",
        "kaisyn:village/exclusives/village_mediterranean_house",
        "kaisyn:village/exclusives/village_piglin_barrel",
        "kaisyn:village/exclusives/village_piglin_house"
    ).apply(addDrink)
    event.addLootTableModifier(
        "kaisyn:village/exclusives/village_wandering_trader_hut",
        "kaisyn:village/village_badlands_house",
        "kaisyn:village/village_birch_forest_house",
        "kaisyn:village/village_forest_ruins/forest_ruins_butcher",
        "kaisyn:village/village_forest_ruins/forest_ruins_library",
        "kaisyn:village/village_forest_ruins/forest_ruins_temple",
        "kaisyn:village/village_jungle_house",
        "kaisyn:village/village_mushroom_house",
        "kaisyn:village/village_swamp_house",
        "kaleidoscope_cookery:chest/village_chest",
        "minecraft:chests/abandoned_mineshaft",
        "minecraft:chests/ancient_city_ice_box",
        "minecraft:chests/basic_chest",
        "minecraft:chests/bastion_hoglin_stable",
        "minecraft:chests/bastion_other",
        "minecraft:chests/chest_level_1",
        "minecraft:chests/chest_level_2",
        "minecraft:chests/farm_drop",
        "minecraft:chests/nether_bridge",
        "minecraft:chests/pillager_outpost",
        "minecraft:chests/ruined_portal",
        "minecraft:chests/shater",
        "minecraft:chests/shipwreck_supply",
        "minecraft:chests/simple_dungeon",
        "minecraft:chests/stronghold_corridor",
        "minecraft:chests/stronghold_crossing",
        "minecraft:chests/underwater_ruin_big",
        "minecraft:chests/underwater_ruin_small",
        "minecraft:chests/village/village_armorer",
        "minecraft:chests/village/village_butcher",
        "minecraft:chests/village/village_cartographer",
        "minecraft:chests/village/village_desert_house"
    ).apply(addDrink)
    event.addLootTableModifier(
        "minecraft:chests/village/village_fisher",
        "minecraft:chests/village/village_fletcher",
        "minecraft:chests/village/village_mason",
        "minecraft:chests/village/village_plains_house",
        "minecraft:chests/village/village_savanna_house",
        "minecraft:chests/village/village_shepherd",
        "minecraft:chests/village/village_snowy_house",
        "minecraft:chests/village/village_taiga_house",
        "minecraft:chests/village/village_tannery",
        "minecraft:chests/village/village_temple",
        "minecraft:chests/village/village_toolsmith",
        "minecraft:chests/village/village_weaponsmith",
        "pneumaticcraft:chests/mechanic_house",
        "rats:chest/pet_shop",
        "rats:chest/pet_shop_upstairs",
        "takesapillage:chests/bastille/farm",
        "takesapillage:chests/bastille/gallows",
        "takesapillage:chests/bastille/graveyard",
        "the_bumblezone:structures/battle_cubes",
        "the_bumblezone:structures/bee_dungeon",
        "the_bumblezone:structures/bee_house",
        "the_bumblezone:structures/bumbling_beepartments/housing",
        "the_bumblezone:structures/bumbling_beepartments/shop_cash_drawer",
        "the_bumblezone:structures/candle_parkour",
        "the_bumblezone:structures/cannon_range",
        "the_bumblezone:structures/floaters",
        "the_bumblezone:structures/honey_cave_room",
        "the_bumblezone:structures/honitel",
        "the_bumblezone:structures/mite_fortress_barrel",
        "the_bumblezone:structures/pirate_ship/storage",
        "the_bumblezone:structures/sempiternal_sanctum/blue_generic",
        "the_bumblezone:structures/sempiternal_sanctum/green_generic"
    ).apply(addDrink)
    event.addLootTableModifier(
        "the_bumblezone:structures/sempiternal_sanctum/purple_generic",
        "the_bumblezone:structures/sempiternal_sanctum/red_generic",
        "the_bumblezone:structures/sempiternal_sanctum/white_generic",
        "the_bumblezone:structures/sempiternal_sanctum/yellow_generic",
        "the_bumblezone:structures/spider_infested_bee_dungeon",
        "the_bumblezone:structures/subway_tunnel",
        "the_bumblezone:structures/tree_dungeon",
        "the_deep_void:chests/hunter_cabin",
        "the_deep_void:chests/void_chest_common",
        "the_deep_void:chests/void_chest_treasure",
        "twilightforest:chests/aurora_cache",
        "twilightforest:chests/basement",
        "twilightforest:chests/darktower_cache",
        "twilightforest:chests/foundation_basement",
        "twilightforest:chests/labyrinth_dead_end",
        "twilightforest:chests/stronghold_cache",
        "twilightforest:chests/tower_library",
        "twilightforest:chests/tower_room",
        "twilightforest:chests/tree_cache",
        "wythers:chests/village/forest_ruins_big_house"
    ).apply(addDrink)
})
