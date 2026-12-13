package com.bettercontent.heattest;

import com.bettercontent.betterdrinkingwater.NativeDrinkProduction;
import com.bettercontent.betterindustrialheat.food.FoodThermalService;
import com.bettercontent.betterspicyfarmers.api.event.NativePlacedServingEvent;
import com.bettercontent.betterspicyfarmers.seasoning.KaleidoscopePlacedFood;
import com.chefmooon.ubesdelight.common.crafting.forge.BakingMatRecipeImpl;
import com.chefmooon.ubesdelight.common.crafting.ingredient.ChanceResult;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.NonNullList;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.Tag;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.Container;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.SimpleContainer;
import net.minecraft.world.item.*;
import net.minecraft.world.item.context.UseOnContext;
import net.minecraft.world.item.crafting.Ingredient;
import net.minecraft.world.item.crafting.Recipe;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.Vec3;
import net.minecraftforge.common.MinecraftForge;
import net.minecraftforge.common.capabilities.ForgeCapabilities;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.items.ItemStackHandler;
import net.minecraftforge.items.wrapper.RecipeWrapper;
import net.minecraftforge.registries.ForgeRegistries;
import top.theillusivec4.curios.api.CuriosApi;
import top.theillusivec4.curios.api.type.inventory.IDynamicStackHandler;
import vectorwing.farmersdelight.common.crafting.CookingPotRecipe;
import java.util.*;
import static com.bettercontent.heattest.HeatFixture.*;
import static com.bettercontent.heattest.Trial.*;

final class FoodTrials {
    static final String KEY = "better_industrial_heat_food", KC = "kaleidoscope_cookery:";
    static final FoodThermalService FOOD = FoodThermalService.INSTANCE;
    static List<Trial> all() {
        return List.of(new Storage(),new Drying(),new Gate(true),new Gate(false),new Drinks(),new Serving(),new Carried());
    }
    static ItemStack item(String id) {
        var stack = new ItemStack(Objects.requireNonNull(ForgeRegistries.ITEMS.getValue(new ResourceLocation(id))));
        require(!stack.isEmpty(),"absent item " + id);
        return stack;
    }
    static CompoundTag age(ItemStack stack) {
        var tag=stack.getTagElement(KEY);
        require(tag!=null && tag.contains("decay") && tag.contains("last_time"),"lost food age: "+stack);
        return tag;
    }
    static ItemStack seed(ItemStack stack,long time,double decay) {
        FOOD.state(stack,FoodThermalService.Storage.AMBIENT,time).putDouble("decay",decay);
        near(age(stack).getDouble("decay"),decay,0,"age seed");
        return stack;
    }

    static final class Storage extends Trial {
        Storage(){ super("thermal_storage",100); }
        boolean observe() {
            if (tick==0) for (var p : PAIR) {
                put(p,IH+"creative_cold_source");
                if (p.equals(A)) put(p.east(),PIPE);
                put(p.east(2),"minecraft:barrel");
                put(p.east(5),IH+"creative_heat_source");
                put(p.east(6),PIPE);
                put(p.east(7),"minecraft:barrel");
            }
            if (tick!=20 && tick!=100) return false;
            for (var p : List.of(A.east(2),B.east(2),A.east(7))) {
                Container barrel=(Container)be(p);
                if (tick==20) barrel.setItem(0,seed(new ItemStack(Items.BEEF),level.getGameTime(),.25));
                else barrel.setItem(1,new ItemStack(Items.APPLE)); // real inventory mutation forces lazy settlement
                barrel.setChanged();
                var stack=barrel.getItem(0);
                var state=age(stack);
                boolean cold=p.equals(A.east(2));
                sample(cold?"cold":p.equals(B.east(2))?"cut":"hot", "decay",state.getDouble("decay"),
                    "rate",state.getDouble("rate"),"settled",state.getLong("last_time"),"frozen",FOOD.isFrozen(stack));
                require(FOOD.isFrozen(stack)==cold && state.getLong("last_time")==level.getGameTime(),"wrong storage state or settlement");
                double elapsed=cold?0:tick-20;
                near(state.getDouble("decay"),.25+elapsed/(24000*FOOD.profile(stack).getDays()),1e-9,"elapsed age");
            }
            require(h(A.east())<90 && h(A.east(6))>150,"thermal gradient not established");
            return tick==100;
        }
    }

