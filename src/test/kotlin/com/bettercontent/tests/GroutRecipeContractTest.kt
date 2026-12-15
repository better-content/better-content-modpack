package com.bettercontent.tests

import com.fasterxml.jackson.module.kotlin.jacksonObjectMapper
import org.junit.jupiter.api.Assertions.*
import org.junit.jupiter.api.Tag
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.io.TempDir
import java.nio.file.Files
import java.nio.file.Path
import java.time.Duration

/** Source-level recipe contract; native recipe-registry acceptance remains separate. */
@Tag("fast")
class GroutRecipeContractTest {
    private val root = Path.of("").toAbsolutePath()
    private fun text(path: String) = Files.readString(root.resolve(path))

    @Test fun threeDistinctMilledPaletteRocksAndClayProduceOrdinaryGrout(@TempDir temp: Path) {
        Commands.run(listOf("node", "-e", """
            const fs = require('fs'), vm = require('vm');
            const recipes = new Map(), removals = [];
            const record = data => ({id: id => {
                if (recipes.has(id)) throw Error('duplicate recipe ' + id);
                recipes.set(id, data);
            }});
            vm.runInNewContext(fs.readFileSync('kubejs/server_scripts/progression/10_hand_workshop.js', 'utf8'), {
                JsonIO: {read: path => {
                    const data = JSON.parse(fs.readFileSync(path, 'utf8'));
                    // Rhino exposes Java List.forEach(Consumer), without a JS array index.
                    data.values.forEach = consumer => { for (const id of data.values) consumer(id); };
                    return data;
                }},
                Platform: {isLoaded: () => false},
                ServerEvents: {
                    recipes: fn => fn({
                        remove: filter => removals.push(filter),
                        shaped: (result, pattern, key) => record({result, pattern, key}),
                        shapeless: (result, ingredients) => record({result, ingredients}),
                        smelting: (result, input) => record({result, input, type: 'smelting'}),
                        blasting: (result, input) => record({result, input, type: 'blasting'}),
                        custom: recipe => record(recipe)
                    })
                }
            });
            const palette = JSON.parse(fs.readFileSync('kubejs/data/kubejs/tags/items/grout_linings.json', 'utf8')).values;
            if (palette.length !== 103 || new Set(palette).size !== 103 ||
                palette.some(id => typeof id !== 'string' || !/^(minecraft|unearthed|subwild|regions_unexplored):[a-z_]+$/.test(id)))
                throw Error('expected 103 unique exact item IDs in the approved palette');
            const eligible = new Set(palette);
            for (const id of ['minecraft:granite', 'minecraft:magma_block', 'minecraft:mossy_cobblestone', 'unearthed:rhyolite', 'subwild:mossy_stone',
                'regions_unexplored:chalk', 'regions_unexplored:argillite', 'regions_unexplored:mossy_stone',
                'unearthed:gabbro', 'unearthed:slate', 'unearthed:cobbled_slate', 'unearthed:phyllite',
                'unearthed:cobbled_phyllite', 'unearthed:quartzite', 'unearthed:schist']) {
                if (!eligible.has(id)) throw Error('missing grout ingredient ' + id);
            }
            for (const id of ['minecraft:moss_block', 'natures_spirit:red_moss_block', 'minecraft:fire_coral_block', 'minecraft:blue_ice', 'minecraft:snow_block', 'minecraft:clay',
                'minecraft:gravel', 'minecraft:sand', 'subwild:mossy_gravel', 'natures_spirit:sandy_soil', 'unearthed:slate_regolith']) {
                if (eligible.has(id)) throw Error('excluded block added to grout palette: ' + id);
            }
            const annotations = JSON.parse(fs.readFileSync('kubejs/config/hover_annotations.json', 'utf8')).annotations;
            if (annotations.some(row => row.concept_id === 'matter.metallurgy.grout_ingredient' ||
                row.selector.item === 'tconstruct:grout' || row.selector.items?.includes('tconstruct:grout')))
                throw Error('retired grout tooltips still present');
            const routes = [...recipes].filter(([id]) => id.startsWith('kubejs:hand_workshop/grout/linings_'));
            if (routes.length !== 42 ||
                [...recipes.keys()].filter(id => id.startsWith('kubejs:hand_workshop/grout/')).length !== routes.length + 2)
                throw Error('unexpected grout recipe count (including obsolete routes)');
            const byItem = new Map(), registered = new Map();
            const io = {read:p=>JSON.parse(fs.readFileSync(p,'utf8'))};
            vm.runInNewContext(fs.readFileSync('kubejs/startup_scripts/progression/grout_aggregate.js','utf8'), {
                JsonIO:io, StartupEvents:{registry:(type,fn)=>fn({create:id=>{
                    if(type!=='item' || registered.has(id)) throw Error('duplicate aggregate '+id);
                    const attrs={}; registered.set(id,attrs);
                    return {displayName(){return this},texture(v){attrs.sprite=v;return this},color(layer,v){attrs.tint=v;return this}};
                }})}
            });
            vm.runInNewContext(fs.readFileSync('kubejs/server_scripts/processing/grout_aggregate.js','utf8'), {
                JsonIO:io, ServerEvents:{recipes:fn=>fn({custom:record,remove:f=>removals.push(f)})}
            });
            // No native polish/smooth recipe may compete for the same mill input.
            const prefix='kaleidoscope_cookery:millstone/';
            for (const suffix of ['polished_andesite_from_andesite','polished_basalt_from_basalt','polished_blackstone_from_blackstone',
                'polished_deepslate_from_cobbled_deepslate','polished_diorite_from_diorite','polished_granite_from_granite',
                'smooth_red_sandstone_from_red_sandstone','smooth_sandstone_from_sandstone']) {
                if (!removals.some(f=>f.id===prefix+suffix)) throw Error('native mill overlap: '+suffix);
            }
            for (const [suffix,base] of [['cobblestone_from_stone','forge:stone'],['smooth_stone_from_cobblestone','forge:cobblestone']]) {
                const ing=recipes.get(prefix+suffix)?.ingredient;
                if (!removals.some(f=>f.id===prefix+suffix) || ing?.type!=='forge:difference' ||
                    ing.base.tag!==base || ing.subtracted.tag!=='kubejs:grout_linings') throw Error('broad mill overlap: '+suffix);
            }
            for (const [index,source] of palette.entries()) {
                const id='crushed_lining_'+source.replace(':','_'), attrs=registered.get(id);
                const mill=recipes.get('kubejs:grout_milling/'+source.replace(':','/'));
                if(!attrs || attrs.sprite!=='kubejs:item/crushed_lining_base' || !/^#[0-9a-f]{6}$/.test(attrs.tint) ||
                    mill?.type!=='kaleidoscope_cookery:millstone' || mill.ingredient.item!==source || mill.result.item!=='kubejs:'+id)
                    throw Error('bad milling or item definition: '+source);
                byItem.set('kubejs:'+id,index);
            }
            if (registered.get('calcite_shard')?.sprite !== 'kubejs:item/crushed_lining_base') throw Error('missing calcite shard');
            for (const retired of ['minecraft:moss_block','natures_spirit:red_moss_block']) {
                if (!registered.has('crushed_lining_'+retired.replace(':','_')) ||
                    recipes.has('kubejs:grout_milling/'+retired.replace(':','/'))) throw Error('retired moss contract: '+retired);
            }
            const triples = new Set();
            const n = palette.length;
            for (const [id, recipe] of routes) {
                if (recipe.type !== 'minecraft:crafting_shapeless' || recipe.result?.item !== 'tconstruct:grout' ||
                    recipe.result?.count !== 3 || recipe.ingredients?.length !== 4 ||
                    recipe.ingredients[3].item !== 'minecraft:clay_ball')
                    throw Error('invalid grout result or slots: ' + id);
                const used = new Set();
                const slots = recipe.ingredients.slice(0,3).map(group => {
                    if (!Array.isArray(group) || group.length === 0) throw Error('empty ingredient group: ' + id);
                    return group.map(ingredient => {
                        const index = byItem.get(ingredient.item);
                        if (Object.keys(ingredient).length !== 1 || index === undefined || used.has(index))
                            throw Error('overlapping slots or non-palette ingredient: ' + id);
                        used.add(index);
                        return index;
                    });
                });
                for (const a of slots[0]) for (const b of slots[1]) for (const c of slots[2]) {
                    const lo = Math.min(a, b, c), hi = Math.max(a, b, c);
                    const mid = a + b + c - lo - hi;
                    triples.add((lo * n + mid) * n + hi);
                }
            }
            // Disjoint slots prove repeats cannot match. Count all covered unordered triples.
            if (triples.size !== n * (n - 1) * (n - 2) / 6) throw Error('some distinct triples cannot craft grout');
            for (const [suffix, type] of [['seared_brick', 'smelting'], ['seared_brick_blasting', 'blasting']]) {
                const recipe = recipes.get('kubejs:hand_workshop/grout/' + suffix);
                if (!recipe || recipe.type !== type || recipe.result !== 'tconstruct:seared_brick' || recipe.input !== 'tconstruct:grout')
                    throw Error('missing grout firing route ' + type);
            }
            if (!removals.some(filter => filter.output === 'tconstruct:grout') ||
                !removals.some(filter => filter.input === 'tconstruct:grout'))
                throw Error('native clay and processing defaults not replaced');
            if ([...recipes.values()].some(recipe => JSON.stringify(recipe).includes('font_grout') ||
                JSON.stringify(recipe).includes('refractory_compound')))
                throw Error('retired grout intermediate still has a recipe');
        """.trimIndent()), root, temp.resolve("grout-recipes.log"), timeout = Duration.ofSeconds(15))
    }

    @Test fun retiredCustomItemsAreNotRegisteredOrRequired() {
        val startup = text("kubejs/startup_scripts/progression/20_transition_items.js")
        val hover = text("kubejs/config/hover_annotations.json")
        val policy = jacksonObjectMapper().readTree(root.resolve("kubejs/config/crafting_policy.json").toFile())
        for (id in listOf("refractory_compound", "nether_font_grout", "aether_font_grout", "bumblezone_font_grout")) {
            assertFalse(startup.contains(id), "retired item still registered: $id")
            assertFalse(hover.contains(id), "retired item still annotated: $id")
            assertFalse(policy.toString().contains(id), "retired item still required: $id")
        }
        assertTrue(policy.path("capability_roots").any { root ->
            root.path("capability").asText() == "tconstruct.seared_metallurgy" &&
                root.path("required_proofs").map { it.asText() } == listOf("tconstruct:grout", "tconstruct:seared_brick")
        })
    }
}
