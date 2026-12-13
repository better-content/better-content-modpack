package com.bettercontent.heattest;

import com.bettercontent.betterindustrialheat.api.HeatCapabilities;
import com.bettercontent.betterindustrialheat.content.heat.ThermalSurfaceMachine;
import net.minecraft.core.BlockPos;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.material.Fluids;
import net.minecraftforge.common.capabilities.ForgeCapabilities;
import net.minecraftforge.fluids.FluidStack;
import java.util.*;
import static com.bettercontent.heattest.HeatFixture.*;
import static net.minecraftforge.fluids.capability.IFluidHandler.FluidAction.EXECUTE;

/** Quiescent machines: no passive pipe loss, fuel burn, boiler demand or eligible coolant exchange. */
final class PersistenceTrial extends Trial {
    private final boolean restore;
    private int unloaded = -1, connected = -1;
    PersistenceTrial(boolean restore) { super(restore ? "restart" : "chunk_reload",900); this.restore=restore; }

    static Map<String,Object> observeState(Level world) {
        var heater=Objects.requireNonNull(world.getBlockEntity(A));
        var rated=(ThermalSurfaceMachine)heater;
        var cooler=Objects.requireNonNull(world.getBlockEntity(A.east(2)));
        var fire=Objects.requireNonNull(world.getBlockEntity(A.east(4)));
        var tank=cooler.getCapability(ForgeCapabilities.FLUID_HANDLER).resolve().orElseThrow().getFluidInTank(0);
        var fuel=fire.getCapability(ForgeCapabilities.ITEM_HANDLER).resolve().orElseThrow().getStackInSlot(0);
        var cap=HeatCapabilities.INSTANCE.getHEAT();
        return Map.of("transfer",rated.transferRatio(),"envelope",rated.envelopeRatio(),
            "boiler",heater.getCapability(cap).resolve().orElseThrow().getHeat(),
            "cooler",cooler.getCapability(cap).resolve().orElseThrow().getHeat(),
            "water",tank.getFluid()==Fluids.WATER?tank.getAmount():-1,
            "firebox",fire.getCapability(cap).resolve().orElseThrow().getHeat(),"coal",fuel.is(Items.COAL)?fuel.getCount():-1);
    }

    boolean observe() {
        if (!restore && tick==0) {
            for (var p : PAIR) for (var q : BlockPos.betweenClosed(p.offset(-2,0,-1),p.offset(8,4,2)))
                if (!level.isEmptyBlock(q)) level.setBlockAndUpdate(q,Blocks.AIR.defaultBlockState());
            // Independent dormant chains, one to reconnect after each recovery. Neither is reseeded.
            for (var p : List.of(B,B.east(5))) {
                put(p,Surfaces.FIRE);
                heat(p).setHeat(280);
                put(p.east(2),Surfaces.BOILER);
            }
            Surfaces.place(this,A,Surfaces.BOILER);
            heat(A).setHeat(213.25f);
            put(A.east(2),IH+"coolant_exchanger");
            heat(A.east(2)).setHeat(75);
            require(fluid(A.east(2)).fill(new FluidStack(Fluids.WATER,500),EXECUTE)==500,"water seed");
            put(A.east(4),Surfaces.FIRE);
            heat(A.east(4)).setHeat(400);
            require(be(A.east(4)).getCapability(ForgeCapabilities.ITEM_HANDLER).resolve().orElseThrow()
                .insertItem(0,new ItemStack(Items.COAL,3),false).isEmpty(),"coal seed");
        }
        if (tick<20) return false;
        if (!restore && unloaded<0) {
            if (tick==20) {
                sample("before","state",observeState(level));
                move(level,A.east(480));
            } else if (!level.hasChunk(A.getX()>>4,A.getZ()>>4)) {
                unloaded=tick;
                sample("unloaded","resident",false);
                move(level,A);
            }
            return false;
        }
        if (!restore && tick-unloaded<60) return false;
        require(level.isLoaded(A),"arena did not reload");
        var source=restore?B.east(5):B;
        if (connected<0) {
            if (level.getGameTime()%20!=1) return false;
            require(level.isLoaded(source) && h(source)==280 && h(source.east(2))==100,"dormant heat changed before reconnection");
            put(source.east(),PIPE);
            sample("reconnect","source",h(source),"pipe",h(source.east()),"sink",h(source.east(2)));
            connected=tick;
            return false;
        }
        if (tick-connected<8) return false;
        require(h(source)<280 && h(source.east(2))>100,"reloaded endpoints did not resume transfer");
        near(h(source)+h(source.east())+h(source.east(2)),480,.02,"reloaded network ledger");
        var snapshot=observeState(level);
        sample("after","state",snapshot,"source",h(source),"pipe",h(source.east()),"sink",h(source.east(2)));
        require(snapshot.equals(Map.of("transfer",.75f,"envelope",.75f,"boiler",213.25f,"cooler",75f,
            "water",500,"firebox",400f,"coal",3)),"machine state reset or duplicated");
        return true;
    }
}