    static final class Drying extends Trial {
        Drying() { super("hexerei_drying",0); }
        @SuppressWarnings("unchecked") boolean observe() {
            var recipe=(Recipe<SimpleContainer>)level.getRecipeManager().byKey(new ResourceLocation("kubejs:food/drying_rack/beef")).orElseThrow();
            require(recipe.getClass().getName().startsWith("net.joefoxe.hexerei."),"not a live Hexerei recipe");
            for (double decay : new double[]{.25,1.25}) {
                var input=seed(new ItemStack(Items.BEEF),level.getGameTime(),decay);
                var rack=new SimpleContainer(input);
                boolean matches=recipe.matches(rack,level);
                sample(decay<1?"fresh":"stale","decay",decay,"matched",matches);
                require(matches==(decay<1),"rack freshness gate");
                if (matches) {
                    var output=recipe.assemble(rack,level.registryAccess());
                    require(output.is(item(IH+"dried_beef").getItem()) && age(output).equals(age(input)),"drying reset age");
                }
            }
            return true;
        }
    }

    /** Broad ingredients deliberately admit BOTH items, so a native ingredient mismatch cannot pass the negative. */
    static final class Gate extends Trial {
        final boolean pot;
        Gate(boolean pot) { super(pot?"farmers_pot":"ubes_mat",0); this.pot=pot; }
        boolean observe() {
            var id=new ResourceLocation("bc_heat_fixture:gate");
            var dried=item(IH+"dried_beef");
            var both=Ingredient.of(Items.BEEF,dried.getItem());
            var ingredients=NonNullList.of(Ingredient.EMPTY,both);
            var output=new ItemStack(Items.COOKED_BEEF);
            Recipe<RecipeWrapper> recipe=pot ? new CookingPotRecipe(id,"",null,ingredients,output,ItemStack.EMPTY,0,20)
                : new BakingMatRecipeImpl(id,"",ingredients,NonNullList.create(),Ingredient.EMPTY,
                    NonNullList.of(ChanceResult.EMPTY,new ChanceResult(output,1)),"minecraft:block.wood.hit");
            for (var stack : List.of(new ItemStack(Items.BEEF),dried)) {
                var slots=new ItemStackHandler(10);
                slots.setStackInSlot(0,stack);
                boolean matched=recipe.matches(new RecipeWrapper(slots),level);
                sample(stack==dried?"dried":"raw","ingredient",both.test(stack),"matched",matched);
                require(both.test(stack) && matched==(stack!=dried),"dried ingredient bypass");
            }
            return true;
        }
    }

    static final class Drinks extends Trial {
        Drinks(){super("water_cup_handoff",0);}
        boolean observe() {
            for (boolean paid : new boolean[]{true,false}) {
                var ingredient=seed(new ItemStack(Items.APPLE),level.getGameTime(),.375);
                var base=NativeDrinkProduction.base("minecraft:water",1000,new ItemStack(Items.WATER_BUCKET),"placed_item");
                var slots=new CompoundTag();
                if (paid) slots.put("0",ingredient.serializeNBT());
                // Call the actual Water owner boundary, not the Heat listener or a manually posted event.
                var cup=NativeDrinkProduction.decorate("teapot",level,item(KC+"mystery_tea").copyWithCount(4),base,List.of(ingredient),slots);
                var children=cup.getOrCreateTag().getList("better_industrial_heat:native_cup_children",Tag.TAG_COMPOUND);
                sample(paid?"paid":"unpaid","children",children.size(),"yield",cup.getCount());
                require(cup.getCount()==4 && children.size()==(paid?2:0),"cup inputs lost, duplicated or invented");
                if (paid) {
                    var child=ItemStack.of(children.getCompound(1));
                    require(child.is(Items.APPLE) && child.getCount()==1 && age(child).equals(age(ingredient)),"cup age drift");
                }
            }
            return true;
        }
    }

