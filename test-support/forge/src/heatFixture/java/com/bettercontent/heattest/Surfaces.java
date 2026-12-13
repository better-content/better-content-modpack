package com.bettercontent.heattest;

import com.bettercontent.betterindustrialheat.content.heat.ThermalSurfaceMachine;
import com.simibubi.create.content.kinetics.crafter.MechanicalCraftingInventory;
import com.simibubi.create.content.kinetics.crafter.RecipeGridHandler;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.ListTag;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.inventory.CraftingContainer;
import net.minecraft.world.inventory.TransientCraftingContainer;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.context.DirectionalPlaceContext;
import net.minecraft.world.item.crafting.ShapedRecipe;
import net.minecraftforge.registries.ForgeRegistries;
import slimeknights.tconstruct.library.materials.definition.MaterialVariantId;
import slimeknights.tconstruct.library.tools.part.ToolPartItem;
import static com.bettercontent.heattest.Trial.*;

/** Live Create grid and TCon part, not pre-baked settings or hand-written output NBT. */
final class Surfaces {
    static final String FIRE = IH + "thermal_firebox", BOILER = IH + "boiler_heater";
    static final ResourceLocation HEARTH = new ResourceLocation("kubejs:world_axioms/captive_hearth/firebox");

    static void place(Trial trial, BlockPos pos, String output) {
        var level = trial.level;
        var manager = level.getRecipeManager();
        if (output.equals(FIRE) && manager.byKey(HEARTH).isEmpty()) {
            // The firebox is axiom-gated. Keep the functional chain, never imply a survival craft.
            trial.result.put("firebox", "fixture_only_no_hearth_recipe");
            trial.put(pos, FIRE);
            return;
        }
        var matches = manager.getRecipes().stream().filter(ShapedRecipe.class::isInstance)
            .map(ShapedRecipe.class::cast).filter(r -> output.equals(String.valueOf(ForgeRegistries.ITEMS
                .getKey(r.getResultItem(level.registryAccess()).getItem())))).toList();
        require(matches.size() == 1, "expected one active rated recipe for " + output + ": " + matches.size());
        ShapedRecipe recipe = matches.get(0);
        var entries = new ListTag();
        int plate = -1;
        for (int i=0; i<recipe.getIngredients().size(); i++) {
            var ingredient = recipe.getIngredients().get(i);
            var stack = ingredient.isEmpty() ? ItemStack.EMPTY : java.util.Arrays.stream(ingredient.getItems())
                .filter(s -> !s.is(net.minecraft.world.item.Items.BARRIER) && ingredient.test(s))
                .findFirst().orElse(ItemStack.EMPTY).copy();
            require(ingredient.isEmpty() || !stack.isEmpty(), recipe.getId() + " missing ingredient at " + i + ": " + ingredient.toJson());
            if (stack.getItem() instanceof ToolPartItem part) {
                require(plate == -1 && new ResourceLocation("tconstruct:large_plate").equals(ForgeRegistries.ITEMS.getKey(part)), "unexpected surface part");
                plate = i;
                stack = part.withMaterial(MaterialVariantId.parse("tconstruct:rock#stone"));
            }
            var entry = new CompoundTag();
            entry.putInt("x", i % recipe.getWidth());
            entry.putInt("y", recipe.getHeight() - 1 - i / recipe.getWidth());
            entry.put("item", stack.serializeNBT());
            entries.add(entry);
        }
        require(plate >= 0, "missing rated part");
        CraftingContainer grid;
        if (output.equals(FIRE)) {
            grid = new TransientCraftingContainer(HeatFixture.player(level,0).inventoryMenu, 3,3);
            for (int i=0;i<9;i++) grid.setItem(i, ItemStack.of(entries.getCompound(i).getCompound("item")));
        } else {
            var tag = new CompoundTag();
            tag.put("Grid", entries);
            var grouped = RecipeGridHandler.GroupedItems.read(tag);
            grouped.calcStats();
            grid = new MechanicalCraftingInventory(grouped);
        }
        require(recipe.matches(grid, level), "live grid rejected " + recipe.getId());
        var stack = recipe.assemble(grid, level.registryAccess());
        require(stack.getCount() == (output.equals(PIPE) ? 4 : 1) && output.equals(String.valueOf(ForgeRegistries.ITEMS.getKey(stack.getItem()))), "wrong craft output");
        grid.setItem(plate, ItemStack.EMPTY);
        require(!recipe.matches(grid, level), "recipe accepted missing plate");
        var placed = ((BlockItem) stack.getItem()).place(new DirectionalPlaceContext(level,pos,Direction.WEST,stack,Direction.UP));
        require(placed.consumesAction(), "rated placement rejected");
        var machine = (ThermalSurfaceMachine) trial.be(pos);
        near(machine.transferRatio(), .75, .0001, "rock transfer");
        near(machine.envelopeRatio(), .75, .0001, "rock capacity");
        trial.sample("rated", "recipe", recipe.getId().toString(), "transfer", machine.transferRatio(), "envelope", machine.envelopeRatio());
    }
}
