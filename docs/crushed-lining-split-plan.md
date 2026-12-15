# What would you sift from the 103 crushed linings?

**Regions Unexplored experiment.** The current roster replaces nine Nature’s Spirit sources with argillite, chalk and mossy stone. The former kaolin, chert, travertine and pink sandstone comparisons below refer to the earlier pack. The new pack-owned calcite shard preserves the four-to-one conversion.

**Approved bounded exception; implemented in [pack source](../kubejs/server_scripts/processing/lining_splits.js), not in Build 114.** This covers recipe-only resource outlets, not the broader processing retier. The decision is what to do with spoil *instead of* making grout. Keep the three-different-aggregates + one clay ball → three grout recipe. Pure moss and red moss are no longer milled or usable as grout; their Build 114 crushed item IDs remain registered for saved stacks. Moss-covered stone stays in. No rock, ore placement, registry entry or new machine is needed.

**Evidence used.** The [103-source palette](../kubejs/data/kubejs/tags/items/grout_linings.json) and [1:1 Kaleidoscope mill recipes](../kubejs/server_scripts/processing/grout_aggregate.js) define the inputs. The loaded `recipes.json` and matching `tags.json` from run `20261207T011046Z-4091531/tele-soak`, snapshot `b162ac0cdceb4846982ef9b8` (Dec 7, 02:36 UTC), supply the consumer slots, stations and conversion examples below. Use those for planning; use current source for [grout](../kubejs/server_scripts/progression/10_hand_workshop.js) and the [new ore assays](../kubejs/server_scripts/processing/family_splits.js). Neither the snapshot nor Build 114 Smoke measures survival yield. Of the 103 sources, 42 already have exact **whole-block** entries in the [terrain catalogue](../kubejs/config/terrain_recovery.json); the other 61 do not inherit a recipe just by looking similar.

**103 sources: 94 crushed inputs with sifts, five obsidians processed directly on Wheels instead of sifted, four held.** The owner reports unused excavation spoil as an enjoyment blocker during preparation, not a friends' playtest finding. The goal is a useful outlet across the palette after grout startup, not a four-rock demo or a compulsory sift on every block. Sifts separate loose material; they never assemble a placeable block. The loose products are gravel piles, sand piles, red sand piles, dirt piles, clay balls, calcite shards, ordinary quartz, magma cream and prismarine shards. The holds are four smooth red sandstones (color conversion).

## What the outputs pay for

These are representative actual uses, not promises that one fraction unlocks an entire mod. Namespaces are significant: a pink sand block is not automatically red casting sand; a shard is not a crystal.

