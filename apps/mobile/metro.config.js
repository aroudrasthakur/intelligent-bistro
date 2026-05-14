/** @config */
const { getDefaultConfig } = require("@expo/metro-config");

const nw = require("nativewind/metro");

const fn = nw.withNativeWind ?? nw.default ?? nw;

module.exports = fn(getDefaultConfig(__dirname), { input: "./global.css" });

