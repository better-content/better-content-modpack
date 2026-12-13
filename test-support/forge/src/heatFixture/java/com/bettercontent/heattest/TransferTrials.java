package com.bettercontent.heattest;

import com.simibubi.create.api.boiler.BoilerHeater;
import com.simibubi.create.content.fluids.tank.FluidTankBlockEntity;
import com.simibubi.create.foundation.blockEntity.behaviour.BlockEntityBehaviour;
import me.desht.pneumaticcraft.api.PNCCapabilities;
import me.desht.pneumaticcraft.api.heat.IHeatExchangerLogic;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.block.state.properties.AttachFace;
import net.minecraft.world.level.block.state.properties.BlockStateProperties;
import net.minecraft.world.level.material.Fluids;
import net.minecraftforge.common.capabilities.ForgeCapabilities;
import net.minecraftforge.fluids.FluidStack;
import net.minecraftforge.fluids.FluidUtil;
import net.minecraftforge.registries.ForgeRegistries;
import org.patryk3211.powergrid.electricity.base.ThermalBehaviour;
import java.util.List;
import static com.bettercontent.heattest.HeatFixture.*;
import static com.bettercontent.heattest.Trial.*;
import static net.minecraftforge.fluids.capability.IFluidHandler.FluidAction.EXECUTE;

final class TransferTrials {
    static final String COIL = "powergrid:heating_coil", TANK = "create:fluid_tank";
    static List<Trial> all() {
        return List.of(new Gradient(1), new Gradient(-1), new PneumaticBalance(), new Ceiling(), new Removal(), new Branch(),
            new Boiler(), new Face(), new Coolant(false), new Coolant(true));
    }
    static ThermalBehaviour thermal(Trial t, BlockPos pos) {
        return java.util.Objects.requireNonNull(BlockEntityBehaviour.get(t.level,pos,ThermalBehaviour.TYPE), "no native Power Grid thermal behaviour");
    }
    static IHeatExchangerLogic pneu(Trial t, BlockPos pos, Direction side) {
        return t.be(pos).getCapability(PNCCapabilities.HEAT_EXCHANGER_CAPABILITY,side).resolve().orElseThrow();
    }

    // PG -- IH -- [IH/air] -- IH -- PN. No calls to production tick or transfer helpers.
    static final class Gradient extends Trial {
        final int sign;
        double bestSink, bestSource, bestPath;
        Gradient(int sign) { super(sign > 0 ? "grid_to_pneu" : "pneu_to_grid", 48); this.sign=sign; }
        boolean observe() {
            if (tick == 0) for (var p : PAIR) {
                put(p, COIL);
                put(p.east(), PIPE);
                if (p.equals(A)) put(p.east(2), PIPE);
                put(p.east(3), PIPE);
                // Let PNCR form its actual downward connection at placement. The default state
                // is a floating core with no supporting arm under the pack's block physics.
                var pos = p.east(3).above();
                var item = ForgeRegistries.ITEMS.getValue(new net.minecraft.resources.ResourceLocation("pneumaticcraft:heat_pipe"));
                var stack = new ItemStack(item);
                var placed = ((net.minecraft.world.item.BlockItem)item).place(new net.minecraft.world.item.context.DirectionalPlaceContext(
                    level,pos,Direction.DOWN,stack,Direction.UP));
                require(placed.consumesAction() && level.getBlockState(pos).getValue(BlockStateProperties.DOWN), "PNCR pipe not seated");
                pneu(this,pos,Direction.DOWN);
            }
            if (tick < 8) return false;
            for (var p : PAIR) {
                var pg = thermal(this,p);
                var pn = pneu(this,p.east(3).above(),Direction.DOWN);
                var ih = pneu(this,p.east(3),Direction.UP);
                if (tick == 8) {
                    for (int i : new int[]{1,2,3}) if (i != 2 || p.equals(A)) heat(p.east(i)).setHeat(100);
                    pg.setTemperature(sign > 0 ? 800 : 22);
                    pn.setTemperature(sign > 0 ? 295.15 : 850);
                }
                near(ih.getTemperature(), Math.max(0,CFG.pneumaticAmbientTemperature() +
                    (h(p.east(3))-CFG.pneumaticAmbientHeat())/CFG.pneumaticHeatPerKelvin()), .01,"pipe Kelvin view");
                near(h(p), CFG.powerGridAmbientHeat()+(pg.getTemperature()-CFG.powerGridAmbientTemperature())*
                    CFG.powerGridHeatPerDegree(), .01,"coil heat view");
                sample(p.equals(A) ? "connected" : "cut", "coilC",pg.getTemperature(),"coilHeat",h(p),
                    "west",h(p.east()),"link",p.equals(A) ? h(p.east(2)) : "air", "east",h(p.east(3)),"pnK",pn.getTemperature());
            }
            double grid = (h(B)-h(A))*sign;
            double pneumatic = (pneu(this,A.east(3).above(),Direction.DOWN).getTemperature() -
                pneu(this,B.east(3).above(),Direction.DOWN).getTemperature())*sign;
            double path = (h(A.east(3))-h(B.east(3)))*sign;
            if (tick == 8) {
                near(grid,0,.001,"initial coil"); near(pneumatic,0,.001,"initial pneumatic");
                near(path,0,.001,"initial pipe");
            }
            bestSource = Math.max(bestSource,sign > 0 ? grid : pneumatic);
            bestSink = Math.max(bestSink,sign > 0 ? pneumatic : grid);
            bestPath = Math.max(bestPath,path);
            if (tick < 48) return false;
            require(bestSource > .1 && bestSink > .1 && bestPath > .1,"no causal source/link/sink response above broken path");
            return true;
        }
    }

