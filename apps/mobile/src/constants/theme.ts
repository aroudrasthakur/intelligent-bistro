export const BistroTheme = {
  bg: "#FBF7F2",
  card: "#FFFFFF",
  primary: "#1F1A17",
  accent: "#D9531E",
  sage: "#7C8C5C",
  muted: "#7A6A60",
  line: "#E8E0DA",
} as const;

export const ASSISTANT_STARTER_PROMPTS = [
  "Two burgers medium rare, truffle fries",
  "Add a sparkling water and remove the Caesar",
  "Show my cart total",
] as const;

/**
 * Virido brand tokens for the welcome / landing screen. Sourced from the
 * design handoff (`design_handoff_virido_landing/README.md`). Kept separate
 * from `BistroTheme` because the rest of the app still uses the legacy
 * cream/tomato palette.
 */
export const ViridoTheme = {
  green: "#22A636",
  greenDeep: "#1E8F2E",
  greenSoft: "#E6F2D9",
  greenSoftFade: "rgba(230,242,217,0.55)",
  cream: "#FAF5EA",
  ink: "#16181A",
  inkSoft: "#5B6066",
  orange: "#FF952E",
  yellow: "#F5C13C",
  divider: "rgba(34,166,54,0.18)",
  white: "#FFFFFF",
} as const;
