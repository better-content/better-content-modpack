# Exploration loot: what survives the roll?

**Build 131 baseline, not a playtest result.** Read alongside the [299 original container roles and location themes](exploration-loot-roles.md). The [approved overhaul](design.md#centralization-plan) is implemented in [rewards.json](../scripts/loot/rewards.json); the historical findings below describe the sources before the changes. See the [first-pass comparison](#first-pass-comparison) for the new balance.

**Start with three different problems.** Check whether a successful interaction pays at all (especially Bumblezone puzzles). Check the ordinary stores most common in the retained saves (campsites). Then check whether the *whole visit* makes progress toward a recognizable prize. Increasing every chest’s contents would miss all three distinctions.

## What the evidence covers

- **Definitions.** Both [historical snapshots](../scripts/loot/loaded.lock.json) agree on 459 loaded definitions. The 299 container IDs have 658 authored pools and 1,174 loaded pools. Matching by position and comparing entry types, names and weights found **516 additional pools** and additions inside **24 existing pools across 21 IDs**. For example, the three seed entries in simple dungeon pool 2 occupy 30/125 of authored weight but **30/135** after the two Tinkers additions. Do not rebuild from a post-event dump.
- **Filters.** For each original pool position, inspect its *loaded* direct item entries against the [progression callbacks](../kubejs/server_scripts/policy/global_loot_progression.js), including the potion delivery predicate, the eight seed cuts **assuming chest context**, and [mechanic-house removals](../scripts/loot/locations/pneumaticcraft.json). Use [filters.js](../scripts/loot/filters.js) with the snapshot’s item IDs; inspect potion functions/NBT separately. Count each affected pool and ID once. This is a screen for conflicts, not simulated LootJS execution. It excludes nested and expanded-tag items from the direct counts, and does not treat [metal conversions](../kubejs/server_scripts/policy/ore_raw_material_loot.js) as losses.
- **Estimates.** Unless noted, use zero luck, independent draws, the indicated pools only and inclusive integer ranges. For per-draw miss probability `q`, average `q^n` over possible roll counts `n`. Multiply independent misses across containers. For quantities, combine each draw’s zero-or-stack distribution across rolls and then across containers. These are chances to select entries, **not** measured player payouts, site frequencies, inventory slots, or opinions about usefulness.

## Where intended rewards disappear

**139 of 299 IDs** have at least one direct conflict: **173 of 658 original pool positions**, spanning 77 normal, 48 unique and 14 special-purpose definitions. Other pools can still pay. In **20 pools on 20 IDs**, every nonempty choice is targeted (16 have only targeted choices; four also have an explicit empty choice). Four of those IDs have no other original pool at all. The additional loaded pools include a separate filtered Recall Potion roll in simple dungeon.

| All nonempty choices targeted | IDs | What to protect or verify |
| --- | ---: | --- |
| [Bumblezone puzzle, sentry and Sudoku success](../scripts/loot/locations/the_bumblezone/sanctum.json) | 3 | **Only netherite scrap**, with no extra loaded pools. Across variants: 102 + 36 + 24 template positions, **156 dispensers and six chests**, not 162 rewards per visit. Test puzzle activation and ejection, not just opening a chest. Keep the 186 separate Sudoku failure dispensers and their splash-potion conflict distinct. Do not restore scrap or turn a failure into loot. |
| [Lootr Elytra frame](../scripts/loot/locations/lootr.json) | 1 | Only base entry filtered. Cache/flux additions cannot fulfil a frame conversion. The [End is closed](progression.md#invariants); the [mechanical Elytra recipe](../kubejs/server_scripts/policy/closed_end_dragon_replacements.js#L90) exists. Not evidence that progression requires reopening the End. |
| [Blood Magic](../scripts/loot/locations/bloodmagic/) | 4 | Three dedicated key pools and the farm tools pool. Keys are intentionally quarantined. Check reachability before treating an empty entrance as a blocker; see the dynamic-drop finding below. |
| [Forgotten Ruins](../scripts/loot/locations/forgottenruins.json) | 3 | Farming tools, burial equipment and corrupted garden equipment, all pool 2. The separate Anubis and Quetzalcoatl rolls remain. A lost tool roll is not a lost tomb prize. |
| [Twilight Forest](../scripts/loot/locations/twilightforest.json) | 2 | Knight Phantom loses the four-roll Knightmetal choice, not the Phantom armour and trophy. Tower room pool 2 loses both draws to equipment and potion policy. |
| [Bastions](../scripts/loot/locations/minecraft/bastion.json) and [Goety shack](../scripts/loot/locations/goety/chests.json) | 5 | Upgrade template in Bastion treasure; template versus empty in bridge, hoglin stable, other and shack treasure. This is an intended progression cut, not five missing jackpots to restore. |
| Buried treasure and Kaisyn jungle house | 2 | Optional potion pool and a hoe pool respectively. The latter has zero base rolls and one bonus roll per luck; it contributes nothing at zero luck even before filtering. |

**Different paths to a sparse ordinary find:**

| Example | Why that pool alone can return nothing |
| --- | --- |
| [Fallout military tier 3 and hospital tier 1](../scripts/loot/locations/fallout_wastelands_.json) | Military: 0–2 rolls, **33.3%** no base draw. Hospital: 0–6 rolls and all four possible stacks can have count zero, **20.7%** no base item. A higher item weight does not fix either minimum. |
| [Mite Fortress barrel](../scripts/loot/locations/the_bumblezone/structures.json) | Explicit empty weight 3/9, 1–2 rolls: **22.2%**. Distinguish intentional sparse storage from an interaction that owes a prize. |
| [Goety void spawner](../scripts/loot/locations/goety/) | Three potion choices out of weight 14, one draw: **21.4%** exposed on the loot branch. The key branch is an alternative, not another guaranteed draw. |
| [Village fisher](../scripts/loot/locations/minecraft/village.json) | Wheat seeds at 3/11 over 1–5 rolls: **7.5%** all seeds under chest filtering. This is not the probability that the whole village has nothing useful. |

**Nested losses are additional.** The [Aether Bronze side room](../scripts/loot/locations/aether/bronze.json) sends 8/10 of its choices to the main loot helper. Restricted tools occupy 12/17 of that helper’s first draw, so about **56.5%** of side-room rolls reach and lose that particular draw under the filter; two other helper pools still run. The [Goety vault](../scripts/loot/locations/goety/gameplay.json) calls its unique helper at 50%; the filtered Elytra has 1/10 of that helper’s weight. That exposes **5%** of vault activations to losing the unique selection, not the entire vault. Keep the Forbidden Fragment route intact.

**Other dependencies.** Six raw-metal IDs are converted, not deleted (29 original pool positions on 26 IDs, plus helpers). Twelve seed/sapling IDs referenced across the catalogue have Bumblezone-only origins in the staged cultivar defaults. Eight overlap the chest cut. The other four are oak saplings, coconut sprouts, Better Bumblezone Crops’ Farmer’s Delight rice seeds and Supplementaries flax seeds. The latter come through injections; the others affect five direct village pools. Do not count those as reliable Overworld planting stock. Treat the Cookery pantry’s random recipe separately.

## What was actually placed

Read-only scan of the two retained **test fixtures**, not the friends’ world. Count top-level `LootTable` or `loot_table` fields matching the 299 IDs on block entities in `minecraft:full` chunks, across saved region files. Count saved entities separately; omit partial chunks, archaeology, prefilled inventories and containers with no remaining assignment. A saved ID does not prove a player found, opened or received anything from it.

| Fixture and snapshot | Full-chunk block references / IDs, all dimensions | Overworld references | Of those: campsite barrels + chests | Separate Lootr mineshaft carts |
| --- | ---: | ---: | ---: | ---: |
| `20261213T063336Z-1278615/overworld-tele-soak` · `956b327dae3e5bb7cad665a9` | 1,434 / 17 | 1,423 | 963 + 326 (90.6%) | 13 |
| `20261213T073929Z-1699149/tele-soak` · `f1279178a2e962bfc3fcf92d` | 2,381 / 63 | 1,782 | 1,250 + 401 (92.6%) | 31 |

Together the full-chunk block records cover **68 distinct IDs**. The second fixture includes shipwreck supplies, chart and treasure. Neither sample establishes the proposed treasury or monastery prize position. These teleport routes are **not a representative sample of player visits**. Neither save showed any of the three [unresolved references](exploration-loot-roles.md#outside-the-299); both list `ratlantis` under disabled datapacks. Absence is not proof of an unused table.

### Why campsites and cabins deserve an early check

- [Campsite barrel](../scripts/loot/locations/artifacts/campsite.json#L102): its only stock pool runs **70%** of the time. Half its choices call a material helper. Both parent and all ten helpers carry the same independent 6% affixed-part cache and 15% flux pools. Even before other modifiers, **23.97%** miss stock and both parent additions (`0.30 × 0.94 × 0.85`); another **6.03%** miss stock and roll at least one parent addition. That second case can look like generic workshop loot in an otherwise empty barrel.
- [Campsite chest](../scripts/loot/locations/artifacts/campsite.json#L583): tools lose 24/36 of their weight to restrictions. Across 1–3 draws **46.9%** select only restricted tools. Separate junk and ore pools still run. The artifact chance is 15% on a chest, not per barrel or guaranteed per site. `CampsiteFeature.placeChest` can place a mimic instead (configured chance 30%). Both saves contain vanilla, modded and Lootr blocks: test the actual variants rather than assuming they all convert identically.
- **Repeated additions:** 208 containers, 27 helpers and 31 injections loaded with both cache and flux pools. In 26 container IDs the parent and at least one directly selectable helper both have them. A helper is not an independent player discovery. In each [Alex’s Caves cabin](../scripts/loot/locations/alexscaves/cabins.json), 6–10 draws choose a helper at 15/25 or a tagged tablet at 10/25. That averages **4.8 helper calls** plus the parent. Counting these loaded pools gives **29.8%** for at least one cache and **59.7%** for at least one flux, not 6% and 15%. For addition chance `p`, the miss probability is `(1−p) × mean((1−0.6p)^n)` for `n=6…10`. Preserve the biome tablet, not the accidental number of workshop rolls.

## How much progress does a visit make?

Examples use the [recipe goals and site evidence](exploration-loot-roles.md#chest-themes-by-location). Assume the stated containers are present and independently rolled for one player. Exclude drops from creatures and other sources.

| Site and question | Loaded selection model | Design implication |
| --- | --- | --- |
| Licowitch Tower: will I finish a nine-fragment Tasty disc? | Five ordinary markers (3–8 draws, 10/153) plus one secret (12–14, 12/165), 1–2 fragments per hit: **94.0%** for any, **4.11** expected, **5.8%** for nine or more. The secret alone has a **62.5%** chance of any. | Already a recognizable collection goal. Don’t promise a disc per tower or count one fragment as the entire secret prize. |
| Amethyst Nest: will the two chests advance eight-shell pauldrons? | Each has 2–4 draws at 5/98 for 1–3 shells. Together **26.8%** for any, **0.61** expected and **under 0.05%** for eight or more. | Treat shells as a supplement to other acquisition, not a dependable chest-based route to the armour. |
| Ice dragon roost: does one cache start a Bestiary? | 1–4 draws at 20/175 for 1–6 Manuscripts. **25.5%** for any, **17.9%** for the three needed. | A meaningful stack when selected. Count the actual caches at a roost before changing quantity. |
| Pirate ship: is useful cargo distinct from navigation? | Two storage positions, each 1–4 draws at 3/28 for 3–6 Pollen Puffs: **42.3%** for any across both. | A practical local ingredient. It must not displace the chart or compass functions. |
| Forgotten Ruins: are the sets interchangeable? | Pool 4 selects Anubis at 4/4, Quetzalcoatl at 4/5, Exalted Aurum at 4/4 in their respective caches. | Preserve the distinct sets, condition and enchantment functions. A selected piece is not necessarily a new piece. |

## Accessory decisions

**Original tier assessment.** Price lasting combat, survival, movement, equipment capacity and economic benefits as power, including attainable upgrades. Bonus finds are more limited and never substitute for a power prize. Hold a power item out of new assignments if it could bypass an existing gate. This does not remove its old sources.

### Relics

The [pinned Relics](../mods/relics-mod.pw.toml) version `1.20.1-0.8.0.13` has 31 item IDs. The experience bottle, researching table and snowball are not prize selectors. The other **28** declare `LootCollections`. The [active modifier](../scripts/loot/forge.json) checks the queried table ID against each relic’s patterns and stops after that relic’s first match, successful or not. Its defaults give **2.5% per matching relic**, not one 2.5% roll for the room. Both fixtures have extended configs off.

| Native collection (matching container IDs; overlaps count) | Proposed power | Proposed bonus or exclusion |
| --- | --- | --- |
| `VILLAGE` (24) | Quiver (upgraded abilities), Hunter Belt and Leather Belt (slots), Roller Skates (sustained speed) | Horse Flute (mount handling); **exclude** Infinity Ham |
| `ANTHROPOGENIC` (12, includes the two `PILLAGE` matches) | Midnight Robe, Roller Skates, Magic Mirror (return travel) | Horse Flute; **exclude** Spatial Sign |
| `BASTION` (5) | Bastion Ring (extra barter results) | — |
| `NETHER` (9, includes Bastions) | Rage Glove, Reflecting Necklace, Magma Walker, Blazing Flask, Space Dissector | — |
| `JUNGLE` (3) / `DESERT` (4) | Spore Sack / Holy Locket | — |
| `AQUATIC` (6) | Amphibian Boot (air), Drowned Belt (slots), Jellyfish Necklace (paralysis) | Aqua Walker (temporary surface travel) |
| `COLD` (8) | Ice Breaker (resistance and impact), Wool Mitten (stun and freeze) | Ice Skates (ice-dependent) |
| `END` (2) / `SCULK` (2) | Ender Hand, Chorus Inhibitor, Elytra Booster and Shadow Glaive for End; Shadow Glaive also for Sculk | Booster needs an Elytra; do not count it as immediately usable |

**58 container IDs match** (35 normal, 15 unique, eight special-purpose). Compare the `LootData.builder()` entries in the registered item classes with `LootCollections` and use full-string regex matching as in `RelicLootModifier.doApply`. There are 319 distinct table–item matches, **283** after setting aside the two quarantined Relics. This is selector reach, not observed delivery or a claim about modifier order. Three consequences:

1. All three shipwreck IDs match all four aquatic Relics. With one roll of each ID, `1−0.975^12` ≈ **26.2%** for at least one aquatic Relic, **7.3%** for Drowned Belt specifically. A new treasury could make the belt thematic, not exclusive. Eight eligible matches on a snowy house imply **18.3%** for any, *before* counting neighbouring buildings.
2. `twilightforest:chests/labyrinth_dead_end` matches `END`; `the_deep_void:chests/cult_temple` matches `JUNGLE`. `minecraft:chests/simple_dungeon` matches neither aquatic nor city rules, but the proposed `better_content:chests/sunken_city/treasury` matches **`ANTHROPOGENIC` via `city`**, not `AQUATIC`. Check proposed IDs before adding an explicit prize.
3. [Recall restrictions](../kubejs/config/crafting_policy.json#L2242) include Spatial Sign and Recall Potion, **not** Magic Mirror. Its native patterns include mineshafts. Verify the intended travel policy before expanding return, teleport, portal or flight rewards; don’t silently cut or promote them. The Booster is a later benefit, not an alternative to manufacturing the Elytra.

### Artifacts and More Artifacts

The [17-way Artifacts picker](../scripts/loot/locations/artifacts/campsite.json#L2) is shared by campsite chest and mimic. The chest calls it at 15% with `artifactRarity=1.0`, the loaded mimic table once unconditionally. Separate the chest side if changing it. The 82 saved `artifacts.*` gamerules agree between fixtures, including +20 invincibility ticks, +1 Fortune, +1 Looting and finite Snorkel air.

- **Power (7):** Cross Necklace, Lucky Scarf, Superstitious Hat, Golden Hook, Villager Hat, Antidote Vessel and Thorn Pendant. These improve combat survival, output, trade, experience or retaliation. This grouping puts power at **6.18% per actual campsite chest** (`15% × 7/17`), with **0.88%** for any one named entry, including Whoopee Cushion.
- **Bonus (10):** Angler’s Hat, Charm of Sinking, Cowboy Hat, Night Vision Goggles, Novelty Drinking Hat, Panic Necklace, Plastic Drinking Hat, Snorkel, Snowshoes and Whoopee Cushion. Judge short or terrain-dependent effects by the expedition. Neither tier implies a new in-game rarity.
- **Do not assume access.** The separate [End City injection](../scripts/loot/locations/artifacts/injections.json#L65) has no active caller in the audited graph. Crystal Heart would be power; its presence in the file does not make it available. Respect the [six mountain/depth manufacturing recipes](../kubejs/server_scripts/compat/retained/refactor__balance__110_extreme_y_band_reward_gates.js), including Cloud in a Bottle. No generic accessory pool from the registry.
- **More Artifacts loaded entry chances:** power — Cobalt Shield 10% in simple dungeon, Ruby Ring 5% in Bastion other / 10% in treasure, Nature’s Mantle 20% in jungle temple. Bonus — Dune Treads 15% in desert pyramid, Sculk Lens 5% in Ancient City, Ice Crystal 100% in igloo. **Exclude** Recall Potion despite its 25% entry in simple dungeon. Nature’s Mantle and Sculk Lens also have loaded recipes; Ice Crystal feeds Ice Stone. Keep the [configured effects](../config/moreartifacts-common.toml#L291) and existing routes in view. A 100% entry condition is not proof of a generated igloo, successful opening or Cold Sweat protection.

## Where apparent rewards go elsewhere or nowhere

- **Shared consumers.** Both retained worlds’ `serverconfig` backpack-addition sections match the [defaults](../defaultconfigs/sophisticatedbackpacks-server.toml#L424): 1% configured spawn chance, `addLoot=true`, 17 mob types referencing 13 IDs. `EntityBackpackAdditionHandler` passes the configured ID to the backpack. This does not mean a full chest is delivered. Protect these callers, the mixed double chests and [borrowed treasure sites](exploration-loot-roles.md#treasure-tables-borrowed-by-other-locations) before promising exclusivity.
- **Blood Magic is not ordinary nesting.** In `bloodmagic-1.20.1-3.3.7-49`, `BMTableLootEntry` calls `LootContext.m_78942_` (`addDynamicDrops`), not the table resolver. `LootParams` does nothing without a matching callback. Vanilla randomizable containers and the pinned Lootr chest builder supply no such registration. A scan of 273 retained server JARs found direct dynamic-drop API references only for unrelated blocks. Treat the [nine vanilla-looking names](exploration-loot-roles.md#shared-uses-and-protected-sub-rolls) as requests, **not confirmed draws from vanilla tables**. The entrance can therefore lose both its key and apparent dungeon supplies. Do not convert the requests to ordinary nesting as a side effect of centralization.
- **Goety book room.** The locator choice is 5/26. The pinned `goety:explorer_maps/ancient_city` structure tag names only `minecraft:ancient_city`, [disabled by Structurify](../config/structurify.json#L121). A borrowed Ancient City loot table does not create a target. Check the actual map result before counting it as a lead; do not re-enable generation.
- **Bumblezone.** `EssenceOnlySpawn` requires a server player with Essence of the Bees. The optional Sanctum compass helper is 6/80 **when eligible**; Hive Voyager’s `guarantee_compasses` is also gated. Keep direct locator functions separate. All six coloured generic Sanctum tables can expand the **21-member** `minecraft:trim_templates` tag behind the same condition, including Sorrow, Eye, Sentry and Spire. Thus even moving the Deep Void’s direct Sorrow entry would not make it monolith-exclusive.

## First-pass comparison

Run `python3 scripts/loot/expeditions.py` to compare the preserved base tables with the new definitions. For these ingredients, the original directly weighted distributions were also checked against the retained Build 131 loaded pools. The estimates count only the specified draws at zero luck, assuming independent similar visits and keeping partial stacks between visits. **None** means no target ingredient, not an empty chest. These estimates do not simulate storage limits, Java hooks, loot filters, blocked rooms or actual player choices.

| Target and openings | None: old → new | Expected units | Complete goal in one visit | Complete goal across two |
| --- | --- | --- | --- | --- |
| Nine Tasty fragments: five ordinary tower markers and the secret | 6.0% → 0% | 4.11 → 5.61 | 5.8% → 13.7% | 44.0% → 75.8% |
| Eight Crab Shells: two Amethyst Nest chests | 73.2% → 24.6% | 0.61 → 1.87 | <0.05% → 0.42% | 0.45% → 6.63% |
| Three Manuscripts: one ice roost cache, not an assumed cache count per roost | 74.5% → 57.4% | 1.00 → 1.34 | 17.9% → 19.2% | 33.0% → 38.9% |
| One Pollen Puff for a Harvester: two storage positions **plus** the ship’s separate compass store | 43.8% → 14.7% | 3.62 → 6.98 | 56.2% → 85.3% | 80.8% → 97.8% |

The secret adds 1–2 fragments; an ordinary tower search cannot replace finding it reliably. Shells are progress toward crafting, not a finished piece of armour. The earlier 42.3% Pollen Puff figure counted only the two storage positions. The third store’s chart and compass rolls are unchanged. The other Harvester inputs are still required.

- **Ordinary stops:** each campsite barrel now draws one provision stack, plus a 58% equipment/material roll alongside its original 70% stock chance. The separate chest gets one instrument or keepsake, a 5.8% power roll, and independent 7.5% novelty and 5.5% scouting rolls. A mimic is still a different encounter. Check food abundance over repeated campsites, not just one useful barrel.
- **A discovery, not a guaranteed power item:** the three monastery inner chests have separate 5.5% Cross Necklace chances (15.6% for at least one across three); entry is not proof of a boss kill. The single Sunken City treasury has a 19% marine power roll, half its weight Drowned Belt. Wreck cargo, charts and village borrowers do not share that roll. The targeted wreck treasure has an 11% power draw of its own. The marked Rail Beetle remains 8% per eligible mineshaft cart; across five carts the separate 7.5% Mining Lamp roll gives a 32.3% chance of at least one lamp.
- **Protected outputs:** the three scrap-only successes now each select one allowed item: diamond for circuit/book, Honey Crystal for sentry and emerald for Sudoku. Do not count all template variants as one puzzle. The failure table is unchanged. The Goety spawner loot alternative gives one food stack; the key alternative is unchanged. The Knight Phantom retains trophy and armour with two material draws in place of filtered tools. Blood Magic quarantines, Lootr’s filtered Elytra and the disabled Ancient City locator target remain constraints, not newly functional routes.

## What still needs a world

Verify activation and final stacks at the puzzle outputs, a campsite with its barrels, a six-to-ten-draw cabin, the Goety locator and representative full expeditions. Inspect actual room access and overlapping layers for the [placement splits](exploration-loot-roles.md#when-to-split-a-shared-definition). Compare unchanged callers, possession of prerequisites, personal Lootr inventories for two players, removal/reopen/restart, old unopened IDs, prefilled inventories and opening time against the centralized baseline. Use disposable copies and matching backups. No fresh launch, rolled-inventory audit or multiplayer qualification is implied.
