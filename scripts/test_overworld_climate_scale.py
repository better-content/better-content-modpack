"""Guard the two vanilla climate channels and the ore switch on Tectonic terrain."""

import hashlib
import json
from pathlib import Path
import tomllib
import unittest

ROOT = Path(__file__).resolve().parents[1]
OVERRIDE = ROOT / "datapacks/worldgen_compat_fixes/data/minecraft/worldgen/noise_settings/overworld.json"
# Tectonic 3.0.17 resourcepacks/tectonic/data/minecraft/worldgen/noise_settings/overworld.json
# with LF line endings, no trailing spaces and a final newline.
TECTONIC_SHA256 = "2ac9aebede1a208b0c5da796c351854a261c52ce292ac7a2fd554aa2e42c0ed0"


class OverworldClimateScaleTest(unittest.TestCase):
    def test_only_climate_channels_and_ore_vein_switch_differ_from_tectonic(self):
        text = OVERRIDE.read_text()
        settings = json.loads(text)
        self.assertIs(settings["ore_veins_enabled"], False)
        self.assertEqual(text.count('"ore_veins_enabled": false'), 1)
        text = text.replace('"ore_veins_enabled": false', '"ore_veins_enabled": true')
        for channel in ("temperature", "vegetation"):
            climate = {
                "type": "minecraft:shifted_noise",
                "noise": f"minecraft:{channel}",
                "shift_x": "minecraft:shift_x",
                "shift_y": 0.0,
                "shift_z": "minecraft:shift_z",
                "xz_scale": 0.025,
                "y_scale": 0.0,
            }
            self.assertEqual(settings["noise_router"][channel], climate)
            inline = json.dumps(climate, indent=2).replace("\n", "\n    ")
            self.assertEqual(text.count(inline), 1)
            text = text.replace(inline, f'"minecraft:overworld/noise_router/{channel}"')
        self.assertEqual(hashlib.sha256(text.encode()).hexdigest(), TECTONIC_SHA256)

    def test_terrain_routes_use_the_enabled_tectonic_provider(self):
        pin = tomllib.loads((ROOT / "mods/tectonic.pw.toml").read_text())
        self.assertEqual(pin["download"]["hash"], "07bfe13bc1bd75a6277f3d62bf92a549b33067a9")
        self.assertIs(json.loads((ROOT / "config/tectonic.json").read_text())["general"]["mod_enabled"], True)
        router = json.loads(OVERRIDE.read_text())["noise_router"]
        for name in ("continents", "erosion", "depth", "ridges", "initial_density_without_jaggedness", "final_density"):
            self.assertEqual(router[name], f"minecraft:overworld/noise_router/{name}")

    def test_pack_is_required_for_new_worlds(self):
        config = tomllib.loads((ROOT / "config/global_packs.toml").read_text())
        self.assertIn("datapacks/", config["datapacks"]["required"])
        metadata = json.loads((OVERRIDE.parents[4] / "pack.mcmeta").read_text())
        self.assertEqual(metadata["pack"]["pack_format"], 15)


if __name__ == "__main__":
    unittest.main()
