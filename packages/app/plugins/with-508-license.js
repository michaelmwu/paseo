const fs = require("node:fs/promises");
const path = require("node:path");
const { withDangerousMod } = require("expo/config-plugins");

module.exports = function with508License(config) {
  return withDangerousMod(config, [
    "android",
    async (mod) => {
      const assets = path.join(mod.modRequest.platformProjectRoot, "app/src/main/assets");
      await fs.mkdir(assets, { recursive: true });
      await fs.copyFile(
        path.resolve(__dirname, "../../../LICENSE"),
        path.join(assets, "Paseo-LICENSE.txt"),
      );
      return mod;
    },
  ]);
};
