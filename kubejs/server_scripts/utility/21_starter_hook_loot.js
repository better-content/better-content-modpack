// ReHooked's six introductory prototypes are loot-only; stronger native tiers
// retain their authored mechanical-assembly routes.
LootJS.modifiers(event => {
    if (!Platform.isLoaded('rehooked') || !Platform.isLoaded('better_rehooked_grappling')) return

    const earlyTables = {
        'minecraft:chests/abandoned_mineshaft': 0.035,
        'minecraft:chests/simple_dungeon': 0.03,
        'minecraft:chests/shipwreck_supply': 0.03,
        'minecraft:chests/ruined_portal': 0.025,
        'minecraft:chests/village/village_toolsmith': 0.03,
        'minecraft:chests/village/village_taiga_house': 0.025
    }
    const placement = {
        soap_on_a_rope: Object.keys(earlyTables),
        block_and_tackle: [
            'minecraft:chests/abandoned_mineshaft',
            'minecraft:chests/simple_dungeon',
            'minecraft:chests/village/village_toolsmith'
        ],
        grapnel_bundle: [
            'minecraft:chests/abandoned_mineshaft',
            'minecraft:chests/shipwreck_supply',
            'minecraft:chests/village/village_taiga_house'
        ],
        climbing_vine: [
            'minecraft:chests/shipwreck_supply',
            'minecraft:chests/ruined_portal',
            'minecraft:chests/village/village_taiga_house'
        ],
        ratchet_reel: [
            'minecraft:chests/simple_dungeon',
            'minecraft:chests/ruined_portal',
            'minecraft:chests/village/village_toolsmith'
        ],
        anglers_gaff: [
            'minecraft:chests/shipwreck_supply',
            'minecraft:chests/village/village_toolsmith',
            'minecraft:chests/village/village_taiga_house'
        ]
    }

    Object.entries(placement).forEach(([name, tables]) => {
        const item = `better_rehooked_grappling:${name}`
        if (!Item.exists(item)) return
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
        ).addLoot(Item.of(item).withCount(1)).randomChance(0.03)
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
        ).addLoot(Item.of(item).withCount(1)).randomChance(0.03)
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
        ).addLoot(Item.of(item).withCount(1)).randomChance(0.03)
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
            "minecraft:chests/ancient_city_ice_box",
            "minecraft:chests/basic_chest",
            "minecraft:chests/bastion_hoglin_stable",
            "minecraft:chests/bastion_other",
            "minecraft:chests/chest_level_1",
            "minecraft:chests/chest_level_2",
            "minecraft:chests/farm_drop",
            "minecraft:chests/nether_bridge",
            "minecraft:chests/pillager_outpost",
            "minecraft:chests/shater",
            "minecraft:chests/stronghold_corridor",
            "minecraft:chests/stronghold_crossing",
            "minecraft:chests/underwater_ruin_big",
            "minecraft:chests/underwater_ruin_small",
            "minecraft:chests/village/village_armorer",
            "minecraft:chests/village/village_butcher",
            "minecraft:chests/village/village_cartographer",
            "minecraft:chests/village/village_desert_house",
            "minecraft:chests/village/village_fisher",
            "minecraft:chests/village/village_fletcher",
            "minecraft:chests/village/village_mason",
            "minecraft:chests/village/village_plains_house"
        ).addLoot(Item.of(item).withCount(1)).randomChance(0.03)
        event.addLootTableModifier(
            "minecraft:chests/village/village_savanna_house",
            "minecraft:chests/village/village_shepherd",
            "minecraft:chests/village/village_snowy_house",
            "minecraft:chests/village/village_tannery",
            "minecraft:chests/village/village_temple",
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
            "the_bumblezone:structures/sempiternal_sanctum/green_generic",
            "the_bumblezone:structures/sempiternal_sanctum/purple_generic",
            "the_bumblezone:structures/sempiternal_sanctum/red_generic",
            "the_bumblezone:structures/sempiternal_sanctum/white_generic",
            "the_bumblezone:structures/sempiternal_sanctum/yellow_generic",
            "the_bumblezone:structures/spider_infested_bee_dungeon",
            "the_bumblezone:structures/subway_tunnel"
        ).addLoot(Item.of(item).withCount(1)).randomChance(0.03)
        event.addLootTableModifier(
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
        ).addLoot(Item.of(item).withCount(1)).randomChance(0.03)
        tables.forEach(table => {
            const chance = earlyTables[table]
            event.addLootTableModifier(table)
                .addLoot(Item.of(item).withCount(1))
                .randomChance(chance)
        })
    })
})
