package com.bettercontent.heattest;

import appeng.api.config.Actionable;
import appeng.api.config.PowerMultiplier;
import appeng.api.networking.IInWorldGridNodeHost;
import appeng.api.networking.energy.IEnergyService;
import com.bettercontent.betterindustrialheat.api.impossible.*;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.level.block.entity.BarrelBlockEntity;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraftforge.common.capabilities.*;
import net.minecraftforge.common.util.LazyOptional;
import net.minecraftforge.event.AttachCapabilitiesEvent;
import java.util.HashMap;
import java.util.Map;
import static com.bettercontent.heattest.HeatFixture.*;

/** Only the finite source is synthetic. Both grids, energy cells, FE and transducers are live. */
final class GridTrial extends Trial {
    private static final Map<BlockPos,Charge> sources = new HashMap<>();
    private static final double AE = 80;
    private final Map<BlockPos,Double> baseline = new HashMap<>();
    private static boolean placing;

    GridTrial() { super("ae2_finite_fixture", 100); }

    private static final class Charge implements IImpossibleMatterSource {
        int spent, previews;
        Runnable onDebit = () -> {};
        public ImpossibleUnbindingResult unbind(long units, boolean simulate) {
            if (spent>0 || units<1) return ImpossibleUnbindingResult.EMPTY;
            if (simulate) previews++;
            else { spent++; onDebit.run(); }
            return new ImpossibleUnbindingResult(1,AE,16);
        }
    }

    static void attach(AttachCapabilitiesEvent<BlockEntity> e) {
        if (!placing || !(e.getObject() instanceof BarrelBlockEntity)) return;
        var charge = sources.get(e.getObject().getBlockPos());
        if (charge == null) return;
        LazyOptional<IImpossibleMatterSource> source = LazyOptional.of(() -> charge);
        e.addCapability(new ResourceLocation("bc_heat_fixture:one_unit"), new ICapabilityProvider() {
            public <T> LazyOptional<T> getCapability(Capability<T> cap, Direction side) {
                return cap == ImpossibleMatterCapabilities.SOURCE && side == Direction.EAST ? source.cast() : LazyOptional.empty();
            }
        });
        e.addListener(source::invalidate);
    }

    private IEnergyService grid(BlockPos pos) {
        return ((IInWorldGridNodeHost)be(pos)).getGridNode(Direction.EAST).getGrid().getEnergyService();
    }

    // AE2's getStoredPower() can lag injections for 90 ticks. Ask the actual providers
    // what can be withdrawn now, without mutating their charge.
    private static double available(IEnergyService grid) {
        return grid.extractAEPower(grid.getMaxStoredPower(),Actionable.SIMULATE,PowerMultiplier.ONE);
    }

    boolean observe() {
        if (tick==0) for (var p : PAIR) {
            sources.put(p.west(),new Charge());
            placing=true;
            try { put(p.west(),"minecraft:barrel"); } finally { placing=false; }
            put(p,IH+"impossible_matter_transducer");
            put(p.east(),"ae2:energy_cell");
        }
        if (tick<40) return false;
        for (var p : PAIR) {
            var grid=grid(p);
            var source=sources.get(p.west());
            var fe=be(p).getCapability(ForgeCapabilities.ENERGY).resolve().orElseThrow();
            int cost=CFG.transducerFePerUnit();
            if (tick==40) {
                require(grid.getMaxStoredPower()>=AE*2 && grid(p.east())==grid,"no real AE2 cell on transducer grid");
                if (p.equals(B)) near(grid.injectPower(grid.getMaxStoredPower(), Actionable.MODULATE),0,.001,"fill control grid");
                require(fe.receiveEnergy(cost,false)==cost,"FE input");
                baseline.put(p,available(grid));
                require((grid.getEnergyDemand(AE)>=AE)==p.equals(A),"expected one full grid");
            }
            var tag=be(p).saveWithoutMetadata();
            double pending=tag.getDouble("PendingAE");
            double delivered=available(grid)-baseline.get(p);
            if (tick%20==0) sample(p.equals(A)?"open":"backpressure", "spent",source.spent,
                "preview",source.previews,"fe",fe.getEnergyStored(),"heat",h(p),"pending",pending,"delivered",delivered);
            if (tick==60 || tick==80 || tick==100) {
                int expected = p.equals(A) || tick>=80 ? 1 : 0;
                require(source.previews>0 && source.spent==expected && fe.getEnergyStored()==cost*(1-expected),"unexpected FE/source debit");
                near(h(p),100+16*expected,.001,"retained unbinding heat");
                near(delivered+pending,AE*expected,.001,"AE ledger");
                near(pending,tick==80 && p.equals(B) ? AE : 0,.001,"wrong pending AE");
                if ((tick==60 || tick==80) && p.equals(B)) {
                    near(grid.extractAEPower(AE*2,Actionable.MODULATE,PowerMultiplier.ONE),AE*2,.001,"release backpressure");
                    baseline.put(p,available(grid));
                    // A competing producer fills the real cell between preview and commit. Count its
                    // energy separately, so only actual pending output can satisfy the final ledger.
                    if (tick==60) source.onDebit = () -> {
                        near(grid.injectPower(AE*2, Actionable.MODULATE),0,.001,"competing injection");
                        baseline.put(p, baseline.get(p)+AE*2);
                    };
                }
            }
        }
        return tick==100;
    }
}