| Product (exact item) | Payment and first useful application | What that means for the split |
|---|---|---|
| `subwild:gravel_pile` | Four piles in the existing grid recipe `subwild:gravel` → one gravel; that satisfies Kaleidoscope's gravel-to-sand mill input. | Output small handfuls, not blocks; no direct metal roll. |
| `subwild:sand_pile`, `subwild:red_sand_pile` | Four matching piles in `subwild:sand` or `subwild:red_sand` → one matching vanilla sand block. Four sand blocks pay for four Tinkers blank casts at the hand workshop. | Piles aren't casts or cast ingredients themselves. Leave assembly to the player; keep colors separate. |
| Pink sandstone (held) | Pink sand has a building use, but no matching loose pink sand pile was verified. | Don't give out a full block, silently strip the color, or add an item just to fill this row. |
| `subwild:dirt_pile` | Four piles in `subwild:dirt` → one dirt. Two dirt and two gravel craft four coarse dirt. | Minor matrix fraction of conglomerate. |
| `minecraft:clay_ball` | The pack's new grout consumes **one** clay ball plus **three different** crushed items. Four balls also rebuild one clay block. | One useful binder is a better kaolin prize than a tiny lottery for four. Keep the choice: the feed you wash is *not* one of the three you bind. Don't rely on washing for the first grout until wet hand access is demonstrated. |
| `kubejs:calcite_shard` | Four shards in the `kubejs:calcite_block` grid recipe → one `minecraft:calcite`. That block goes in Goety's Cursed Infuser `goety:marble/marble`; Create milling also turns one calcite into bone meal. | Chalk is a cleaner calcite source than limestone. Not Occultism's ritual chalk, and no salt or saltpeter outside the evaporite assay. |
| `minecraft:magma_cream` | One cream + one nether wart + one blaze powder + 1,000 mB water make a bucket of Nether Font libation in a Create mixer. The pack's Boiler Heater also takes one cream along with its heat pipe, plates and other parts. | One crushed magma aggregate can pay the cream slot, not the Nether ingredients or machinery. Four cream craft one block, so recovering one cream does not close a profitable loop. |
| `minecraft:flint` | Pack grid recipe `kubejs:primitive/flint_hand_axe`: two flint, one Farmer's Delight canvas, one valid primitive tool handle. `kubejs:starcatcher/primitive_hook_flint`: four flint. | Chert is a targeted restocking route, not a prerequisite for one's first tool. Keep gravel cutting/milling; don't add a fictitious flint-nodule item. |
| `minecraft:quartz` | One ordinary quartz + one charged Certus + one redstone → two Fluix in `ae2:transform/fluix_crystals`. PowerGrid's crafted growth lamp uses one quartz **and** glass panes, iron wire and an iron plate. | Recognizing quartzite buys the common ingredient, not meteoric Certus or a finished machine. Tin Quartz remains the higher-output ore route. |
| `create:powdered_obsidian` | The loaded `forge:dusts/obsidian` contains this and `occultism:obsidian_dust`. One tagged dust starts Create sturdy-sheet sequenced assembly; one pays the pack's Hexerei impure purple chalk cauldron alongside white impure chalk, ambrosium, blaze powder, honey crystal shards and amethyst. | Valuable as-is. Whole obsidian already has a Wheels route and Occultism crushing accepts `forge:obsidian`. Make powder directly by crushing whole obsidian, not by sifting crushed grout aggregate. No invented shard. |
| `minecraft:prismarine_shard` | Two exact shards pay the grid recipe for one Upgrade Aquatic prismarine rod. One is also the identity slot in the pack's aquatic-filter glyph definition (not evidence all other glyph slots are reachable). Hexerei's waterproof broom tip takes two shards but also a conduit, dark prismarine and a prismarine block. | One shard from one block is salvage, not a broom unlock. Existing Goety pulverizing pays four shards for the same block; shells already supply shards without either machine. No `minecraft:prismarine_crystals` jackpot. |

## Source splits and yield per original rock

One original rock → one existing `kubejs:crushed_lining_<namespace>_<path>` → **choose** grout or one sift. Never run dry and wet serially on the same feed. Codes below define the full recipe for every row in the roster. Use exact listed inputs (or an exact generated list), not `forge:stone` or a runtime name classifier. No ore-family feed, polished stair/slab, ore-host variant or sediment joins by tag.

**How to read the numbers:** expected individual items per **16 original rocks**, not a 16-input recipe. `12 gravel piles` means a 12/16 roll for one pile on each sift, not a twelve-item payout. `16 clay balls` means one guaranteed per feed. For two products use separate rolls at the stated rates; their sum is the budget. Same in the wet column means identical outputs/chances, not another bonus. One filled input slot; never consume a mesh as material. Use String Mesh for **keep** profiles unless a later mesh is specified, by hand or powered with identical matching state; omit higher-mesh copies unless needed for a proven compatibility reason. Keep the ore routes distinct. Dry-only/wet-only means **no match and no consumption** in the other state, not a blank reward.

The baseline terrain catalogue returns at most 25% in block-equivalent material; use four block-equivalents per 16 original rocks as a ceiling, not an entitlement. Four matching SubWild piles, four calcite shards or four clay balls = one respective block. Piles and shards make common returns more frequent without increasing total material. Chert is a deliberate exception: one flint per feed, no other product. Compare it to other flint sources, not to rebuilding a rock from grit; check for cheap ways to craft chert. Prismarine recovery uses its four-shard crafting cost. This avoids paying a whole rock for putting it through two stations. It also means hand work can feel unrewarding: a 4/16 target still misses about one time in three over four feeds. Test that explicitly; don't ship an irritating roll or promise deterministic batches the handheld cannot do.

