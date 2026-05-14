/** @type {import('tailwindcss').Config} */
module.exports = {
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
      },
    },
  },
  plugins: [],
};
