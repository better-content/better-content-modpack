package com.bettercontent.heattest;

import com.google.gson.Gson;
import net.minecraft.commands.Commands;
import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.level.GameType;
import net.minecraft.world.level.block.Blocks;
import net.minecraftforge.common.MinecraftForge;
import net.minecraftforge.event.RegisterCommandsEvent;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.fml.ModList;
import net.minecraftforge.fml.common.Mod;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.*;

/** Only the console of the instrumented, loopback dedicated session can start a run. */
@Mod("bc_heat_fixture")
public final class HeatFixture {
    static final BlockPos A = new BlockPos(16004, 288, 16004), B = A.south(16);
    static final String[] USERS = {"SmokeClient", "HeatPeer"};
    private final Map<String, Object> report = new LinkedHashMap<>();
    private final List<Map<String,Object>> cases = new ArrayList<>();
    private final Deque<Trial> pending = new ArrayDeque<>();
    private Trial active;
    private String phase;
    private ServerLevel level;
    private long start;

    public HeatFixture() {
        if (!Boolean.getBoolean("bc.heat.fixture")) throw new IllegalStateException("Disposable test profile required");
        MinecraftForge.EVENT_BUS.addListener(this::commands);
        MinecraftForge.EVENT_BUS.addListener(this::tick);
        MinecraftForge.EVENT_BUS.addGenericListener(net.minecraft.world.level.block.entity.BlockEntity.class, GridTrial::attach);
    }

    private void commands(RegisterCommandsEvent event) {
        var root = Commands.literal("bc_heat").requires(s -> s.getEntity() == null && s.hasPermission(4));
        for (String mode : List.of("qualify", "restore")) {
            root.then(Commands.literal(mode).executes(ctx -> {
                if (phase != null) throw new IllegalStateException("one heat run per process");
                level = ctx.getSource().getServer().overworld();
                phase = mode;
                report.put("phase", phase);
                report.put("seed", level.getSeed());
                report.put("cases", cases);
                Map<String,String> mods = new TreeMap<>();
                ModList.get().getMods().forEach(m -> mods.put(m.getModId(), m.getVersion().toString()));
                report.put("mods", mods);
                start = level.getGameTime();
                if (mode.equals("qualify")) {
                    level.setDayTime(6000);
                    level.setWeatherParameters(18000, 0, false, false);
                    var rules = level.getGameRules();
                    rules.getRule(net.minecraft.world.level.GameRules.RULE_DAYLIGHT).set(false, level.getServer());
                    rules.getRule(net.minecraft.world.level.GameRules.RULE_WEATHER_CYCLE).set(false, level.getServer());
                    rules.getRule(net.minecraft.world.level.GameRules.RULE_DOMOBSPAWNING).set(false, level.getServer());
                    for (BlockPos p : List.of(A,B,A.east(480))) {
                        for (var q : BlockPos.betweenClosed(p.offset(-3,-1,-3),p.offset(9,-1,3)))
                            // Overworld RBP applies gravity to floating stone, including the player pads.
                            level.setBlockAndUpdate(q, Blocks.BEDROCK.defaultBlockState());
                    }
                    pending.addAll(TransferTrials.all());
                    pending.add(new GridTrial());
                    pending.addAll(FoodTrials.all());
                    pending.addAll(EnvironmentTrials.all());
                }
                pending.add(new PersistenceTrial(mode.equals("restore")));
                move(level, A);
                return 1;
            }));
        }
        event.getDispatcher().register(root);
    }

    static ServerPlayer player(ServerLevel level, int i) {
        return Objects.requireNonNull(level.getServer().getPlayerList().getPlayerByName(USERS[i]), USERS[i]);
    }

    static void move(ServerLevel level, BlockPos base) {
        for (int i = 0; i < USERS.length; i++) {
            var player = player(level,i);
            player.setGameMode(GameType.SURVIVAL);
            player.teleportTo(level, base.getX() + i + .5, base.getY(), base.getZ() - 1.5, 0, 0);
        }
    }

    private void tick(TickEvent.ServerTickEvent event) {
        if (event.phase != TickEvent.Phase.END || level == null) return;
        long now = level.getGameTime();
        if (now - start == 60 && phase.equals("qualify")) {
            // fillbiome rejects unloaded corners. Both platforms now have real player tickets.
            level.getServer().getCommands().performPrefixedCommand(level.getServer().createCommandSourceStack(),
                "fillbiome 16000 276 16000 16015 300 16031 minecraft:plains");
        }
        if (now - start < 80) return; // let both clients' ticket radii settle
        if (active == null) {
            active = pending.poll();
            if (active == null) {
                publish("heat-" + phase, report);
                level = null;
                return;
            }
            active.begin(level, now);
        }
        if (active.advance(now)) {
            cases.add(active.result);
            active = null;
        }
    }

    static void publish(String name, Object data) {
        try {
            Path temp = Path.of(name + ".tmp");
            Files.writeString(temp, new Gson().toJson(data));
            Files.move(temp, Path.of(name + ".json"), StandardCopyOption.ATOMIC_MOVE);
        } catch (IOException e) { throw new UncheckedIOException(e); }
    }
}
