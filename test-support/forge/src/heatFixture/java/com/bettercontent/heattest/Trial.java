package com.bettercontent.heattest;

import com.bettercontent.betterindustrialheat.HeatSyncConfig;
import com.bettercontent.betterindustrialheat.api.HeatCapabilities;
import com.bettercontent.betterindustrialheat.api.IHeatStorage;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraftforge.common.capabilities.ForgeCapabilities;
import net.minecraftforge.fluids.capability.IFluidHandler;
import net.minecraftforge.registries.ForgeRegistries;

import java.util.*;
import static com.bettercontent.heattest.HeatFixture.*;

/** One observation per real END tick. A broken chain cannot hide the remaining results. */
abstract class Trial {
    static final String IH = "better_industrial_heat:", PIPE = IH + "heat_pipe";
    static final HeatSyncConfig CFG = HeatSyncConfig.INSTANCE;
    static final List<BlockPos> PAIR = List.of(A,B);
    final Map<String,Object> result = new LinkedHashMap<>();
    final List<Map<String,Object>> samples = new ArrayList<>();
    ServerLevel level;
    private final int limit;
    private long start;
    int tick;

    Trial(String id, int limit) {
        this.limit = limit;
        result.put("id", id);
        result.put("samples", samples);
    }

    void begin(ServerLevel level, long now) {
        this.level = level;
        start = now;
        result.put("start", now);
    }

    boolean advance(long now) {
        tick = Math.toIntExact(now - start);
        try {
            require(tick <= limit, "tick budget exhausted");
            if (tick == 0 && !(this instanceof PersistenceTrial)) {
                for (var p : PAIR) {
                    require(level.isLoaded(p) && level.getBiome(p).is(net.minecraft.world.level.biome.Biomes.PLAINS), "arena not loaded/matched");
                    for (var q : BlockPos.betweenClosed(p.offset(-2,0,-1),p.offset(8,4,2)))
                        if (!level.isEmptyBlock(q)) level.setBlockAndUpdate(q, Blocks.AIR.defaultBlockState());
                }
            }
            if (!observe()) return false;
            require(!samples.isEmpty(), "no observation");
            result.put("status", "passed");
        } catch (RuntimeException | AssertionError | LinkageError failure) {
            result.put("status", "failed");
            result.put("error", failure.toString());
            failure.printStackTrace();
        }
        result.put("end", now);
        System.out.println("BC_HEAT " + result.get("id") + " " + result.get("status"));
        return true;
    }

    abstract boolean observe();

    void sample(String label, Object... fields) {
        Map<String,Object> row = new LinkedHashMap<>();
        row.put("tick", tick);
        row.put("label", label);
        for (int i=0; i<fields.length; i+=2) {
            Object value = fields[i+1];
            if (value instanceof Number n) require(Double.isFinite(n.doubleValue()), "nonfinite " + fields[i]);
            row.put((String) fields[i], value);
        }
        samples.add(row);
    }

    static void require(boolean valid, String reason) { if (!valid) throw new AssertionError(reason); }
    static void near(double actual, double expected, double tolerance, String label) {
        require(Math.abs(actual-expected) <= tolerance, label + ": " + actual + " != " + expected + " +/- " + tolerance);
    }
    void put(BlockPos p, String id) {
        var key = new ResourceLocation(id);
        require(ForgeRegistries.BLOCKS.containsKey(key), "missing " + id);
        var block = Objects.requireNonNull(ForgeRegistries.BLOCKS.getValue(key));
        level.setBlockAndUpdate(p, block.defaultBlockState());
        require(level.getBlockState(p).is(block), "placement failed: " + id);
    }
    BlockEntity be(BlockPos p) {
        return Objects.requireNonNull(level.getBlockEntity(p), () -> "no block entity at " + p + ": " + level.getBlockState(p));
    }
    IHeatStorage heat(BlockPos p) { return be(p).getCapability(HeatCapabilities.INSTANCE.getHEAT(), Direction.EAST).resolve().orElseThrow(); }
    float h(BlockPos p) { return heat(p).getHeat(); }
    IFluidHandler fluid(BlockPos p) { return be(p).getCapability(ForgeCapabilities.FLUID_HANDLER).resolve().orElseThrow(); }
}
