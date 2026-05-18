/** @type {import('tailwindcss').Config} */
module.exports = {
  // Required on web: default `media` + css-interop's color-scheme sync throws
  // "Cannot manually set color scheme..." (nativewind/nativewind#1489).
  darkMode: "class",
  content: [
    "./app/**/*.{tsx,ts,jsx,js}",
    "./src/**/*.{tsx,ts,jsx,js}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        bistro: {
          bg: "#FBF7F2",
          card: "#FFFFFF",
          primary: "#1F1A17",
          accent: "#D9531E",
          sage: "#7C8C5C",
          muted: "#7A6A60",
          line: "#E8E0DA",
          tomato: "#D9531E",
        },
        virido: {
          green: "#22A636",
          "green-deep": "#1E8F2E",
          "green-soft": "#E6F2D9",
          cream: "#FAF5EA",
          ink: "#16181A",
          "ink-soft": "#5B6066",
          orange: "#FF952E",
          yellow: "#F5C13C",
        },
      },
    },
  },
  plugins: [],
};
