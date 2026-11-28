/**
 * Note: When using the Node.JS APIs, the config file
 * doesn't apply. Instead, pass options directly to the APIs.
 *
 * All configuration options: https://remotion.dev/docs/config
 */

import { Config } from "@remotion/cli/config";

Config.setRspack(true);
Config.setDefaultPremountInSeconds(2);

// Each video's media lives in videos/<slug>/, read with staticFile("<slug>/...").
Config.setPublicDir("./videos");

// Phones and Instagram expect BT.709; Remotion defaults to BT.601.
Config.setColorSpace("bt709");
Config.setPixelFormat("yuv420p");
Config.setVideoImageFormat("png");
Config.setCrf(12);
Config.setX264Preset("slow");
Config.setOverwriteOutput(true);

// Remotion's bundled headless Chrome crashes on this Mac (its GPU helper can't
// find icudtl.dat), so render with the installed Google Chrome instead. It runs
// headless with its own temporary profile, separate from the everyday browser.
Config.setBrowserExecutable("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome");
Config.setChromeMode("chrome-for-testing");
