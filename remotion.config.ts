// Remotion Studio / CLI settings (`npx remotion studio`). The composition lives in src/remotion.
import { Config } from "@remotion/cli/config";

Config.setEntryPoint("./src/remotion/index.ts");
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