| Code / recommendation | Dry (per 16) | Wet (per 16) | Player choice |
|---|---|---|---|
| G · keep, coarse stone | 12 gravel piles + 4 sand piles | same | Use common spoil without hunting a specialist. Cobbling or heating doesn't enrich it. |
| C · keep, conglomerate | 16 gravel piles | 12 gravel piles + 4 dirt piles | Clean gravel or a little host matrix; no speculative flint jackpot. |
| F · keep, crystalline mixed rock | 12 sand piles + 4 gravel piles | 12 sand piles + 1 ordinary quartz | Common rock is a poor quartz source; scout for quartzite instead. |
| S / R · keep, sandstones | 16 matching sand / red sand piles | same | Return the original color, one handful per feed. See **H** for smooth red. |
| P · defer, pink sandstone | none | none | No verified loose pink fraction; keep the aggregate for grout. |
| T · keep, fired terracotta | 8 sand piles | 4 clay balls | Modest material salvage; dye or firing confers no mineral premium. |
| L · keep, laminated fines | 8 sand piles + 4 gravel piles | 8 sand piles + 4 clay balls | Slate/siltstone yields mixed fines; not equivalent to a kaolin seam. |
| M · keep, mudstone | 8 sand piles | 8 clay balls | More binder than slate, less than kaolin. |
| K · keep, kaolin | 8 sand piles | **16 clay balls** | One wet feed reliably pays the grout binder. Colored variants do not yield dyes. |
| B · keep, carbonate | 12 calcite shards + 4 gravel piles | same | Collect the carbonate fraction; assemble shards only if a later recipe needs a block. |
| W · keep, white chalk | **16 calcite shards** | same | One clean shard per feed. Don't mint ritual chalk or return a calcite block from the mesh. |
| J · keep, chert | **16 flint** | same | One crushed chert reliably yields one flint. Two chert pay an axe's flint slots; four pay a hook's. No bonus rolls. |
| Q · keep, quartzite | **4 ordinary quartz** | same | Budget ~4 rock per quartz vs one guaranteed per crushed Tin Quartz on wet Andesite Mesh. No Certus or gem chips. |
| O · no sift, obsidian glass | no split | no split | Choose before milling: Kaleidoscope for grout aggregate; whole vanilla obsidian directly through Wheels for powder (25%). The four exact SubWild whole blocks have matching Wheels recipes (see audit below). |
| A · keep, aquatic salvage | no split | **16 prismarine shards** (one per block) | Wet String Mesh. A 1/4 return on a crafted block; no crystals. Deliberately not an ocean-exclusive reward. |
| H · defer, smooth red sandstone family | candidate R | candidate R | A loaded mill recipe accepted ordinary sand for smooth **red** sandstone. Verify the cross-color and downstream gold path first. No recipe while held. |
| V · keep, magma | **16 magma cream** (dry Brass Mesh) | no split | Grind one magma block → one crushed magma (existing); recover one cream rather than all four. Keep the intact-block spouting and Tinkers melting alternatives. Verify Brass Mesh timing against Overworld magma and the Hotstone-to-magma route before opening this source; don't assume a handheld mesh needs a placed machine. No lava, blaze powder, sulfur or Hotstone metal assay. |

**Why specialists beat random jackpots:** kaolin guarantees a binder; chert substitutes flint for ordinary grit; quartzite targets the ordinary AE2/PowerGrid slot. Each changes the choice *at the rock face*. No diamond, lapis, sapphire, sulfur, salts, metal, magic reagent, or generic treasure roll on ordinary terrain. Familiar rock beneath moss, heat or water stays familiar. A `wet_*` input is not a waterlogged mesh.

## Exact roster (one decision per source)

Prepend the heading namespace and a colon to each path. Section order matches `grout_linings.json`; each source's split, disposition, cost and consumer are given by its code above.

### `minecraft` — 23

