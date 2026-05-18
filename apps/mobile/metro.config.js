/** @config */
const { getDefaultConfig } = require("@expo/metro-config");

const nw = require("nativewind/metro");

const fn = nw.withNativeWind ?? nw.default ?? nw;

const config = fn(getDefaultConfig(__dirname), { input: "./global.css" });

/**
 * Zustand's package.json "exports" can resolve to an ESM build that contains
 * `import.meta`. Metro's web bundle executes as a classic script → SyntaxError.
 * Force the Node/CJS entry via require.resolve (same workaround as expo/expo#36384).
 */
const upstreamResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === "zustand" || moduleName.startsWith("zustand/")) {
    return {
      type: "sourceFile",
      filePath: require.resolve(moduleName),
    };
  }
  if (upstreamResolveRequest) {
    return upstreamResolveRequest(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