    /** Isolate the pneumatic boundary for a single non-environmental tick, then reverse the gradient. */
    static final class PneumaticBalance extends Trial {
        int seeded = -1, sign = 1;
        PneumaticBalance() { super("pneu_balance", 40); }
        boolean observe() {
            if (tick == 0) for (var p : PAIR) {
                put(p,PIPE);
                // Both PNCR calorimeters need the same passive support, even with the
                // connection absent. Enclose their non-test faces to exclude air cooling.
                for (var side : Direction.values()) {
                    if (side != Direction.DOWN && (side != Direction.WEST || p.equals(B)))
                        put(device(p).relative(side),"minecraft:bedrock");
                }
                put(device(p),"pneumaticcraft:compressed_iron_block");
            }
            if (tick<10) return false;
            if (seeded<0) {
                if (level.getGameTime()%20==19) return false;
                for (var p : PAIR) {
                    heat(p).setHeat(sign>0?130:100);
                    pneu(this,device(p),Direction.WEST).setTemperature(sign>0?295.15:415.15);
                }
                seeded=tick;
                return false;
            }
            var live=pneu(this,device(A),Direction.WEST);
            var cut=pneu(this,device(B),Direction.WEST);
            double debit=h(B)-h(A);
            double credit=(live.getTemperature()-cut.getTemperature())*live.getThermalCapacity();
            sample(sign>0?"out":"in", "debit",debit,"credit",credit,"liveK",live.getTemperature(),
                "cutK",cut.getTemperature(),"capacity",live.getThermalCapacity(),"liveHeat",h(A),"cutHeat",h(B));
            require(sign*debit>.01 && sign*credit>.01,"pneumatic exchange missing or reversed");
            near(credit,debit,.02,"pneumatic HU ledger");
            if (sign<0) return true;
            sign=-1; seeded=-1;
            return false;
        }
        BlockPos device(BlockPos p) { return p.east(p.equals(A)?1:2); }
    }

    static final class Ceiling extends Trial {
        Ceiling() { super("grid_ceiling", 4); }
        boolean observe() {
            if (tick == 0) for (var p : PAIR) put(p,COIL);
            if (tick < 4) return false;
            double scale = CFG.powerGridHeatPerDegree();
            double ceiling = CFG.powerGridAmbientTemperature() + (CFG.powerGridMaxHeat()-CFG.powerGridAmbientHeat())/scale;
            for (var p : List.of(B,A)) {
                float before = (float)(ceiling + (p.equals(A) ? 100 : -100));
                var pg = thermal(this,p);
                pg.setTemperature(before);
                var store = heat(p);
                near(pg.getTemperature(),before,.001,"native seed");
                near(store.extractHeat(1,true),1,0,"extract preview");
                near(store.addHeat(1,true),p.equals(A) ? 0 : 1,0,"add preview");
                near(pg.getTemperature(),before,.001,"simulation mutated native temperature");
                float debit = store.extractHeat(1,false);
                sample(p.equals(A) ? "saturated" : "linear", "beforeC",before,"afterC",pg.getTemperature(),
                    "expectedC",before-1/scale,"debit",debit);
                near(debit,1,0,"extraction");
                near(pg.getTemperature(),before-1/scale,.002,"one unit destroyed surplus temperature");
            }
            return true;
        }
    }

