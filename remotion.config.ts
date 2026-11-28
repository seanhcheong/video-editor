// All options: https://remotion.dev/docs/config
import { existsSync } from "node:fs";
import { Config } from "@remotion/cli/config";

Config.setRspack(true);
Config.setDefaultPremountInSeconds(2);

// Each video's media lives in videos/<slug>/, read with staticFile("<slug>/...").
Config.setPublicDir("./videos");

// Phones and Instagram expect BT.709; Remotion defaults to BT.601.
Config.setColorSpace("bt709");
Config.setPixelFormat("yuv420p");
Config.setVideoImageFormat("png");
Config.setCrf(14);
Config.setOverwriteOutput(true);

// Render with the installed Google Chrome when present (Remotion's bundled headless
// Chrome crashes on some Macs). Delete these lines to use the bundled one.
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
if (existsSync(CHROME)) {
  Config.setBrowserExecutable(CHROME);
  Config.setChromeMode("chrome-for-testing");
}
