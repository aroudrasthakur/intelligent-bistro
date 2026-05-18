import { Platform } from "react-native";

/**
 * iOS UIScrollView rubber-band / overscroll: bounce past content edges and when
 * content is shorter than the viewport (`alwaysBounceVertical`). No-op elsewhere.
 */
export const iosRubberBandVerticalScrollProps = Platform.select({
  ios: {
    bounces: true,
    alwaysBounceVertical: true,
  },
  default: {},
});

/** Horizontal rubber-band (e.g. category chips carousel). */
export const iosRubberBandHorizontalScrollProps = Platform.select({
  ios: {
    bounces: true,
    alwaysBounceHorizontal: true,
  },
  default: {},
});