    static final class Removal extends Trial {
        Removal() { super("grid_removal", 4); }
        boolean observe() {
            if (tick == 0) for (var p : PAIR) put(p,COIL);
            if (tick < 4) return false;
            var old = heat(A);
            near(old.addHeat(1,false),1,0,"live add");
            level.removeBlock(A,false);
            float add = old.addHeat(1,false), take = old.extractHeat(1,false);
            put(A,COIL);
            float replacement = h(A);
            float stale = old.addHeat(1,false);
            var live = heat(B);
            float accepted = live.addHeat(1,false), supplied = live.extractHeat(1,false);
            sample("removed", "accepted",add,"extracted",take,"afterReplacement",stale,"replacementDelta",h(A)-replacement);
            sample("live", "accepted",accepted,"extracted",supplied);
            require(add==0 && take==0 && stale==0 && h(A)==replacement && accepted==1 && supplied==1, "stale or nonfunctional live interface");
            return true;
        }
    }

    static final class Branch extends Trial {
        int seeded = -1;
        Branch() { super("rated_branch", 40); }
        boolean observe() {
            if (seeded < 0) {
                if (level.getGameTime()%20 != 1) return false; // only four-tick transfers, no ambient round
                seeded=tick;
                for (var p : PAIR) {
                    Surfaces.place(this,p,PIPE);
                    near(heat(p).getMaxHeat(),300,.01,"rated capacity");
                    heat(p).setHeat(280);
                    for (int i : new int[]{-1,1,2}) { put(p.east(i),PIPE); heat(p.east(i)).setHeat(100); }
                    if (p.equals(A)) { put(p.south(),PIPE); heat(p.south()).setHeat(100); }
                    else { put(p.south(2),PIPE); heat(p.south(2)).setHeat(100); }
                }
            }
            for (var p : PAIR) {
                float leaf=h(p.south(p.equals(A)?1:2));
                double total=h(p)+leaf+h(p.west())+h(p.east())+h(p.east(2));
                sample(p.equals(A)?"connected":"cut", "total",total,"hub",h(p),"leaf",leaf,"tail",h(p.east(2)));
                near(total,680,.02,"unaccounted heat in closed branch");
                require(h(p)>=0 && h(p)<=300,"rated bounds");
            }
            if (tick-seeded < 15) return false;
            require(h(A.south())>101 && h(A.east(2))>101 && h(B.south(2))==100,"branch did not selectively deliver");
            return true;
        }
    }

    static final class Boiler extends Trial {
        boolean consumed;
        Boiler() { super("create_boiler",500); }
        boolean observe() {
            if (tick==0) for (var p : PAIR) {
                Surfaces.place(this,p,Surfaces.FIRE);
                if (p.equals(A)) Surfaces.place(this,p.east(),PIPE);
                Surfaces.place(this,p.east(2),Surfaces.BOILER);
                var tank=p.east(2).above();
                put(tank,TANK);
                require(be(p).getCapability(ForgeCapabilities.ITEM_HANDLER).resolve().orElseThrow()
                    .insertItem(0,new ItemStack(Items.COAL),false).isEmpty(),"firebox fuel rejected");
            }
            if (tick==0) return false;
            for (var p : PAIR) {
                var pos=p.east(2);
                // Allow tank connectivity to settle, then seat the engine on the tank itself
                // rather than leaving an unsupported lateral overhang under RBP.
                var engine=pos.above(2);
                if (tick==4) {
                    var block=ForgeRegistries.BLOCKS.getValue(new net.minecraft.resources.ResourceLocation("create:steam_engine"));
                    var state=block.defaultBlockState().setValue(BlockStateProperties.ATTACH_FACE,AttachFace.FLOOR);
                    require(state.canSurvive(level,engine) && level.setBlockAndUpdate(engine,state),"engine placement rejected");
                }
                var boiler=((FluidTankBlockEntity)be(pos.above())).boiler;
                int burn=be(p).saveWithoutMetadata().getInt("BurnTicks");
                int water=fluid(pos.above()).fill(new FluidStack(Fluids.WATER,20),EXECUTE);
                require(water==20,"boiler water input rejected: " + water + " mB, active=" + boiler.isActive());
                float strength=BoilerHeater.findHeat(level,pos,level.getBlockState(pos));
                if (tick%10==0) sample(!p.equals(A)?"cut":tick<=240?"connected":"disconnected","burn",burn,"source",h(p),
                    "pipe",p.equals(A) && tick<=240?h(p.east()):"air","sink",h(pos),"water",water,
                    "requested",boiler.isActive(),"callback",strength,"activeHeat",boiler.activeHeat);
                require(burn>0,"unpaid fuel or inactive firebox");
                if (tick>20) require(boiler.isActive() && boiler.attachedEngines==1 && level.getBlockEntity(engine)!=null,
                    "no actual Create engine demand: " + level.getBlockState(engine) + ", engines=" + boiler.attachedEngines);
                if (p.equals(B)) require(strength<=0 && boiler.activeHeat<=0,"disconnected boiler heated");
                else if (tick<=240 && strength>0 && boiler.activeHeat>0) consumed=true;
                if (tick==500) require(strength<=0 && boiler.activeHeat<=0,"delivery continued after stored heat ran out");
            }
            if (tick==240) {
                require(consumed && h(A.east())>h(B.east(2)),"no Create heat response");
                level.removeBlock(A.east(),false);
            }
            return tick==500;
        }
    }