    public static final class Serving extends Trial {
        final List<ItemStack> portions=new ArrayList<>();
        Serving(){super("spice_placed_bite",0);}
        @SubscribeEvent public void bite(NativePlacedServingEvent event) {
            if (event.player()==player(level,0)) portions.add(event.serving());
        }
        boolean observe() {
            var player=player(level,0);
            var hand=InteractionHand.MAIN_HAND;
            var original=player.getMainHandItem().copy();
            MinecraftForge.EVENT_BUS.register(this);
            try {
                for (var p : PAIR) {
                    double expected=p.equals(A)?.375:.125;
                    player.teleportTo(level,p.getX()+.5,p.getY(),p.getZ()-1.5,0,0);
                    var stack=seed(item(KC+"dark_cuisine").copyWithCount(2),level.getGameTime(),expected);
                    player.setItemInHand(hand,stack);
                    var hit=new BlockHitResult(Vec3.atBottomCenterOf(p),Direction.UP,p.below(),false);
                    require(stack.useOn(new UseOnContext(player,hand,hit)).consumesAction() && stack.getCount()==1,"native food placement");
                    player.setItemInHand(hand,ItemStack.EMPTY);
                    player.getFoodData().setFoodLevel(8);
                    var state=level.getBlockState(p);
                    int before=KaleidoscopePlacedFood.remaining(state);
                    state.use(level,player,hand,new BlockHitResult(Vec3.atCenterOf(p),Direction.UP,p,false));
                    int after=KaleidoscopePlacedFood.remaining(level.getBlockState(p));
                    sample(p.equals(A)?"older":"younger","before",before,"after",after,"events",portions.size());
                    require(before>0 && before-after==1 && portions.size()==1,"no single paid bite");
                    near(age(portions.remove(0)).getDouble("decay"),expected,1e-9,"bite age");
                }
            } finally { MinecraftForge.EVENT_BUS.unregister(this); player.setItemInHand(hand,original); }
            return true;
        }
    }

    static final class Carried extends Trial {
        IDynamicStackHandler slot;
        int index;
        Carried(){super("curios_carried",205);}
        boolean observe() {
            var player=player(level,0);
            var inventory=player.getInventory();
            if (tick==0) {
                var bag=item("sophisticatedbackpacks:backpack");
                var curios=CuriosApi.getCuriosInventory(player).resolve().orElseThrow();
                slot=curios.getCurios().values().stream().map(s->s.getStacks())
                    .filter(s->s.getSlots()>0 && s.getStackInSlot(0).isEmpty() && s.isItemValid(0,bag)).findFirst().orElseThrow();
                var food=seed(new ItemStack(Items.BEEF),level.getGameTime(),.25);
                var inner=bag.getCapability(ForgeCapabilities.ITEM_HANDLER).resolve().orElseThrow();
                require(inner.insertItem(0,food.copy(),false).isEmpty(),"bag insert");
                slot.setStackInSlot(0,bag);
                index=inventory.getFreeSlot();
                require(index>=0,"no matched inventory slot");
                inventory.setItem(index,food);
                sample("seed","time",level.getGameTime(),"decay",.25);
                return false;
            }
            if (tick<200) return false;
            var carried=inventory.getItem(index);
            var nested=slot.getStackInSlot(0).getCapability(ForgeCapabilities.ITEM_HANDLER).resolve().orElseThrow().getStackInSlot(0);
            var control=age(carried);
            var inside=age(nested);
            sample("settled","carried",control.getDouble("decay"),"nested",inside.getDouble("decay"));
            require(carried.is(Items.BEEF) && nested.is(Items.BEEF) && control.getDouble("decay")>.25 && inside.equals(control),"Curios missed or duplicated carried time");
            return true;
        }
    }
}
