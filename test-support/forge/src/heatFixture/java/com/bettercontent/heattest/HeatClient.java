package com.bettercontent.heattest;

import net.minecraft.client.Minecraft;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;

/** Challenge contains no expected values. Observe only the real client's loaded chunk. */
@Mod.EventBusSubscriber(modid="bc_heat_fixture", value=Dist.CLIENT)
public final class HeatClient {
    private static boolean done;
    @SubscribeEvent public static void tick(TickEvent.ClientTickEvent event) throws IOException {
        if (done || event.phase!=TickEvent.Phase.END) return;
        var mc=Minecraft.getInstance();
        if (mc.level==null || mc.player==null || mc.player.tickCount%10!=0) return;
        var request=Path.of("heat-request.txt");
        if (!Files.isRegularFile(request) || !mc.level.isLoaded(HeatFixture.A)) return;
        HeatFixture.publish("heat-client",Map.of("nonce",Files.readString(request),"name",mc.player.getGameProfile().getName(),
            "state",PersistenceTrial.observeState(mc.level),"time",mc.level.getGameTime()));
        done=true;
    }
}