    static final class Face extends Trial {
        Face() { super("boiler_face",12); }
        boolean observe() {
            if (tick==0) for (var p : PAIR) {
                put(p,Surfaces.BOILER);
                var source=p.equals(A)?p.east():p.above();
                put(source,PIPE); heat(source).setHeat(300);
            }
            sample("faces", "side",h(A),"top",h(B),"sideSource",h(A.east()),"topSource",h(B.above()));
            if (tick<12) return false;
            require(h(A)>110 && h(B)==100,"reserved face leaked or side blocked");
            return true;
        }
    }

    static final class Coolant extends Trial {
        final boolean blocked;
        Coolant(boolean blocked) { super(blocked?"coolant_blocked":"coolant_open",8); this.blocked=blocked; }
        boolean observe() {
            if (tick==0) for (var p : PAIR) {
                put(p,COIL);
                var exchanger=p.east(p.equals(A)?1:2);
                Surfaces.place(this,exchanger,IH+"coolant_exchanger");
                put(p.east(3),TANK);
                require(fluid(exchanger).fill(new FluidStack(Fluids.WATER,250),EXECUTE)==250,"water charge");
                if (blocked) require(fluid(p.east(3)).fill(new FluidStack(Fluids.WATER,1000),EXECUTE)==1000,"block tank");
            }
            if (tick<3) return false;
            // Seed immediately before the first native exchange. B has an air gap at the coil.
            if (tick==3) {
                for (var p : PAIR) {
                    thermal(this,p).setTemperature(850);
                    heat(p.east(p.equals(A)?1:2)).setHeat(80);
                }
                sample("before","coil",h(A),"cutCoil",h(B),"buffer",h(A.east()),"water",250);
                return false;
            }
            var source=fluid(A.east()); var dest=fluid(A.east(3));
            var hot=source.getFluidInTank(0).copy(); var cold=fluid(B.east(2)).getFluidInTank(0);
            double debit=h(B)-h(A);
            sample("converted","coil",h(A),"cutCoil",h(B),"buffer",h(A.east()),"cutBuffer",h(B.east(2)),
                "mb",hot.getAmount(),"fluid",String.valueOf(ForgeRegistries.FLUIDS.getKey(hot.getFluid())),"debit",debit);
            require((IH+"hot_water").equals(String.valueOf(ForgeRegistries.FLUIDS.getKey(hot.getFluid()))) && hot.getAmount()==250,
                "missing 250mB hot batch");
            require(cold.getFluid()==Fluids.WATER && cold.getAmount()==250 && h(B.east(2))==80,"broken path converted");
            near(debit+80-h(A.east()),100,.1,"400 heat per bucket");
            if (blocked) {
                int moved=FluidUtil.tryFluidTransfer(dest,source,250,true).getAmount();
                sample("blocked","moved",moved,"stored",source.getFluidInTank(0).getAmount(),"tank",dest.getFluidInTank(0).getAmount());
                require(moved==0 && source.getFluidInTank(0).getAmount()==250 && dest.drain(1000,EXECUTE).getAmount()==1000,"incompatible tank lost fluid");
            }
            int sent=FluidUtil.tryFluidTransfer(dest,source,250,true).getAmount();
            var stored=dest.getFluidInTank(0);
            sample("collected","sent",sent,"stored",stored.getAmount(),"remaining",source.getFluidInTank(0).getAmount());
            require(sent==250 && stored.getAmount()==250 && stored.isFluidEqual(hot) && source.getFluidInTank(0).isEmpty(),"Create tank handoff");
            return true;
        }
    }
}
