# Exploration loot: which rewards need their own design?

**Build 131 classification, retained for comparison.** The [implemented reward plan](../scripts/loot/rewards.json) distinguishes 323 roles including the new placement variants. The two coven coffers, upper military tier and subway terminus now have their own discovery identities. See the [first-pass comparison](exploration-loot-research.md#first-pass-comparison). Start with the 74 unique definitions when discussing what makes an expedition worthwhile. Review the 41 special-purpose definitions for function first. That leaves 184 normal definitions, not 184 different supply lists to invent.

| Primary job | IDs | Decision rule |
| --- | ---: | --- |
| [Unique](#unique-definitions) | 74 | The container is a reason to seek out a particular place, reach a hidden spot or overcome an encounter. Design its prize for that destination. |
| [Special-purpose](#special-purpose-definitions) | 41 | Removing or substituting the contents can break a specific interaction, handoff, locator, configured conversion or payout. Establish that function before designing any extras. |
| [Normal](#normal-definitions) | 184 | The container stocks a room, occupation or repeatable cache. It can still have regional variants and occasional rare finds. |

**Classify the job, not the price of the item.** A hidden kitchen meal can be unique while an expensive item in a warehouse can be ordinary stock. On a ship, the captain’s personal hoard is unique, cargo is normal, and the navigation store is special-purpose. The same distinction separates the Licowitch Tower’s secret marker from the five ordinary markers in that very template.

Each of the **299** catalogued `container` IDs appears once in the lists below. When two roles overlap, a dedicated functional payout takes precedence. A secondary special roll does not reclassify the whole container. “Unique” does **not** mean one per world, one per site, a guaranteed rare item, or an item exclusive to that location. Count related containers together when judging a visit.

This is a design review of the [central definitions](../scripts/loot/README.md), pinned structure data, selected code paths and [Build 131 loaded baseline](../scripts/loot/loaded.lock.json). All 299 have loaded definitions. Only 212 have direct template placements in the graph; others include markers, generators, processors, conversion and event outputs. The 2,932 direct references are **template positions**, not confirmed generated containers or player rolls. The [Build 131 research](exploration-loot-research.md) separates saved placements in two retained fixtures from loaded pools, filter conflicts and estimated payouts. The links below open the exact authoring records. See also [shared uses and protected sub-rolls](#shared-uses-and-protected-sub-rolls) and [outside the 299](#outside-the-299).

## Reward categories and chest themes

**Proposal, not a loot change.** A category answers *why would I take this?* A theme answers *why is it here?* The container’s job (normal, unique or special-purpose) decides whether the find is ordinary stock, the reason for the trip or something the player needs for an interaction. These are design choices, not eight mandatory rolls per chest.

| Category | What the player gets in Better Content |
| --- | --- |
| Provisions | A meal now or food for the trip home. Kaleidoscope Cookery’s Egg Fried Rice and Better Industrial Heat’s Dried Cod serve different needs: [dried food spoils 90% slower](../kubejs/config/hover_annotations.json#L113). |
| Field equipment | A way to keep going: Better ReHooked’s Grapnel Bundle, a Better Mining Lamp or a [cold-insulating Wool Cap](../config/coldsweat/item.toml#L124). |
| Workshop salvage | A useful part rather than a completed machine. PneumaticCraft’s Pressure Tube and Pneumatic Cylinder both go into the [Rail Beetle’s Pneumatic Expansion Motor](../kubejs/data/kubejs/recipes/transport/thermal_pressure/better_rail_beetle/pneumatic_expansion_motor.json#L28); the player still needs the cradle, fitted parts and Airtight Machine Block. |
| Local ingredients | A reason to bring back unfamiliar materials. Hexerei’s Yellow Dock Leaves steep into Better Drinking Water’s Dockside Bitter. The Bumblezone’s Pollen Puff goes into both a Honey Compass and the pack’s [Create Mechanical Harvester](../kubejs/server_scripts/progression/85_dimension_font_ecology.js#L67). |
| Knowledge and navigation | A lead on the next expedition: a biome-labelled Cave Tablet, the shipwreck’s buried-treasure map or a Twilight Forest Maze Map Focus. Preserve the functions and data, not just the item ID. |
| Trade and valuables | Wares’ Sealed Delivery Agreement gives a specific trading opportunity. A Heart of the Sea has a choice of uses, including Cold Sweat’s Soulspring Lamp and Cataclysm’s Abyssal Sacrifice. No generic coin pool or free [credited-kill spirits](../kubejs/config/hover_annotations.json#L109). |
| Collectibles and minor finds | A souvenir or situational advantage. Bastille Blues and the Tasty disc fragments tell you where the player has been; Snowshoes help with a particular journey. |
| Power treasures | A lasting change to a build or the way a player explores: Relics’ Leather Belt adds relic capacity, Artifacts’ Cross Necklace extends protection after a hit, and the Mazebreaker changes how the player tackles the labyrinth. |

### Chest themes by location

**Existing** means a definition, modifier or script names the item, not that a player is guaranteed to receive it. **Propose** means the item exists in the pack but the placement is a design suggestion. Recipe outputs below explain why to take an ingredient; they are **not** additional drops.

| Location and theme | Existing evidence | Design choice |
| --- | --- | --- |
| [Mineshaft](../scripts/loot/locations/minecraft/mineshaft.json) · rail crew | Rails, coal, torches, [Block and Tackle](../kubejs/server_scripts/utility/21_starter_hook_loot.js) and the [marked starter Beetle](../kubejs/server_scripts/transport/20_found_better_rail_beetles.js). | Make a cart useful for laying track or getting out. **Propose:** an occasional Better Mining Lamp. Keep the Beetle’s one-time supplies, not an advanced drive. |
| [Fisher’s store](../scripts/loot/locations/minecraft/village.json#L172) and [shipwreck](../scripts/loot/locations/minecraft/shipwreck.json) · coastal trade | Fish at the village; [rope and rice](../scripts/loot/locations/farmersdelight.json#L231), [black tea](../scripts/loot/locations/thirst.json#L341) and Angler’s Gaff are supply-hold routes. Separate chart and valuables tables. | **Propose:** fresh catch ashore, [Dried Cod](../kubejs/server_scripts/progression/82_food_drying.js) aboard. Keep the chart → [buried treasure](../scripts/loot/locations/minecraft/other.json#L2) → Heart of the Sea journey. |
| [Snowy house](../scripts/loot/locations/minecraft/village.json#L471) · winter household | Coal, bread and beetroot soup. The [snowy-house Artifacts injection](../scripts/loot/locations/artifacts/injections.json#L213) is empty. | **Propose:** Wool Cap for cold, Snowshoes as a bonus for powder snow. Do not replace the igloo’s curing apple or assume More Artifacts’ Ice Crystal solves Cold Sweat. |
| [Cookery kitchen](../scripts/loot/locations/kaleidoscope_cookery.json) · pantry and cook’s stash | Five kitchen templates each distinguish ingredients and a random recipe from a concealed cache of dishes such as Egg Fried Rice or Seafood Miso Soup. | Keep the hidden meal special. Stock the pantry with oil, Red Chili and tomatoes, not new sources of [planting stock](progression.md#food-progression). |
| [Toolsmith](../scripts/loot/locations/minecraft/village.json#L684) and [mechanic](../scripts/loot/locations/pneumaticcraft.json) · two workshops | Toolsmith: Ratchet Reel and an Affixed Part Cache chance. Mechanic: basic tubes and cylinders. | Use Tinkers parts and Recasting Flux to distinguish a tool bench from a pressure workshop. The same cache already appears in 208 loaded container definitions; do not add a second roll. Preserve the [tablet and advanced tube removals](../kubejs/server_scripts/progression/82_pneumaticcraft_acquisition.js). |
| [Wares warehouse](../scripts/loot/locations/wares.json) and [Hexerei owl post](../scripts/loot/locations/hexerei.json) · deliveries | Paper, boxes and biome-specific agreements versus letters, packing material and possible satchels. | Preserve the encoded contracts and parcel contents. A warehouse offers work; a parcel tells you what someone sent. |
| [Hexerei nature coven](../scripts/loot/locations/hexerei.json#L328) · herbalist | Yellow Dock Leaves, Mandrake Root and sage. A separate [crow supply table](../scripts/loot/locations/hexerei.json#L227) carries the Crow Flute. | **Propose:** occasional Dockside Bitter beside the raw herb. Its drink profile clears one harmful effect. No generic vanilla potion pool. |
| [Goety monastery](../scripts/loot/locations/goety/chests.json#L1723) · crypt and inner chamber | Grave Dust contributes to the Grave Gloves ritual. Ectoplasm contributes to a Bygone Scroll. The separate [crypt tomb](../scripts/loot/locations/goety/chests.json#L583) has the Forbidden Fragment. | Keep ritual materials in the halls. **Propose:** Cross Necklace as a possible find at one confirmed inner-room prize position, not all twelve crypt references. Do not move the fragment or assume a boss kill. |
| [Bastille](../scripts/loot/locations/takesapillage.json) · occupied fort | Farm stores include bread, apples and bone meal. Central house and tower use a separate Bastille Blues roll. | Preserve ordinary stock alongside the collectible. Do not put the central prize in every [outpost](../scripts/loot/locations/minecraft/other.json#L661) or duplicate it in the other half of a double chest. |
| [Forgotten Ruins](../scripts/loot/locations/forgottenruins.json) · burial offerings and overgrown shrines | Anubis pieces in the burial chamber, Quetzalcoatl pieces in the corrupted garden, Exalted Aurum in the golem cache. | Keep these as three different collection goals. A player seeking another Anubis piece should look for tombs, not farm barrels. |
| [Alex’s Caves](../scripts/loot/locations/alexscaves/cabins.json) · field research | Each cabin tablet carries its own `CaveBiome`. The [Licowitch Tower](../scripts/loot/locations/alexscaves/other.json#L314) has hot chocolate in ordinary loot and Tasty disc fragments in both ordinary and secret loot. | Keep tablet identities. Count fragments across the tower: nine make the disc; one fragment is progress, not a complete secret-room prize. |
| [Ice dragon roost](../scripts/loot/locations/iceandfire.json#L1178) and [Amethyst Nest](../scripts/loot/locations/cataclysm.json#L397) · creature hoards | Manuscripts and sapphires versus Amethyst Crab Shells and meat. | Judge the find against the actual goal: three Manuscripts make an Ice and Fire Bestiary; eight shells make Bloom Stone Pauldrons. No need to give out the finished gear. |
| [Bumblezone pirate ship](../scripts/loot/locations/the_bumblezone/structures.json#L3107) · hive cargo | Bee Bread, Bee Soup and Pollen Puffs in storage. A separate [navigation cache](../scripts/loot/locations/the_bumblezone/structures.json#L3208) carries locator functions. | Puffs are useful cargo even for a Create player. Protect destinations on the special compasses; a plain compass is not equivalent. |
| [Twilight Forest labyrinth](../scripts/loot/locations/twilightforest.json#L1395) · expedition trail and vault | Maze Wafers, Red Thread and a possible Maze Map Focus in rooms; [Mazebreaker](../scripts/loot/locations/twilightforest.json#L1651) in the jackpot table. | A focus plus eight paper makes a Blank Maze Map. Keep help exploring the maze distinct from the reason to find the vault. |
| [Deep Void](../scripts/loot/locations/the_deep_void.json#L321) · survival and rare minerals | The common Grimberry entry gives 2–10 when selected. Two berries and a bottle make Grimberry Juice. The treasure table has Onyx and Lavendite, both used in Ferryman’s Lantern. | Keep the useful berry stack intact. **Propose:** consider the existing Sorrow trim for the trapped monolith if a dedicated find is wanted; it currently belongs to the broad treasure pool. |
| [Fallout industrial stores](../scripts/loot/locations/fallout_wastelands_.json#L785) · electrical salvage | Copper Wires and Fission Batteries. The former are an ingredient in the latter. | A workshop can offer a useful subassembly or the finished battery. Keep these distinct from the food and hospital stores. |

### Two tiers for accessories

**Power treasures compete for a prize; minor finds do not.** This is an authoring rule, not a new item rarity. Judge Relics after attainable upgrades. See the [item-by-item recommendations and native selectors](exploration-loot-research.md#accessory-decisions). A hidden meal or music disc can still be a unique discovery without conferring power.

| Source | Evidence and proposed treatment |
| --- | --- |
| Artifacts | The [picker](../scripts/loot/locations/artifacts/campsite.json#L2) gives all 17 entries equal weight, including Cross Necklace and Lucky Scarf (power) alongside Snowshoes and Whoopee Cushion (bonus). The campsite and mimic share this helper. Do not edit it globally to fix a chest. Crystal Heart is in a [different injection](../scripts/loot/locations/artifacts/injections.json#L65) without an active caller in the audit; it is **not** a confirmed End City prize. |
| Relics | The pinned `LootCollections` match table IDs, not room names. Leather Belt → `VILLAGE`, Drowned Belt → `AQUATIC`, Holy Locket → `DESERT`. All merit power review. **Propose:** Drowned Belt for a distinct Sunken City treasury role. The city’s current `simple_dungeon` ID does not match `AQUATIC`. A Holy Locket in a monastery would also be a new assignment, not its native theme. |
| More Artifacts | Build 131 loaded Ruby Ring in Bastion other and treasure, Cobalt Shield in simple dungeon and Ice Crystal in igloo. Damage scaling and knockback immunity are power candidates; freezing immunity is situational. Do not add duplicate chances on top of [the existing hook](../scripts/loot/hooks.json#L57) or restore the quarantined Recall Potion. |

**Evidence boundary.** Item IDs, loaded tables and the cited individual recipe inputs were checked against historical Build 131 snapshot `f1279178a2e962bfc3fcf92d` (`registries.json`, `loot.json`, `recipes.json`) and the pack sources. The recipe export has eight partial rows; this is not a complete progression audit. [The catalogue](../scripts/loot/README.md) also records contributors outside the loaded JSON. Check [shared placements](#when-to-split-a-shared-definition), progression filters and actual opens before changing any rewards. No fresh gameplay observations or approved redirects are implied.

## Special-purpose definitions

### Navigation, discoveries and contracts

| Definition | Why it belongs here |
| --- | --- |
| [`minecraft:chests/shipwreck_map`](../scripts/loot/locations/minecraft/shipwreck.json#L2) | Shipwreck chart room. A separate map roll runs the buried-treasure locator and sets the map name. Also used by Cataclysm and Kaisyn. |
| [`goety:chests/crypt_book`](../scripts/loot/locations/goety/chests.json#L357) | Goety crypt book room. The lead can be an Ancient City locator, a haunting scroll or an empty choice. The locator’s only named target is [disabled](../config/structurify.json#L121). Ordinary maps in the stationery pool are different. |
| [`goety:chests/dark_manor_treasure`](../scripts/loot/locations/goety/chests.json#L1103) | Dark Manor treasury. Also a unique prize, but one whole roll chooses a Blighted Shack or woodland mansion locator. Preserve both destinations and the extra plushie call. |
| [`alexscaves:chests/underground_cabin_abyssal_chasm`](../scripts/loot/locations/alexscaves/cabins.json#L90)<br>[`alexscaves:chests/underground_cabin_candy_cavity`](../scripts/loot/locations/alexscaves/cabins.json#L137)<br>[`alexscaves:chests/underground_cabin_forlorn_hollows`](../scripts/loot/locations/alexscaves/cabins.json#L184)<br>[`alexscaves:chests/underground_cabin_magnetic_caves`](../scripts/loot/locations/alexscaves/cabins.json#L231)<br>[`alexscaves:chests/underground_cabin_primordial_caves`](../scripts/loot/locations/alexscaves/cabins.json#L278)<br>[`alexscaves:chests/underground_cabin_toxic_caves`](../scripts/loot/locations/alexscaves/cabins.json#L325) | Six underground cabin variants. The cabin code selects the biome; each table mixes a shared cabin helper with a tablet carrying that biome’s `CaveBiome` tag and a separate optional cave book. Neither item is a guaranteed find. |
| [`creatingspace:crashed_rocket_loot`](../scripts/loot/locations/creatingspace.json#L58) | Crashed rocket. A design blueprint roll carries the design type and ID in NBT. Nickel is incidental. |
| [`creatingspace:abandoned_moon_base_loot`](../scripts/loot/locations/creatingspace.json#L2) | **Unconfirmed placement.** Moon-base blueprint selector has the same job as the rocket, but no direct site was established. |
| [`the_bumblezone:structures/cell_maze/throne`](../scripts/loot/locations/the_bumblezone/structures.json#L1705) | Cell Maze **start-room processor**, not a royal treasury. A dedicated honey compass points toward a throne; the optional Sanctum compass helper is separate. |
| [`the_bumblezone:structures/hive_voyager`](../scripts/loot/locations/the_bumblezone/structures.json#L2300) | Hive Voyager navigation cache. Multiple compass rolls, including the distinct `guarantee_compasses` helper. |
| [`the_bumblezone:structures/pirate_ship/storage_compass`](../scripts/loot/locations/the_bumblezone/structures.json#L3208) | Pirate ship navigation store. Dedicated locator compasses and a map choice including `pirate_locating`; separate from cargo and captain’s loot. |
| [`wares:chests/village/desert_warehouse`](../scripts/loot/locations/wares.json#L2)<br>[`wares:chests/village/plains_warehouse`](../scripts/loot/locations/wares.json#L101)<br>[`wares:chests/village/savanna_warehouse`](../scripts/loot/locations/wares.json#L200)<br>[`wares:chests/village/snowy_warehouse`](../scripts/loot/locations/wares.json#L299)<br>[`wares:chests/village/taiga_warehouse`](../scripts/loot/locations/wares.json#L398) | Warehouse contract sources. Sealed buy/sell agreements encode biome-specific payment and request tables, quantities and experience. Keep the empty alternative. The trade and package helpers are not extra exploration chests. |
| [`hexerei:chests/courier_package`](../scripts/loot/locations/hexerei.json#L2) | Owl post office. Four actual courier packages with a packing-material roll and a contents roll. Treat as parcels rather than ordinary barrels. |

### Keys, progression and encounters

| Definition | Why it belongs here |
| --- | --- |
| [`bloodmagic:chests/simple_dungeon/entrance_chest`](../scripts/loot/locations/bloodmagic/simple_dungeon.json#L324) | Blood Magic entrance: dedicated Simple Key roll plus a [dynamic-drop request](exploration-loot-research.md#where-apparent-rewards-go-elsewhere-or-nowhere), not a guaranteed dungeon draw. **Key quarantined.** |
| [`bloodmagic:chests/standard_dungeon/mines_key`](../scripts/loot/locations/bloodmagic/standard_dungeon.json#L1752) | Dungeon-to-mines route: dedicated `mineentrancekey` roll. **Key quarantined.** |
| [`bloodmagic:chests/mines/mine_key_loot`](../scripts/loot/locations/bloodmagic/mines.json#L621) | Mine entrance: dedicated `minekey` roll, distinct from the entrance key above. **Key quarantined.** |
| [`goety:gameplay/void_spawner_key`](../scripts/loot/locations/goety/gameplay.json#L196)<br>[`goety:gameplay/void_spawner_loot`](../scripts/loot/locations/goety/gameplay.json#L205) | Goety Final Terminal spawners eject a Void Key **or** the alternate supply reward. Both are in `loot_tables_to_eject` in the Blastling, Endermite, Snareling and Watchling templates. These are paired event choices, not two chests. |
| [`goety:gameplay/void_vault_reward`](../scripts/loot/locations/goety/gameplay.json#L269) | Goety `VoidVaultConfig` reward. Selects from common, rare and optional unique helpers; these are one vault payout, not three additional destinations. |
| [`twilightforest:chests/darktower_key`](../scripts/loot/locations/twilightforest.json#L511) | Dark Tower key chest: dedicated Tower Key roll in addition to the room loot. |
| [`twilightforest:chests/quest_grove_dropper`](../scripts/loot/locations/twilightforest.json#L1684) | Quest Grove dropper: coloured wool for the Quest Ram interaction, not a reward chest. |
| [`twilightforest:chests/troll_garden`](../scripts/loot/locations/twilightforest.json#L2500) | Troll garden: dedicated Uberous Soil and Magic Beans rolls for the climb, not just a farm barrel. |
| [`twilightforest:chests/troll_vault_with_lamp`](../scripts/loot/locations/twilightforest.json#L2612) | Lamp-bearing Troll Vault: calls the ordinary vault table, then adds the Lamp of Cinders. The base vault must not acquire the lamp. |
| [`twilightforest:chests/darktower_boss`](../scripts/loot/locations/twilightforest.json#L385) | Ur-Ghast trophy, carminite and fiery tears. Also a boss prize. **Verify active award path** before treating this loaded definition as a placed chest. |
| [`twilightforest:chests/stronghold_boss`](../scripts/loot/locations/twilightforest.json#L1717) | Knight Phantom trophy and Phantom armour. Also a boss prize. All three choices in its four-roll Knightmetal equipment pool are filter targets. |
| [`minecraft:chests/igloo_chest`](../scripts/loot/locations/minecraft/other.json#L454) | Igloo basement: separate golden apple for the curing setup. Also referenced by backpack defaults. |
| [`minecraft:chests/spawn_bonus_chest`](../scripts/loot/locations/minecraft/other.json#L901) | Starting supplies rather than a treasure tier. Quark also uses this ID for a dungeon connector barrel. Both opening tool pools target filtered items. |
| [`lootr:chests/elytra`](../scripts/loot/locations/lootr.json#L2) | Lootr’s End ship item-frame conversion, not the ordinary End City chest. `convert_elytras` is enabled, but the sole base item is globally filtered. Extra loaded pools do not fulfil that role. |

### Puzzle outputs

| Definition | Why it belongs here |
| --- | --- |
| [`the_bumblezone:structures/gazebuzz_cluster/gold_plates_reward`](../scripts/loot/locations/the_bumblezone/structures.json#L2046) | Gazebuzz gold-plate payout. Two dispenser references; the table selects a diamond. |
| [`the_bumblezone:structures/gazebuzz_cluster/potions_reward`](../scripts/loot/locations/the_bumblezone/structures.json#L2056)<br>[`the_bumblezone:structures/gazebuzz_cluster/targets_reward`](../scripts/loot/locations/the_bumblezone/structures.json#L2066) | **Unconfirmed placement.** Gazebuzz potion and target payouts select a diamond or a diamond/emerald choice respectively. Loaded definitions, not proof that either puzzle calls them. |
| [`the_bumblezone:structures/sempiternal_sanctum/puzzle_treasure`](../scripts/loot/locations/the_bumblezone/sanctum.json#L1051) | Sanctum puzzle output. 102 template references, all dispensers. The only base entry is filtered netherite scrap. |
| [`the_bumblezone:structures/sempiternal_sanctum/sentry_puzzle_treasure`](../scripts/loot/locations/the_bumblezone/sanctum.json#L1319) | Sanctum sentry puzzle output. 36 chest/dispenser references. Same single filtered entry. |
| [`the_bumblezone:structures/sempiternal_sanctum/sudoku_success`](../scripts/loot/locations/the_bumblezone/sanctum.json#L1355) | Sanctum Sudoku success output. 24 dispenser references. Same single filtered entry. The failure route is separate and outside the 299. |

## Unique definitions

### Vanilla and Born in Chaos

| Definition | Why it belongs here |
| --- | --- |
| [`minecraft:chests/ancient_city`](../scripts/loot/locations/minecraft/ancient_city.json#L2) | Ancient City expedition: echo shards, disc fragments and city trims. **Shared:** The Deep Void also uses it. Not the ice-box provisions. |
| [`minecraft:chests/bastion_bridge`](../scripts/loot/locations/minecraft/bastion.json#L2) | Bastion bridge entrance cache, with its own lodestone roll. Not every rampart chest. |
| [`minecraft:chests/bastion_treasure`](../scripts/loot/locations/minecraft/bastion.json#L565) | Central Bastion treasury. Keep separate from bridge, stable and general stores. The dedicated upgrade-template roll is a filter target. |
| [`minecraft:chests/buried_treasure`](../scripts/loot/locations/minecraft/other.json#L2) | Destination of the buried-treasure hunt. The Heart of the Sea has its own roll; the locator belongs upstream, not here. |
| [`minecraft:chests/desert_pyramid`](../scripts/loot/locations/minecraft/other.json#L94) | Desert pyramid treasure chamber, including the Dune trim route. **Shared:** Cataclysm and Kaisyn. A Blood Magic crypt names it in a dynamic-drop request. |
| [`minecraft:chests/end_city_treasure`](../scripts/loot/locations/minecraft/other.json#L220) | End City treasure markers, including the Spire trim. **Shared:** Cataclysm prison/citadel placements. Separate from Lootr’s frame conversion. |
| [`minecraft:chests/jungle_temple`](../scripts/loot/locations/minecraft/other.json#L500) | Jungle temple puzzle/trap treasure, including the Wild trim. Not the trap dispenser. |
| [`minecraft:chests/shipwreck_treasure`](../scripts/loot/locations/minecraft/shipwreck.json#L414) | Shipwreck valuables compartment. **Shared:** also used on other ships, in the Sunken City and by drowned backpack defaults. Not the map or supply hold. |
| [`minecraft:chests/stronghold_library`](../scripts/loot/locations/minecraft/stronghold.json#L153) | Stronghold library’s knowledge cache and dedicated Eye trim roll. **Shared:** Kaisyn buildings. A Blood Magic library names it in a dynamic-drop request. |
| [`minecraft:chests/woodland_mansion`](../scripts/loot/locations/minecraft/other.json#L1013) | Woodland mansion discovery chests, including secret-room markers. Not every marker is secret. A Goety injection also carries a Blighted Shack map. |
| [`minecraft:chests/chest_level_3`](../scripts/loot/locations/minecraft/born_in_chaos.json#L509) | Born in Chaos: the highest Dark Tower reward tier, two chests in the tower template. Lower floors use other IDs. |
| [`minecraft:chests/firewell_d`](../scripts/loot/locations/minecraft/born_in_chaos.json#L825) | Born in Chaos: the lone Firewell cache at the base of the structure, with a distinct dark-metal and fire-dust selection. |

### Dungeons, ruins and hidden caches

| Definition | Why it belongs here |
| --- | --- |
| [`aether:chests/dungeon/bronze/bronze_dungeon_reward`](../scripts/loot/locations/aether/bronze.json#L212)<br>[`aether:chests/dungeon/silver/silver_dungeon_reward`](../scripts/loot/locations/aether/silver.json#L305)<br>[`aether:chests/dungeon/gold/gold_dungeon_reward`](../scripts/loot/locations/aether/gold.json#L2) | Aether Bronze, Silver and Gold boss-room treasure markers. Keep the three reward tiers distinct from ordinary side rooms and their nested selection tables. |
| [`alexscaves:chests/licowitch_tower_secret`](../scripts/loot/locations/alexscaves/other.json#L407) | Alex’s Caves: the `secret_loot_chest` marker, distinct from the five ordinary Licowitch Tower markers. Retain Candy Cavity tablet data. |
| [`artifacts:chests/campsite_chest`](../scripts/loot/locations/artifacts/campsite.json#L583) | Artifacts campsite’s prize chest, contrasted with its supply barrel. The artifact helper is a conditional roll, not a guarantee. |
| [`bloodmagic:chests/standard_dungeon/great_loot`](../scripts/loot/locations/bloodmagic/standard_dungeon.json#L1211) | Blood Magic challenge-tower upper reward. **Shared:** also three antechamber placements; not evidence that every chest follows a challenge. |
| [`cataclysm:chests/abandoned_treasure`](../scripts/loot/locations/cataclysm.json#L90) | Cataclysm abandoned spire/temple treasure tier with a separate ring/amulet chance; distinct from `abandoned`. |
| [`cataclysm:chests/acropolis_treasure`](../scripts/loot/locations/cataclysm.json#L204) | Cataclysm acropolis treasure, including Lacrima. Distributed across 18 template pieces, not one final chest. |
| [`cataclysm:chests/amethyst_nest_chest`](../scripts/loot/locations/cataclysm.json#L397) | Cataclysm amethyst nest caches: crab materials and a separate shard roll. Two placements in the nest. |
| [`cataclysm:chests/desert_treasure`](../scripts/loot/locations/cataclysm.json#L501) | Cataclysm desert treasure: dedicated skull/ankh chance alongside the trim. Shared across desert sites. |
| [`cataclysm:chests/frosted_prison_treasure`](../scripts/loot/locations/cataclysm.json#L568) | Cataclysm Frosted Prison treasure tier. Other prison rooms also use vanilla End City loot, which is not owned here. |
| [`forgottenruins:chest/burial_chamber`](../scripts/loot/locations/forgottenruins.json#L2) | Forgotten Ruins burial chamber. Named offerings, ceremonial outfits and a separate Anubis piece roll. One whole ceremonial equipment pool conflicts with filters. |
| [`forgottenruins:chest/corrupted_garden`](../scripts/loot/locations/forgottenruins.json#L222) | Corrupted garden: dedicated themed apparel including Quetzalcoatl pieces, not ordinary farm stores. All four tool choices are filter targets. |
| [`forgottenruins:chest/sacred_ruin`](../scripts/loot/locations/forgottenruins.json#L555) | Sacred ruin hoard: a separate Holy/Iron Plate equipment selection, distinct from general salvage. |
| [`forgottenruins:chest/sanctuary_golem`](../scripts/loot/locations/forgottenruins.json#L857) | Swamp sanctuary’s golem cache: circuitry, copper and an Exalted Aurum selection. |
| [`kaleidoscope_cookery:chest/village_hide_chest`](../scripts/loot/locations/kaleidoscope_cookery.json#L186) | Kaleidoscope Cookery: concealed prepared-meal cache, separate from the ingredient chest in all five kitchen templates. A discovery need not contain expensive gear. |
| [`savage_and_ravage:chests/enclosure`](../scripts/loot/locations/savage_and_ravage.json#L2) | Savage & Ravage enclosure feature: its own cache of plating and creeper spores. |
| [`takesapillage:chests/bastille/center`](../scripts/loot/locations/takesapillage.json#L2) | Bastille central house/tower prize. The Bastille Blues disc has a dedicated 0–1 roll, not a guarantee. |
| [`takesapillage:chests/bastille/church`](../scripts/loot/locations/takesapillage.json#L84) | Bastille church: a separate totem, disc or ravager horn selection, distinct from the brewing stock. |
| [`the_deep_void:chests/cult_temple`](../scripts/loot/locations/the_deep_void.json#L2) | Deep Void cult temple cache: cult apparel and Scare trim, distinct from widely shared Void treasure. |

### Goety landmarks

| Definition | Why it belongs here |
| --- | --- |
| [`goety:chests/assembly_treasure`](../scripts/loot/locations/goety/chests.json#L2) | Black Assembly’s single treasury placement, separate from ordinary Nether supplies. Review cuts to its high-tier items. |
| [`goety:chests/blacksmith_treasure`](../scripts/loot/locations/goety/chests.json#L222) | Ominous blacksmith treasure, not the material stock. Five placements share the valuables and plushie route. |
| [`goety:chests/crypt_tomb`](../scripts/loot/locations/goety/chests.json#L583) | Crypt tomb: dedicated Forbidden Fragment plus scroll and Cursed Paladin gear opportunities. Distinct from the urns and book room. |
| [`goety:chests/graveyard_treasure`](../scripts/loot/locations/goety/chests.json#L1338) | Graveyard basement/treasure cache: Forbidden Piece chance and shared plushie helper. |
| [`goety:chests/shack_treasure`](../scripts/loot/locations/goety/chests.json#L2339) | Blighted Shack prize chest: one house placement, separate from its attic and basement. Keep the plushie call and existing restrictions. |
| [`goety:chests/shrine_treasure`](../scripts/loot/locations/goety/chests.json#L2650) | Wind Shrine main tower: a dedicated Mistral Scroll and separate valuables. The other rooftop chests use `shrine_loot`. |
| [`goety:chests/sorcerous_keep_treasure`](../scripts/loot/locations/goety/chests.json#L3042) | Sorcerous Keep treasury: two placements with magical materials and a plushie call, not the keep’s food or work areas. |
| [`goety:chests/spider_den_treasure`](../scripts/loot/locations/goety/chests.json#L3270) | Spider Den boss-room cache: dedicated mineral and experience rolls, not the surrounding sacs. |

### Ice and Fire

| Definition | Why it belongs here |
| --- | --- |
| [`iceandfire:chest/fire_dragon_female_cave`](../scripts/loot/locations/iceandfire.json#L71)<br>[`iceandfire:chest/fire_dragon_male_cave`](../scripts/loot/locations/iceandfire.json#L194)<br>[`iceandfire:chest/fire_dragon_roost`](../scripts/loot/locations/iceandfire.json#L378) | Fire dragon hoards: female cave, male cave and roost. Three generator choices, not a single chest per dragon. |
| [`iceandfire:chest/ice_dragon_female_cave`](../scripts/loot/locations/iceandfire.json#L871)<br>[`iceandfire:chest/ice_dragon_male_cave`](../scripts/loot/locations/iceandfire.json#L994)<br>[`iceandfire:chest/ice_dragon_roost`](../scripts/loot/locations/iceandfire.json#L1178) | Ice dragon hoards: female cave, male cave and roost. Sapphire-bearing regional variants. |
| [`iceandfire:chest/lightning_dragon_female_cave`](../scripts/loot/locations/iceandfire.json#L1301)<br>[`iceandfire:chest/lightning_dragon_male_cave`](../scripts/loot/locations/iceandfire.json#L1436)<br>[`iceandfire:chest/lightning_dragon_roost`](../scripts/loot/locations/iceandfire.json#L1627) | Lightning dragon hoards: female cave, male cave and roost. Amethyst-bearing regional variants. |
| [`iceandfire:chest/cyclops_cave`](../scripts/loot/locations/iceandfire.json#L2) | Cyclops lair cache. The current contents lean toward sheep supplies; the encounter rather than current value motivates this classification. |
| [`iceandfire:chest/hydra_cave`](../scripts/loot/locations/iceandfire.json#L702) | Hydra lair hoard placed by the Hydra cave generator. |
| [`iceandfire:chest/graveyard`](../scripts/loot/locations/iceandfire.json#L501) | Graveyard ghost chest. A specific special container in the graveyard template, not ordinary graveyard clutter. |
| [`iceandfire:chest/mausoleum_chest`](../scripts/loot/locations/iceandfire.json#L1762) | Mausoleum relic hoard, including Dread Shards and dragon materials. Eighteen references in the building; judge the whole visit. |
| [`iceandfire:chest/myrmex_loot_chest`](../scripts/loot/locations/iceandfire.json#L2251) | Myrmex nest valuables cache, separate from the generator’s two food tables and refuse table. |

### The Bumblezone

| Definition | Why it belongs here |
| --- | --- |
| [`the_bumblezone:structures/ancient_hoops`](../scripts/loot/locations/the_bumblezone/structures.json#L2) | Ancient Hoops elevated caches, including the broken variants. Distinctive flight-themed selection; not proof of completing a course. |
| [`the_bumblezone:structures/candle_parkour_top`](../scripts/loot/locations/the_bumblezone/structures.json#L889) | Candle parkour summit. Dedicated locating compass and chestplate rolls; the intermediate caches use `candle_parkour`. |
| [`the_bumblezone:structures/cell_maze/rare`](../scripts/loot/locations/the_bumblezone/structures.json#L1406) | Cell Maze rare-room treasure tier, not the 140 common placements. Repeated across three templates, not a single jackpot. |
| [`the_bumblezone:structures/hive_temple`](../scripts/loot/locations/the_bumblezone/structures.json#L2084) | Hive Temple caches: a temple expedition reward spread across five cocoons. Keep compass mechanics separate. |
| [`the_bumblezone:structures/phantasm_aviary/tips`](../scripts/loot/locations/the_bumblezone/structures.json#L2877) | Phantasm Aviary high caches. Eight cocoon positions in the body template with flight-themed loot; not a written hint or required key. |
| [`the_bumblezone:structures/pirate_ship/captain`](../scripts/loot/locations/the_bumblezone/structures.json#L3026) | Pirate captain’s personal hoard. Three adjacent cocoons; cargo and navigation stores have different jobs. |
| [`the_bumblezone:structures/throne_pillar`](../scripts/loot/locations/the_bumblezone/structures.json#L4016) | Throne Pillar royal chamber: four cocoon placements, distinct from the Cell Maze table that points towards a throne. |

### Twilight Forest

| Definition | Why it belongs here |
| --- | --- |
| [`twilightforest:chests/aurora_room`](../scripts/loot/locations/twilightforest.json#L140) | Aurora prize room, including a Glass Sword chance. The ice tower also uses a separate general cache. |
| [`twilightforest:chests/well`](../scripts/loot/locations/twilightforest.json#L2688)<br>[`twilightforest:chests/fancy_well`](../scripts/loot/locations/twilightforest.json#L613) | Concealed well-bottom finds. The simple and fancy wells have different markers and rewards; only the latter offers the Steps disc. |
| [`twilightforest:chests/graveyard`](../scripts/loot/locations/twilightforest.json#L825) | Graveyard discovery: Moon Dial and transformation rewards. Not every basement or tree cache is a grave. |
| [`twilightforest:chests/hedge_maze`](../scripts/loot/locations/twilightforest.json#L886) | Hedge Maze encounter reward, with a Motion disc opportunity. No claim that reaching the exit is required. |
| [`twilightforest:chests/hill_1`](../scripts/loot/locations/twilightforest.json#L997)<br>[`twilightforest:chests/hill_2`](../scripts/loot/locations/twilightforest.json#L1090)<br>[`twilightforest:chests/hill_3`](../scripts/loot/locations/twilightforest.json#L1183) | Small, medium and large Hollow Hill expeditions. Distinct size-specific selections and discs; several chests can pay out per hill. |
| [`twilightforest:chests/labyrinth_room`](../scripts/loot/locations/twilightforest.json#L1395) | Labyrinth chamber prize and a possible Maze Map Focus. **Shared** by boss and spawner-chest room code, not boss-exclusive. |
| [`twilightforest:chests/labyrinth_vault`](../scripts/loot/locations/twilightforest.json#L1484) | Labyrinth vault hoard. Also called by the jackpot; changing the base affects both. |
| [`twilightforest:chests/labyrinth_vault_jackpot`](../scripts/loot/locations/twilightforest.json#L1651) | Vault jackpot adds the enchanted Mazebreaker to the base vault. Keep the extra find on this branch alone. |
| [`twilightforest:chests/stronghold_room`](../scripts/loot/locations/twilightforest.json#L1937) | Stronghold treasure room: a separate room reward, not the general cache or Knight Phantom trophy route. |
| [`twilightforest:chests/troll_vault`](../scripts/loot/locations/twilightforest.json#L2564) | Troll Vault base hoard. Both a direct choice and nested under the Lamp variant; the progression item belongs only to the latter. |

## Normal definitions

### Reusable roles, not one generic chest

These are the remaining 184 IDs. The grouping is for discussion, not a proposal to merge their contents.

**Aether side rooms and ruined-portal supplies.** Do not substitute the boss reward helpers.

- [`aether:chests/dungeon/bronze/bronze_dungeon`](../scripts/loot/locations/aether/bronze.json#L2)
- [`aether:chests/dungeon/silver/silver_dungeon`](../scripts/loot/locations/aether/silver.json#L2)
- [`aether:chests/ruined_portal`](../scripts/loot/locations/aether/portal.json#L2)

**Alex’s Caves regional ruins, homes, ordinary tower and hut.** Retain biome tablet data where present. Only the tower’s secret marker gets the bespoke cache.

- [`alexscaves:chests/abyssal_ruins`](../scripts/loot/locations/alexscaves/other.json#L2)
- [`alexscaves:chests/caveman_house`](../scripts/loot/locations/alexscaves/other.json#L100)
- [`alexscaves:chests/forlorn_ruins`](../scripts/loot/locations/alexscaves/other.json#L198)
- [`alexscaves:chests/gingerbread_town`](../scripts/loot/locations/alexscaves/other.json#L268)
- [`alexscaves:chests/licowitch_tower`](../scripts/loot/locations/alexscaves/other.json#L314)
- [`alexscaves:chests/magnetic_ruins`](../scripts/loot/locations/alexscaves/other.json#L465)
- [`alexscaves:chests/toxic_ruins`](../scripts/loot/locations/alexscaves/other.json#L593)
- [`alexscaves:chests/witch_hut`](../scripts/loot/locations/alexscaves/other.json#L675)

**Artifacts campsite stores and their material helpers.**

- [`artifacts:chests/campsite_barrel`](../scripts/loot/locations/artifacts/campsite.json#L102)

**Blood Magic mine salvage, provisions, ore and workshop stock.**

- [`bloodmagic:chests/mines/decent_loot`](../scripts/loot/locations/bloodmagic/mines.json#L2)
- [`bloodmagic:chests/mines/food_loot`](../scripts/loot/locations/bloodmagic/mines.json#L417)
- [`bloodmagic:chests/mines/ore_loot`](../scripts/loot/locations/bloodmagic/mines.json#L1047)
- [`bloodmagic:chests/mines/smithy_loot`](../scripts/loot/locations/bloodmagic/mines.json#L1379)

**Blood Magic themed rooms and supplies.** Check the custom vanilla table references below.

- [`bloodmagic:chests/simple_dungeon/bastion`](../scripts/loot/locations/bloodmagic/simple_dungeon.json#L2)
- [`bloodmagic:chests/simple_dungeon/crypt`](../scripts/loot/locations/bloodmagic/simple_dungeon.json#L63)
- [`bloodmagic:chests/simple_dungeon/farm_parts`](../scripts/loot/locations/bloodmagic/simple_dungeon.json#L353)
- [`bloodmagic:chests/simple_dungeon/farm_tools`](../scripts/loot/locations/bloodmagic/simple_dungeon.json#L484)
- [`bloodmagic:chests/simple_dungeon/food`](../scripts/loot/locations/bloodmagic/simple_dungeon.json#L588)
- [`bloodmagic:chests/simple_dungeon/library`](../scripts/loot/locations/bloodmagic/simple_dungeon.json#L628)
- [`bloodmagic:chests/simple_dungeon/nether`](../scripts/loot/locations/bloodmagic/simple_dungeon.json#L676)
- [`bloodmagic:chests/simple_dungeon/potion_ingredients`](../scripts/loot/locations/bloodmagic/simple_dungeon.json#L743)
- [`bloodmagic:chests/simple_dungeon/simple_armoury`](../scripts/loot/locations/bloodmagic/simple_dungeon.json#L910)
- [`bloodmagic:chests/simple_dungeon/simple_blacksmith`](../scripts/loot/locations/bloodmagic/simple_dungeon.json#L1246)

**Blood Magic standard room grades, including a secondary Simple Key chance in `poor_loot`.**

- [`bloodmagic:chests/standard_dungeon/decent_alchemy`](../scripts/loot/locations/bloodmagic/standard_dungeon.json#L2)
- [`bloodmagic:chests/standard_dungeon/decent_loot`](../scripts/loot/locations/bloodmagic/standard_dungeon.json#L194)
- [`bloodmagic:chests/standard_dungeon/decent_smithy`](../scripts/loot/locations/bloodmagic/standard_dungeon.json#L470)
- [`bloodmagic:chests/standard_dungeon/enchanting_loot`](../scripts/loot/locations/bloodmagic/standard_dungeon.json#L941)
- [`bloodmagic:chests/standard_dungeon/poor_loot`](../scripts/loot/locations/bloodmagic/standard_dungeon.json#L2084)
- [`bloodmagic:chests/standard_dungeon/strong_alchemy`](../scripts/loot/locations/bloodmagic/standard_dungeon.json#L2212)

**Cataclysm abandoned-site stores, distinct from its higher treasure tier.**

- [`cataclysm:chests/abandoned`](../scripts/loot/locations/cataclysm.json#L2)

**Fallout Wastelands faction stores, lockers, supplies and salvage.** Even tier 3 is shared among train, base and shipwreck. Inspect those three sites individually before calling any one an encounter prize.

- [`fallout_wastelands_:chests/ammotier_1`](../scripts/loot/locations/fallout_wastelands_.json#L2)
- [`fallout_wastelands_:chests/bo_stier_1`](../scripts/loot/locations/fallout_wastelands_.json#L91)
- [`fallout_wastelands_:chests/cannibaltier_1`](../scripts/loot/locations/fallout_wastelands_.json#L149)
- [`fallout_wastelands_:chests/civiliantier_1`](../scripts/loot/locations/fallout_wastelands_.json#L237)
- [`fallout_wastelands_:chests/factorytier_1`](../scripts/loot/locations/fallout_wastelands_.json#L498)
- [`fallout_wastelands_:chests/foodtier_1`](../scripts/loot/locations/fallout_wastelands_.json#L622)
- [`fallout_wastelands_:chests/hospitaltier_1`](../scripts/loot/locations/fallout_wastelands_.json#L745)
- [`fallout_wastelands_:chests/industrialtier_1`](../scripts/loot/locations/fallout_wastelands_.json#L785)
- [`fallout_wastelands_:chests/lobocheststier_1`](../scripts/loot/locations/fallout_wastelands_.json#L946)
- [`fallout_wastelands_:chests/militarytier_1`](../scripts/loot/locations/fallout_wastelands_.json#L1125)
- [`fallout_wastelands_:chests/militarytier_2`](../scripts/loot/locations/fallout_wastelands_.json#L1231)
- [`fallout_wastelands_:chests/militarytier_3`](../scripts/loot/locations/fallout_wastelands_.json#L1307)
- [`fallout_wastelands_:chests/raider`](../scripts/loot/locations/fallout_wastelands_.json#L1425)
- [`fallout_wastelands_:chests/raiderchest`](../scripts/loot/locations/fallout_wastelands_.json#L1482)
- [`fallout_wastelands_:chests/raidertier_1`](../scripts/loot/locations/fallout_wastelands_.json#L1582)
- [`fallout_wastelands_:chests/scavangertier_1`](../scripts/loot/locations/fallout_wastelands_.json#L1725)
- [`fallout_wastelands_:chests/sciencetier_1`](../scripts/loot/locations/fallout_wastelands_.json#L1801)
- [`fallout_wastelands_:chests/scraptier_1`](../scripts/loot/locations/fallout_wastelands_.json#L1872)
- [`fallout_wastelands_:chests/trashtier_1`](../scripts/loot/locations/fallout_wastelands_.json#L1954)

**Forgotten Ruins salvage, farming and provisions.** The farm tool selection is entirely targeted by the current filters.

- [`forgottenruins:chest/exterior`](../scripts/loot/locations/forgottenruins.json#L424)
- [`forgottenruins:chest/farming`](../scripts/loot/locations/forgottenruins.json#L453)
- [`forgottenruins:chest/interior`](../scripts/loot/locations/forgottenruins.json#L521)

**Goety stock, crypt side rooms, urns, manor stores, graveyard and monastery rooms.** Boss-room overlap is flagged below.

- [`goety:chests/blacksmith_loot`](../scripts/loot/locations/goety/chests.json#L152)
- [`goety:chests/crypt_loot`](../scripts/loot/locations/goety/chests.json#L427)
- [`goety:chests/crypt_urn`](../scripts/loot/locations/goety/chests.json#L686)
- [`goety:chests/dark_manor_apothecary`](../scripts/loot/locations/goety/chests.json#L757)
- [`goety:chests/dark_manor_attic`](../scripts/loot/locations/goety/chests.json#L819)
- [`goety:chests/dark_manor_clutter`](../scripts/loot/locations/goety/chests.json#L912)
- [`goety:chests/dark_manor_loom`](../scripts/loot/locations/goety/chests.json#L1038)
- [`goety:chests/graveyard_loot`](../scripts/loot/locations/goety/chests.json#L1234)
- [`goety:chests/ruined_monastery_alchemy`](../scripts/loot/locations/goety/chests.json#L1489)
- [`goety:chests/ruined_monastery_clutter`](../scripts/loot/locations/goety/chests.json#L1580)
- [`goety:chests/ruined_monastery_crypt`](../scripts/loot/locations/goety/chests.json#L1723)
- [`goety:chests/ruined_monastery_loot`](../scripts/loot/locations/goety/chests.json#L1809)

**Goety shack, lesser shrine roofs, keep stores, den supplies and sacs.** `shack_book` has a plain map, not a locator; its placement is unconfirmed.

- [`goety:chests/shack_attic`](../scripts/loot/locations/goety/chests.json#L1921)
- [`goety:chests/shack_basement`](../scripts/loot/locations/goety/chests.json#L2049)
- [`goety:chests/shack_book`](../scripts/loot/locations/goety/chests.json#L2164)
- [`goety:chests/shack_loot`](../scripts/loot/locations/goety/chests.json#L2200)
- [`goety:chests/shack_potion`](../scripts/loot/locations/goety/chests.json#L2262)
- [`goety:chests/shrine_loot`](../scripts/loot/locations/goety/chests.json#L2510)
- [`goety:chests/sorcerous_keep_barrel`](../scripts/loot/locations/goety/chests.json#L2753)
- [`goety:chests/sorcerous_keep_loom`](../scripts/loot/locations/goety/chests.json#L2847)
- [`goety:chests/sorcerous_keep_loot`](../scripts/loot/locations/goety/chests.json#L2912)
- [`goety:chests/spider_den_loot`](../scripts/loot/locations/goety/chests.json#L3091)
- [`goety:chests/spider_den_sac`](../scripts/loot/locations/goety/chests.json#L3200)

**Hexerei homes, shop tills, crow and herb supplies.** A coffer or specialist item is not by itself a hidden reward.

- [`hexerei:chests/dark_coven_basic`](../scripts/loot/locations/hexerei.json#L37)
- [`hexerei:chests/dark_coven_coffer`](../scripts/loot/locations/hexerei.json#L147)
- [`hexerei:chests/nature_coven_coffer`](../scripts/loot/locations/hexerei.json#L187)
- [`hexerei:chests/nature_coven_crow`](../scripts/loot/locations/hexerei.json#L227)
- [`hexerei:chests/nature_coven_herbs`](../scripts/loot/locations/hexerei.json#L328)

**Myrmex provisions and refuse; village scribe supplies.**

- [`iceandfire:chest/myrmex_desert_food_chest`](../scripts/loot/locations/iceandfire.json#L1951)
- [`iceandfire:chest/myrmex_jungle_food_chest`](../scripts/loot/locations/iceandfire.json#L2104)
- [`iceandfire:chest/myrmex_trash_chest`](../scripts/loot/locations/iceandfire.json#L2326)
- [`iceandfire:chest/village_scribe`](../scripts/loot/locations/iceandfire.json#L2443)

**Kaisyn outpost and village stock.** `exclusives` denotes regional variants, not evidence of a reward encounter.

- [`kaisyn:outpost/common/armory`](../scripts/loot/locations/kaisyn.json#L2)
- [`kaisyn:outpost/common/food`](../scripts/loot/locations/kaisyn.json#L80)
- [`kaisyn:outpost/exclusives/outpost_beach_barrel`](../scripts/loot/locations/kaisyn.json#L138)
- [`kaisyn:outpost/exclusives/outpost_mediterranean_barrel`](../scripts/loot/locations/kaisyn.json#L176)
- [`kaisyn:outpost/exclusives/outpost_rustic_barrel`](../scripts/loot/locations/kaisyn.json#L214)
- [`kaisyn:village/exclusives/village_classic_blacksmith`](../scripts/loot/locations/kaisyn.json#L271)
- [`kaisyn:village/exclusives/village_mediterranean_house`](../scripts/loot/locations/kaisyn.json#L337)
- [`kaisyn:village/exclusives/village_piglin_barrel`](../scripts/loot/locations/kaisyn.json#L389)
- [`kaisyn:village/exclusives/village_piglin_house`](../scripts/loot/locations/kaisyn.json#L471)
- [`kaisyn:village/exclusives/village_wandering_trader_hut`](../scripts/loot/locations/kaisyn.json#L638)

**Kaisyn households and forest ruins, including profession-specific rooms.**

- [`kaisyn:village/village_badlands_house`](../scripts/loot/locations/kaisyn.json#L690)
- [`kaisyn:village/village_birch_forest_house`](../scripts/loot/locations/kaisyn.json#L777)
- [`kaisyn:village/village_forest_ruins/forest_ruins_butcher`](../scripts/loot/locations/kaisyn.json#L869)
- [`kaisyn:village/village_forest_ruins/forest_ruins_library`](../scripts/loot/locations/kaisyn.json#L921)
- [`kaisyn:village/village_forest_ruins/forest_ruins_temple`](../scripts/loot/locations/kaisyn.json#L968)
- [`kaisyn:village/village_jungle_house`](../scripts/loot/locations/kaisyn.json#L1030)
- [`kaisyn:village/village_mushroom_house`](../scripts/loot/locations/kaisyn.json#L1120)
- [`kaisyn:village/village_swamp_house`](../scripts/loot/locations/kaisyn.json#L1196)

**Cookery kitchen ingredients.** Protect the random-recipe function separately.

- [`kaleidoscope_cookery:chest/village_chest`](../scripts/loot/locations/kaleidoscope_cookery.json#L2)

**Vanilla work supplies, side rooms, shared encounter stock, portal repair materials, ship provisions and ruins.** Several have specific sub-rolls or mixed uses below.

- [`minecraft:chests/abandoned_mineshaft`](../scripts/loot/locations/minecraft/mineshaft.json#L2)
- [`minecraft:chests/ancient_city_ice_box`](../scripts/loot/locations/minecraft/ancient_city.json#L199)
- [`minecraft:chests/bastion_hoglin_stable`](../scripts/loot/locations/minecraft/bastion.json#L145)
- [`minecraft:chests/bastion_other`](../scripts/loot/locations/minecraft/bastion.json#L315)
- [`minecraft:chests/nether_bridge`](../scripts/loot/locations/minecraft/other.json#L590)
- [`minecraft:chests/pillager_outpost`](../scripts/loot/locations/minecraft/other.json#L661)
- [`minecraft:chests/ruined_portal`](../scripts/loot/locations/minecraft/other.json#L769)
- [`minecraft:chests/shipwreck_supply`](../scripts/loot/locations/minecraft/shipwreck.json#L67)
- [`minecraft:chests/simple_dungeon`](../scripts/loot/locations/minecraft/dungeon.json#L2)
- [`minecraft:chests/stronghold_corridor`](../scripts/loot/locations/minecraft/stronghold.json#L2)
- [`minecraft:chests/stronghold_crossing`](../scripts/loot/locations/minecraft/stronghold.json#L86)
- [`minecraft:chests/underwater_ruin_big`](../scripts/loot/locations/minecraft/underwater_ruin.json#L2)
- [`minecraft:chests/underwater_ruin_small`](../scripts/loot/locations/minecraft/underwater_ruin.json#L74)

**Born in Chaos general tower tiers, farm and carnival stores.** `minecraft` namespace does not mean vanilla origin.

- [`minecraft:chests/basic_chest`](../scripts/loot/locations/minecraft/born_in_chaos.json#L2)
- [`minecraft:chests/chest_level_1`](../scripts/loot/locations/minecraft/born_in_chaos.json#L169)
- [`minecraft:chests/chest_level_2`](../scripts/loot/locations/minecraft/born_in_chaos.json#L345)
- [`minecraft:chests/farm_drop`](../scripts/loot/locations/minecraft/born_in_chaos.json#L676)
- [`minecraft:chests/shater`](../scripts/loot/locations/minecraft/born_in_chaos.json#L968)

**Vanilla village profession and house stores; also used outside vanilla villages.**

- [`minecraft:chests/village/village_armorer`](../scripts/loot/locations/minecraft/village.json#L2)
- [`minecraft:chests/village/village_butcher`](../scripts/loot/locations/minecraft/village.json#L33)
- [`minecraft:chests/village/village_cartographer`](../scripts/loot/locations/minecraft/village.json#L81)
- [`minecraft:chests/village/village_desert_house`](../scripts/loot/locations/minecraft/village.json#L123)
- [`minecraft:chests/village/village_fisher`](../scripts/loot/locations/minecraft/village.json#L172)
- [`minecraft:chests/village/village_fletcher`](../scripts/loot/locations/minecraft/village.json#L223)
- [`minecraft:chests/village/village_mason`](../scripts/loot/locations/minecraft/village.json#L271)
- [`minecraft:chests/village/village_plains_house`](../scripts/loot/locations/minecraft/village.json#L305)
- [`minecraft:chests/village/village_savanna_house`](../scripts/loot/locations/minecraft/village.json#L361)
- [`minecraft:chests/village/village_shepherd`](../scripts/loot/locations/minecraft/village.json#L416)
- [`minecraft:chests/village/village_snowy_house`](../scripts/loot/locations/minecraft/village.json#L471)
- [`minecraft:chests/village/village_taiga_house`](../scripts/loot/locations/minecraft/village.json#L527)
- [`minecraft:chests/village/village_tannery`](../scripts/loot/locations/minecraft/village.json#L596)
- [`minecraft:chests/village/village_temple`](../scripts/loot/locations/minecraft/village.json#L634)
- [`minecraft:chests/village/village_toolsmith`](../scripts/loot/locations/minecraft/village.json#L684)
- [`minecraft:chests/village/village_weaponsmith`](../scripts/loot/locations/minecraft/village.json#L738)

**Other village homes, mechanic, pet shops and ruined house.** The mechanic’s two progression removals are independent of the stock.

- [`natures_spirit:chests/village/village_adobe_house`](../scripts/loot/locations/natures_spirit.json#L2)
- [`natures_spirit:chests/village/village_coconut`](../scripts/loot/locations/natures_spirit.json#L50)
- [`pneumaticcraft:chests/mechanic_house`](../scripts/loot/locations/pneumaticcraft.json#L2)
- [`rats:chest/pet_shop`](../scripts/loot/locations/rats.json#L73)
- [`rats:chest/pet_shop_upstairs`](../scripts/loot/locations/rats.json#L547)
- [`wythers:chests/village/forest_ruins_big_house`](../scripts/loot/locations/wythers.json#L2)

**Bastille farm, gallows and grave supplies.** A possible disc in the gallows pool does not make the whole table a prize.

- [`takesapillage:chests/bastille/farm`](../scripts/loot/locations/takesapillage.json#L225)
- [`takesapillage:chests/bastille/gallows`](../scripts/loot/locations/takesapillage.json#L280)
- [`takesapillage:chests/bastille/graveyard`](../scripts/loot/locations/takesapillage.json#L358)

**Bumblezone ordinary dungeon and travel caches, housing, shops, range supplies, intermediate parkour and cargo.** Retain navigation entries where present.

- [`the_bumblezone:structures/battle_cubes`](../scripts/loot/locations/the_bumblezone/structures.json#L151)
- [`the_bumblezone:structures/bee_dungeon`](../scripts/loot/locations/the_bumblezone/structures.json#L322)
- [`the_bumblezone:structures/bee_house`](../scripts/loot/locations/the_bumblezone/structures.json#L588)
- [`the_bumblezone:structures/bumbling_beepartments/housing`](../scripts/loot/locations/the_bumblezone/structures.json#L678)
- [`the_bumblezone:structures/bumbling_beepartments/shop_cash_drawer`](../scripts/loot/locations/the_bumblezone/structures.json#L759)
- [`the_bumblezone:structures/candle_parkour`](../scripts/loot/locations/the_bumblezone/structures.json#L788)
- [`the_bumblezone:structures/cannon_range`](../scripts/loot/locations/the_bumblezone/structures.json#L1000)
- [`the_bumblezone:structures/cell_maze/common`](../scripts/loot/locations/the_bumblezone/structures.json#L1096)
- [`the_bumblezone:structures/floaters`](../scripts/loot/locations/the_bumblezone/structures.json#L1979)
- [`the_bumblezone:structures/honey_cave_room`](../scripts/loot/locations/the_bumblezone/structures.json#L2384)
- [`the_bumblezone:structures/honitel`](../scripts/loot/locations/the_bumblezone/structures.json#L2622)
- [`the_bumblezone:structures/mite_fortress_barrel`](../scripts/loot/locations/the_bumblezone/structures.json#L2834)
- [`the_bumblezone:structures/pirate_ship/storage`](../scripts/loot/locations/the_bumblezone/structures.json#L3107)
- [`the_bumblezone:structures/spider_infested_bee_dungeon`](../scripts/loot/locations/the_bumblezone/structures.json#L3369)
- [`the_bumblezone:structures/subway_end`](../scripts/loot/locations/the_bumblezone/structures.json#L3642)
- [`the_bumblezone:structures/subway_tunnel`](../scripts/loot/locations/the_bumblezone/structures.json#L3783)
- [`the_bumblezone:structures/tree_dungeon`](../scripts/loot/locations/the_bumblezone/structures.json#L4292)

**Six colour-specific Sanctum side-room variants, 26 template references each.** Preserve colour-specific patterns and equipment data; these are not puzzle outputs.

- [`the_bumblezone:structures/sempiternal_sanctum/blue_generic`](../scripts/loot/locations/the_bumblezone/sanctum.json#L2)
- [`the_bumblezone:structures/sempiternal_sanctum/green_generic`](../scripts/loot/locations/the_bumblezone/sanctum.json#L398)
- [`the_bumblezone:structures/sempiternal_sanctum/purple_generic`](../scripts/loot/locations/the_bumblezone/sanctum.json#L793)
- [`the_bumblezone:structures/sempiternal_sanctum/red_generic`](../scripts/loot/locations/the_bumblezone/sanctum.json#L1061)
- [`the_bumblezone:structures/sempiternal_sanctum/white_generic`](../scripts/loot/locations/the_bumblezone/sanctum.json#L1365)
- [`the_bumblezone:structures/sempiternal_sanctum/yellow_generic`](../scripts/loot/locations/the_bumblezone/sanctum.json#L1623)

**Deep Void cabin and two general cache grades.** `void_chest_treasure` spans 123 placements in 27 templates; inspect any special rooms separately.

- [`the_deep_void:chests/hunter_cabin`](../scripts/loot/locations/the_deep_void.json#L181)
- [`the_deep_void:chests/void_chest_common`](../scripts/loot/locations/the_deep_void.json#L321)
- [`the_deep_void:chests/void_chest_treasure`](../scripts/loot/locations/the_deep_void.json#L476)

**Twilight Forest ordinary caches, cellars, dead ends, tower rooms and library.** Retain any local collectibles, charms and sapling selections.

- [`twilightforest:chests/aurora_cache`](../scripts/loot/locations/twilightforest.json#L2)
- [`twilightforest:chests/basement`](../scripts/loot/locations/twilightforest.json#L231)
- [`twilightforest:chests/darktower_cache`](../scripts/loot/locations/twilightforest.json#L419)
- [`twilightforest:chests/foundation_basement`](../scripts/loot/locations/twilightforest.json#L711)
- [`twilightforest:chests/labyrinth_dead_end`](../scripts/loot/locations/twilightforest.json#L1289)
- [`twilightforest:chests/stronghold_cache`](../scripts/loot/locations/twilightforest.json#L1782)
- [`twilightforest:chests/tower_library`](../scripts/loot/locations/twilightforest.json#L2042)
- [`twilightforest:chests/tower_room`](../scripts/loot/locations/twilightforest.json#L2223)
- [`twilightforest:chests/tree_cache`](../scripts/loot/locations/twilightforest.json#L2387)

## When to split a shared definition

**The role belongs to the placement.** The counts above describe the old table IDs, not the final number of independently designed rewards. Ask: *If this container received its intended prize, would it be right for every other caller of this ID to receive the same chance?* If not, identify the exception by template and local position (or its marker, processor or code path). Reuse a suitable definition if one exists; otherwise give that role its own ID. Keep ordinary callers on the original ID. Several chests or structure variants can share one new role. A new JSON file alone changes no placements.

The tables below record the **original placement research**, not the final routing list. [placements.json](../scripts/loot/placements.json) is authoritative for the first pass. Counts are direct template references, not generated instances. Coordinates are template-local `(x, y, z)`. Verify room access and surviving placements in generated layouts before treating these as encounter rewards.

### Ordinary tables that could supply a location-specific prize

| Current ID | Proposed role and placement | What stays on the original ID |
| --- | --- | --- |
| `minecraft:chests/simple_dungeon` | **Sunken City treasury.** Start with the one single chest at `(45,15,25)` in Cataclysm’s `sunken_city_upper_treasureroom`. | The other 157 references, including 118 in Quark templates. The treasury’s chart at `(45,20,29)` and provisions at `(45,21,30)` already have different IDs. Leave its four `Items: []` containers alone. |
| `goety:chests/ruined_monastery_crypt` | **Monastery boss room.** The `ruined_monastery/connector` pool selects `ruined_monastery/boss_room` with three single chests: `(11,1,38)`, `(25,1,2)` and `(34,1,35)`. Pick one for a single prize or design one shared table for three opens. Room access is not proof of a boss kill. | Four entrance and five hallway references, plus any boss-room supplies. |
| `the_deep_void:chests/void_chest_treasure` | **Trapped monolith.** The `trapped_void_chest` pool actually points to `trapped_monolith`. Its only chest is at `(4,13,2)`. Inspect the encounter before committing to a distinctive reward. | The other 122 references, including living quarters and workshops. Do not edit the prefilled dispenser or the similarly named `trapped_void_chest.nbt`. |
| `minecraft:chests/pillager_outpost` | **Watchtower summit, if one prize is intended.** Inspect `(4,15,5)`, `(10,15,9)` and `(11,15,4)`. Vanilla’s `pillager_outpost/towers` pool places `watchtower` **and** `watchtower_overgrown` in sequence, the latter with `outpost_rot`. Both Savage & Ravage templates specify the same five chest positions. Target the same chosen spot in both layers; do not count six summit prizes. | The two lower positions, camps, barracks, manor rooms and ordinary Bastille halves. Towns and Towers has another 15 `outpost/towers` templates with three references each; inspect their layouts separately, not by a global height rule. |

### Treasure tables borrowed by other locations

The opposite problem is putting a site-only find in a table that other locations already borrow. These are **conditional separations**, not one new ID per row. Keep sharing when the intended find belongs in both places. Vanilla IDs below omit `minecraft:chests/`.

| ID | Callers to distinguish before adding an exclusive reward |
| --- | --- |
| `shipwreck_treasure` | Separate wreck markers from ten direct references: two in Sunken City, two in ocean outpost templates, three on a mothership and three in village buildings or meeting points. Check drowned backpacks too. A village chest need not pay a captain’s prize. |
| `stronghold_library` | Five Towns and Towers references (three library buildings, a meeting point and a fort) plus a Blood Magic library dynamic-drop reference (not a confirmed draw). Check general book stock versus restricted knowledge. |
| `end_city_treasure` | End City markers versus four Frosted Prison and eight Ruined Citadel positions, plus enderman backpacks. Compare the existing `cataclysm:chests/frosted_prison_treasure` before proposing a second prison reward. |
| `desert_pyramid` | Vanilla pyramid versus 26 Cursed Pyramid positions, seven other Cataclysm desert positions, four mimic-pyramid positions, creeper/husk backpacks and a Blood Magic crypt dynamic-drop reference (not a confirmed draw). Compare `cataclysm:chests/desert_treasure` where appropriate. |
| `ancient_city` | Fourteen references across five Deep Void entrance templates. `cult_temple_noair2` and `void_temple_new` use three positions also present in `cult_temple_noair3`, which already uses `the_deep_void:chests/cult_temple`. Consider that existing role before inventing one. |

[Structurify](../config/structurify.json#L121) disables vanilla Ancient City and Stronghold generation. Do **not** assume those structures are alternate sources if moving rewards away from their borrowers. Check access to trims, knowledge and other progression routes first. Also hold `spawn_bonus_chest`: Quark’s `big_dungeon/rooms/connector_base` has a barrel referencing it, but a generation path for that template is unconfirmed.

**Check double chests as one player-facing find.** Of 44 matched left/right pairs in the reviewed vanilla chest and trapped-chest template positions, ten use different IDs and two cross primary roles. In `takesapillage:bastille/center_tower`, `(14,10,16)` has the central prize and `(15,10,16)` uses ordinary outpost stock. In `bloodmagic:standard/mine_entrance`, `(18,2,4)` has the key table and `(17,2,4)` has mine supplies. These combinations may already be correct. Do not duplicate the special roll on the other half. This is a template check, not evidence of how Lootr opens the pair.

### How to route a split

1. **Declare the exception alongside the central definition.** For example: `cataclysm:sunken_city_upper_treasureroom` + `(45,15,25)` + `minecraft:chest` + expected `minecraft:chests/simple_dungeon` → `better_content:expeditions/sunken_treasury`. The `expeditions/` path avoids importing Relics’ broad `chests/` selectors.
2. **Change the assignment, not the inventory.** For a fixed placement, generate a same-path template override from the pinned effective input, respecting any existing pack edits. Here that would be `kubejs/data/cataclysm/structures/sunken_city_upper_treasureroom.nbt`. Require exactly one matching block per declared position. Change only its `LootTable` string; reject upstream drift or any other NBT difference, including seed, chest pairing or inventory changes. The [compiler](../scripts/loot/README.md) verifies the reverse edit against the original uncompressed template hash.
3. **Follow the actual writer.** If code assigns the ID from a marker, changing an empty template chest will not do. Redirect that specific assignment or leave it intact and separate the direct borrowers instead. If one template serves multiple roles, isolate the relevant placement path rather than replacing the shared template globally. Treat nested table calls and backpack settings separately; do not rebalance unrelated mob loot.
4. **Prove the split in both directions.** Compare exact-ID modifiers, event pools, filters and random sequences. For example, `simple_dungeon` has three authored pools but 15 in the historical Build 131 loaded table; copying just the JSON does not establish parity. Check the selected site and unchanged callers, including two players’ independent Lootr opens and restart. Keep old IDs resolvable for existing saves; a template edit does not retarget an already placed container. See the [scope decision](design.md#centralization-plan).

## Shared uses and protected sub-rolls

The following are **not additional table counts**. A generic ID can serve a specific discovery, and a normal chest can carry a functional entry. Do not promote all uses because of one room, or erase the exception when reviewing the ordinary supplies.

| Location or family | What needs separate treatment |
| --- | --- |
| Shared ordinary supplies | `simple_dungeon` serves 158 direct positions in 51 templates across five mod namespaces. `pillager_outpost` serves 162 positions in 54 templates. Its Sentry trim and horn choices are not proof of 162 prize chests. See [the placement decisions](#when-to-split-a-shared-definition). |
| Goety Spider Den | Ordinary sacs also occur in boss rooms; `spider_den_treasure` is already the distinct prize. |
| High-tier stores | Fallout `militarytier_3` has one reference each in a train, a raider base and a shipwreck. The Deep Void’s `void_chest_treasure` is widely shared. The names alone do not establish a final reward. Likewise, a Bastion rampart in a treasure building is not its central treasury. |
| Mob-carried backpacks | [Sophisticated Backpacks defaults](../defaultconfigs/sophisticatedbackpacks-server.toml#L437) map 17 mob types to 13 table IDs. Seven are classified unique: shipwreck treasure, desert pyramid, End City, mansion, Bastion bridge and treasury, and buried treasure. The igloo’s curing supplies are special-purpose. [Both retained fixtures](exploration-loot-research.md#where-apparent-rewards-go-elsewhere-or-nowhere) enable backpack loot with these mappings. Verify the target world before claiming exclusivity. |
| Blood Magic | `standard_dungeon/poor_loot` has a weighted Simple Key entry as well as the dedicated key tables above. All three key IDs are [quarantined](../kubejs/config/quarantined_items.json#L48). This is not approval to restore them or proof that those routes are reachable. |
| Blood Magic dynamic drops | The [mini-dungeon tables](../scripts/loot/locations/bloodmagic/simple_dungeon.json) use **custom** `bloodmagic:loot_table` requests. `bastion` → Bastion other; `crypt` → desert pyramid; `entrance_chest` → simple dungeon; `farm_parts`, `farm_tools` and `food` → shipwreck supply; `library` → stronghold library; `nether` → Nether bridge; `simple_blacksmith` → village weaponsmith. These are [dynamic-drop keys](exploration-loot-research.md#where-apparent-rewards-go-elsewhere-or-nowhere), not ordinary nested calls. Without a callback the named loot is not rolled. |
| Maps, fragments and scrolls | Both underwater ruin tables have a **weighted** buried-treasure locator, unlike the dedicated shipwreck chart. A village cartographer’s ordinary map is not a locator. [Goety injections](../scripts/loot/locations/goety/inject.json) include scrolls or fragments in Ancient City, desert pyramid, jungle temple, stronghold library and mansion loot; the mansion injection also has a Blighted Shack locator. The crypt and shack have additional Forbidden Piece routes. |
| Cave knowledge | [Alex’s Caves local tables](../scripts/loot/locations/alexscaves/other.json) for the four ruins, caveman house, Gingerbread Town and both tower roles carry biome-tagged tablet chances. Keep the tag with the item. Separate [modifiers](../scripts/loot/providers.json) also supply a cabin map and cave tablets in other structures. |
| Bumblezone navigation | 24 roots call the optional `sempiternal_sanctum/compasses` helper. Hive Voyager instead calls `guarantee_compasses`. **Both helpers require Essence of the Bees**, even the one named “guarantee”. Keep direct `honey_compass_locate_structure` destinations and NBT distinct from those helpers. A possible compass does not turn every house, maze cell or subway cache into a chart room. |
| Other functional entries | The ordinary Cookery kitchen uses `kaleidoscope_cookery:recipe_randomly`. Twilight Forest labyrinth and stronghold rooms can roll a Maze Map Focus. The two ruined-portal families have local repair supplies, not dedicated keys. Check trims, armour data, lore and named items before reusing an ordinary pool. |
| Pack-specific exceptions | The [mineshaft](../scripts/loot/locations/minecraft/mineshaft.json) and [village toolsmith](../scripts/loot/locations/minecraft/village.json) carry the Rail Beetle starter marker. Independent starter-hook rolls also occur in the dungeon, ship supplies, ruined portal and taiga house. Keep the [mechanic-house removals](../scripts/loot/locations/pneumaticcraft.json) separate from ordinary workshop stock. |

## Outside the 299

- **Special failure, not treasure:** `the_bumblezone:structures/sempiternal_sanctum/sudoku_failed` has 186 dispenser references. The splash-potion predicate can interfere with the failure effect. Keep failure separate from success; never add consolation loot to this table. `minecraft:chests/jungle_temple_dispenser` is an [excluded trap](../scripts/loot/excluded.json), not another treasure chest.
- **Three unresolved references:** `fallout_wastelands_:chests/enclavelootable` and `fallout_wastelands_:chests/raidertier_2` have definitions but no confirmed placement. The Rats ship template references `rats:chest/dutchrat_ship` 18 times with no matching loaded definition. Do not assign a prize role on the name alone.
- **Not independent destinations:** 38 helpers, 105 injections and 14 retained overrides. The latter are the [Apotheosis](../scripts/loot/locations/apotheosis.json) and [Apotheotic Additions](../scripts/loot/locations/apotheotic_additions.json) files without active upstream tables. Shared helpers include Aether treasure selections, the Artifacts picker, Goety vault tiers and the Bumblezone compass selectors. Prefilled inventories are not loot definitions.

The [global progression rules](../kubejs/server_scripts/policy/global_loot_progression.js) and [raw-material conversions](../kubejs/server_scripts/policy/ore_raw_material_loot.js) remain independent. A filtered pool is a **review lead**, not a measured empty-chest rate. Check the actual consumer, intended restrictions and final payouts before changing rewards. For a particular ID, run `python3 scripts/loot audit` and then `python3 scripts/loot show <id>` as described in the [authoring guide](../scripts/loot/README.md).