| Source path | Code |
|---|---|
| `andesite` | G |
| `basalt` | G |
| `blackstone` | G |
| `brown_terracotta` | T |
| `cobbled_deepslate` | G |
| `cobblestone` | G |
| `diorite` | F |
| `granite` | F |
| `light_gray_terracotta` | T |
| `magma_block` | V |
| `mossy_cobblestone` | G |
| `obsidian` | O |
| `orange_terracotta` | T |
| `prismarine` | A |
| `red_sandstone` | R |
| `red_terracotta` | T |
| `sandstone` | S |
| `smooth_red_sandstone` | H |
| `smooth_sandstone` | S |
| `stone` | G |
| `terracotta` | T |
| `white_terracotta` | T |
| `yellow_terracotta` | T |

### `regions_unexplored` — 3

| Source path | Code |
|---|---|
| `argillite` | M |
| `chalk` | W |
| `mossy_stone` | G |

### `subwild` — 38

| Source path | Code |
|---|---|
| `hot_andesite` | G |
| `hot_basalt` | G |
| `hot_blackstone` | G |
| `hot_diorite` | F |
| `hot_granite` | F |
| `hot_obsidian` | O |
| `hot_red_sandstone` | R |
| `hot_sandstone` | S |
| `hot_smooth_red_sandstone` | H |
| `hot_smooth_sandstone` | S |
| `hot_stone` | G |
| `molten_andesite` | G |
| `molten_basalt` | G |
| `molten_blackstone` | G |
| `molten_diorite` | F |
| `molten_granite` | F |
| `molten_obsidian` | O |
| `molten_red_sandstone` | R |
| `molten_sandstone` | S |
| `molten_smooth_red_sandstone` | H |
| `molten_smooth_sandstone` | S |
| `molten_stone` | G |
| `mossy_andesite` | G |
| `mossy_basalt` | G |
| `mossy_blackstone` | G |
| `mossy_diorite` | F |
| `mossy_granite` | F |
| `mossy_obsidian` | O |
| `mossy_red_sandstone` | R |
| `mossy_sandstone` | S |
| `mossy_smooth_red_sandstone` | H |
| `mossy_smooth_sandstone` | S |
| `mossy_stone` | G |
| `wet_andesite` | G |
| `wet_diorite` | F |
| `wet_granite` | F |
| `wet_obsidian` | O |
| `wet_stone` | G |

### `unearthed` — 39

| Source path | Code |
|---|---|
| `beige_limestone` | B |
| `cobbled_beige_limestone` | B |
| `cobbled_dark_slate` | L |
| `cobbled_deep_beige_limestone` | B |
| `cobbled_deep_grey_limestone` | B |
| `cobbled_deep_limestone` | B |
| `cobbled_deep_phyllite` | L |
| `cobbled_grey_limestone` | B |
| `cobbled_limestone` | B |
| `cobbled_phyllite` | L |
| `cobbled_slate` | L |
| `conglomerate` | C |
| `dark_slate` | L |
| `deep_beige_limestone` | B |
| `deep_conglomerate` | C |
| `deep_gabbro` | G |
| `deep_granodiorite` | F |
| `deep_grey_limestone` | B |
| `deep_limestone` | B |
| `deep_mudstone` | M |
| `deep_phyllite` | L |
| `deep_rhyolite` | F |
| `deep_siltstone` | L |
| `deep_weathered_rhyolite` | F |
| `deep_white_granite` | F |
| `gabbro` | G |
| `granodiorite` | F |
| `grey_limestone` | B |
| `limestone` | B |
| `mudstone` | M |
| `phyllite` | L |
| `pillow_basalt` | G |
| `quartzite` | Q |
| `rhyolite` | F |
| `schist` | L |
| `siltstone` | L |
| `slate` | L |
| `weathered_rhyolite` | F |
| `white_granite` | F |

## Implementation audit and remaining evidence

`node scripts/test_lining_splits.js` checks the complete roster, each mesh/state and every one-item roll against the yield table. It expects 186 sift recipes (92×2, one dry-only magma, one wet-only prismarine) and four Wheels additions. `--loaded <runtime-dumps-directory>` checks the same contracts and input overlaps against an actual restarted candidate. The previous roster was also checked under the pinned Rhino. These are not survival or multiplayer tests.

