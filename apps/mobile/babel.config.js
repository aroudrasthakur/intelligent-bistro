module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      [
        "babel-preset-expo",
        {
          jsxImportSource: "nativewind",
          // Zustand persist / some ESM deps use `import.meta`; Metro's web bundle
          // treats output as classic scripts unless Babel strips/transforms it.
          unstable_transformImportMeta: true,
        },
      ],
      "nativewind/babel",
    ],
    plugins: ["react-native-reanimated/plugin"],
  };
};