- **Prismarine cleared:** the loaded native grid `projectvibrantjourneys:prismarine_shard_from_seashells` is one shell → one shard. PVJ has enabled seashell generation, and the pinned shell loot table itself has a 12.5% shard drop. Four fish scales can make one block; Malum can transmute clay to a block. These alternate sources make this salvage, not an ocean-visit proof. One shard per wet feed costs the entire block and is below Goety's existing four-shard pulverize path. Check discovery rates in play; nothing here creates a crystal.
- **Obsidian:** the pinned SubWild loot tables give ordinary obsidian for hot/wet, ordinary or Silk-Touch molten for molten, and mossy for mossy. The loaded molten craft costs a full obsidian plus lava, and the mossy one costs an obsidian plus a vine. No other loaded Wheels match on those four exact variants was found. Keep vanilla's existing 500-tick/25% route and match it exactly for whole variants; don't count a registered hot/wet item as a documented survival drop.
- **Magma and chert:** the loaded Brass Mesh costs a brass ingot, four tool handles and four sticks; it is not the basic String Mesh. It does not itself prove a Nether visit. Overworld magma or four Hotstone chunks can supply a magma block; one cream still does not pay the Nether wart/blaze powder libation slots, the boiler's other parts, or make its own four-cream block. No chert item-producing recipe showed up in the reference recipe dump. Keep existing gravel/flint sources; any time saving from mining chert is intentional.
- **Five gaps:** there is no verified loose pink sand with a consumer. H's smooth red host has a direct ordinary-sand mill input; do not add its recovery. R (non-smooth red sandstone) stays eligible: Goety can pulverize smooth to regular, but the same Goety system already converts regular to a full red sand rather than one quarter. The new R route doesn't improve that chain. Hot/mossy/molten forms cannot add a yield premium. These holds aren't closed by counting grout twice.

- **Close the actual cycles.** One quartz + one andesite craft four rhyolite; four wet F feeds would return **0.25 quartz** on average, not four quartz. Two gravel + two coarse dirt make four conglomerate; four dry C feeds return four gravel piles (= one gravel). One stone + one calcite make two travertine; two B feeds return 1.5 calcite shards on average (= 0.375 calcite blocks). The historical kaolin craft used five ordinary sand + four clay **blocks** for nine kaolin; washing nine would return nine of the 16 balls paid. Check reversible building forms, dyes, regolith, cheap cobble generators, drops and SubWild transformations on the actual pair. No enrichment by cycling a variant.
- **Preserve stage and locality, not just mass.** The old `smooth_red_sandstone_from_red_sand` accepted `kubejs:ordinary_sand`; `kubejs:sifting/migrated_create_splashing_red_sand` listed gold nuggets with Brass Mesh. Mass loss alone doesn't justify laundering ordinary sand into that stream. Keep H held; revisit the non-smooth R rows if a cheaper transition appears. Check `...splashing_gravel` (iron) and ordinary sand (clay) downstream; never pay those metals directly. For A and O keep the audited input costs above; no starter mill or mesh powder.
- **Compare what players give up.** Test kaolin wash against gathering native clay and the Ironstone clay fraction; chalk against Evaporite's guaranteed calcite; quartzite against Tin Quartz's targeted wash. Keep whole-block powered terrain routes as alternatives, not cumulative rewards. If an easy feed or an onerous sift displaces the intended ore, tune or omit the stone route rather than nerfing the ore or grout.
- **Representative hands-on checks, not the scope of the sink:** chert, plain kaolin, white chalk and quartzite. In a disposable world, record rocks and active minutes for two flint, one binder, four calcite shards for one marble input, one quartz; compare to the other available routes. Can you identify the right rock and finish a real craft? Can you wet-sift before your first bucket, without a placed Sifter? If not, keep independent clay access; do not turn this into a new startup gate. Compare the same feed/mesh/state by hand and powered, including a second player picking up the result. These are pending gameplay checks, not results from the friends' world or a new launch gate.
- **On the next matching runtime snapshot:** check exactly one eligible recipe per feed/mesh/water state; no matches for held/no-split states, whole rocks or ore feeds; no change to existing grout matches. Inspect fresh loaded recipes and item tags, representative payouts and already-saved aggregate stacks after restart. Recipe-only rollback removes these splits and leaves saved items, grout, worldgen and ore families untouched. No retrogen or world reset.
