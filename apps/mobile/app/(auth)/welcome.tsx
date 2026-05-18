import * as React from "react";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  Animated,
  Easing,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  MagicWandIcon,
  ScooterIcon,
  ShieldIcon,
  Sparkle,
  ViridoLogoMark,
} from "../../src/components/landing/LandingArt";
import { ViridoTheme } from "../../src/constants/theme";
import { hapticTap } from "../../src/lib/haptics";
import { iosRubberBandVerticalScrollProps } from "../../src/lib/iosRubberBandScroll";

const COPY = {
  brandName: "Virido",
  headline: {
    l1: "Fast Delivery",
    l2: "Food Ordering",
    trailer: "Made ",
    highlight: "for You",
  },
  subhead: [
    "Smart recommendations.",
    "Faster delivery. Better meals.",
    "Every time.",
  ],
  features: [
    {
      id: "best-picks",
      title: "Best Picks",
      body: "Personalized picks\nyou'll love",
      tone: "green",
    },
    {
      id: "fast-delivery",
      title: "Fast Delivery",
      body: "Quick & reliable\nright to your door",
      tone: "orange",
    },
    {
      id: "top-quality",
      title: "Top Quality",
      body: "Best restaurants.\nGreat food.",
      tone: "yellow",
    },
  ] as const,
  cta: {
    primary: "Get Started",
  },
  legal: {
    intro: "By continuing, you agree to our",
    terms: "Terms of Service",
    and: "and",
    privacy: "Privacy Policy",
  },
} as const;

const LINKS = {
  terms: "https://virido.app/terms",
  privacy: "https://virido.app/privacy",
} as const;

const REFERENCE_WIDTH = 393;
const SCALE_MIN = 0.78;
const SCALE_MAX = 1.18;

/**
 * Web-only: this screen was designed against a 393-wide phone canvas.
 * On a desktop browser the same absolute coordinates spread across the full
 * window, so the bowl drifts away from the headline. Constraining the inner
 * layout to a phone-shaped column on web makes it match the iOS render.
 */
const WEB_FRAME_MAX_WIDTH = 430;

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function hexToRgba(hex: string, alpha: number): string {
  const raw = hex.replace("#", "").trim();
  if (raw.length !== 6 || !/^[0-9a-fA-F]{6}$/.test(raw)) return hex;
  const r = Number.parseInt(raw.slice(0, 2), 16);
  const g = Number.parseInt(raw.slice(2, 4), 16);
  const b = Number.parseInt(raw.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

/** RN Web maps `shadow*` to deprecated DOM props; prefer CSS `boxShadow`. */
function webDropShadow(
  colorHex: string,
  opacity: number,
  offsetX: number,
  offsetY: number,
  blurRadius: number,
): string {
  return `${offsetX}px ${offsetY}px ${blurRadius}px ${hexToRgba(colorHex, opacity)}`;
}

const nativeInvertColorsProp =
  Platform.OS === "web"
    ? {}
    : ({ accessibilityIgnoresInvertColors: true } as const);

/**
 * Tile palette — `shadowColor` is the opaque tile tint; the visible shadow
 * alpha is applied via `shadowOpacity` so we don't double-dim (RN composes
 * shadowColor's own alpha × shadowOpacity).
 */
const TONE_TO_TILE: Record<
  "green" | "orange" | "yellow",
  { bg: string; shadowColor: string; shadowOpacity: number }
> = {
  green: {
    bg: ViridoTheme.green,
    shadowColor: ViridoTheme.green,
    shadowOpacity: 0.35,
  },
  orange: {
    bg: ViridoTheme.orange,
    shadowColor: ViridoTheme.orange,
    shadowOpacity: 0.35,
  },
  yellow: {
    bg: ViridoTheme.yellow,
    shadowColor: ViridoTheme.yellow,
    shadowOpacity: 0.4,
  },
};

const TONE_TO_ICON: Record<
  "green" | "orange" | "yellow",
  React.ComponentType<{ size?: number }>
> = {
  green: MagicWandIcon,
  orange: ScooterIcon,
  yellow: ShieldIcon,
};

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const { width: rawWidth, height } = useWindowDimensions();

  // On web we render the layout inside a phone-shaped centered column; clamp
  // the effective design width to that frame so absolute art coordinates land
  // where they would on a real device. On native, the viewport IS the frame.
  const frameWidth =
    Platform.OS === "web" ? Math.min(rawWidth, WEB_FRAME_MAX_WIDTH) : rawWidth;

  const scale = clamp(frameWidth / REFERENCE_WIDTH, SCALE_MIN, SCALE_MAX);
  const isCompactHeight = height < 700;

  const entrance = React.useRef(new Animated.Value(0)).current;
  const navigatingRef = React.useRef(false);

  React.useEffect(() => {
    Animated.timing(entrance, {
      toValue: 1,
      duration: 380,
      delay: 60,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [entrance]);

  const guardedNavigate = React.useCallback((run: () => void) => {
    if (navigatingRef.current) return;
    navigatingRef.current = true;
    hapticTap();
    run();
    setTimeout(() => {
      navigatingRef.current = false;
    }, 350);
  }, []);

  const onGetStarted = React.useCallback(() => {
    guardedNavigate(() => router.push("/(auth)/sign-in"));
  }, [guardedNavigate]);

  const onOpenTerms = React.useCallback(() => {
    void Linking.openURL(LINKS.terms).catch(() => {});
  }, []);
  const onOpenPrivacy = React.useCallback(() => {
    void Linking.openURL(LINKS.privacy).catch(() => {});
  }, []);

  // Food image coords match the HTML reference (393×852 basis), scaled for other devices.
  const food = {
    bowl: { top: 24 * scale, right: -78 * scale, size: 290 * scale },
    pizza: { top: 348 * scale, right: 14 * scale, size: 175 * scale },
    burger: { top: 452 * scale, right: -60 * scale, size: 245 * scale },
  };

  // Decor coords: HTML reference uses left-positioning; converted to right:
  //   right = 393 − left − elementSize
  const decor = {
    sparkleOrange: { top: 158 * scale, right: 145 * scale, size: 16 * scale }, // left:232
    sparkleGreen: { top: 200 * scale, right: 121 * scale, size: 10 * scale }, // left:262
  };

  const enterStyle = {
    opacity: entrance,
    transform: [
      {
        translateY: entrance.interpolate({
          inputRange: [0, 1],
          outputRange: [10, 0],
        }),
      },
    ],
  };

  const decorativeArt = (
    <View
      style={styles.artLayer}
      {...(Platform.OS === "web"
        ? {}
        : {
            accessibilityElementsHidden: true,
            importantForAccessibility: "no-hide-descendants" as const,
          })}
    >
      <View
        style={[styles.artSafe, { top: insets.top }]}
        collapsable={false}
      >
        <Image
          source={require("../../assets/landing/bowl.png")}
          style={[
            styles.foodImg,
            {
              top: food.bowl.top,
              right: food.bowl.right,
              width: food.bowl.size,
              height: food.bowl.size,
            },
          ]}
          contentFit="contain"
          transition={220}
          priority="high"
          {...nativeInvertColorsProp}
        />
        <Image
          source={require("../../assets/landing/pizza.png")}
          style={[
            styles.foodImg,
            {
              top: food.pizza.top,
              right: food.pizza.right,
              width: food.pizza.size,
              height: food.pizza.size,
            },
          ]}
          contentFit="contain"
          transition={220}
          {...nativeInvertColorsProp}
        />
        <Image
          source={require("../../assets/landing/burger.png")}
          style={[
            styles.foodImg,
            {
              top: food.burger.top,
              right: food.burger.right,
              width: food.burger.size,
              height: food.burger.size,
            },
          ]}
          contentFit="contain"
          transition={220}
          {...nativeInvertColorsProp}
        />
        <View
          style={[
            styles.decorAbs,
            {
              top: decor.sparkleOrange.top,
              right: decor.sparkleOrange.right,
            },
          ]}
        >
          <Sparkle
            size={decor.sparkleOrange.size}
            color={ViridoTheme.orange}
          />
        </View>
        <View
          style={[
            styles.decorAbs,
            {
              top: decor.sparkleGreen.top,
              right: decor.sparkleGreen.right,
            },
          ]}
        >
          <Sparkle
            size={decor.sparkleGreen.size}
            color={ViridoTheme.green}
          />
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.screen} testID="landing.screen">
      <StatusBar style="dark" translucent />

      {/* Web: center the layout in a phone-shaped column so the same absolute
          coordinates that fit a 393-wide phone don't get smeared across a wide
          browser window. On native, `frame` is `flex:1` so nothing changes. */}
      <View style={styles.frame}>
        {/* ── Decorative food art (coordinates match HTML: relative to padded top,
          i.e. below status bar — web has insets.top ≈ 0, iOS pushes art down to align with copy) ── */}
        {/* ── Scrollable content ── */}
        <ScrollView
          style={[styles.scroll, Platform.OS === "web" && styles.scrollWeb]}
          contentContainerStyle={styles.scrollContent}
          {...(Platform.OS === "ios"
            ? ({
                // Manual `paddingTop: insets.top` + StatusBar translucent already handle the
                // safe area. UIScrollView's default automatic inset adjustment can fight that
                // and make layout edits (padding, alignment) look like they "don't apply".
                contentInsetAdjustmentBehavior: "never",
              } as const)
            : {})}
          {...iosRubberBandVerticalScrollProps}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.contentLayer, { paddingTop: insets.top, minHeight: height }]}>
          {decorativeArt}
          <Animated.View style={enterStyle}>
            {/* Logo + wordmark */}
            <View style={styles.lockup}>
              <ViridoLogoMark size={52} />
              <Text
                style={styles.wordmark}
                accessibilityRole="header"
                maxFontSizeMultiplier={1.2}
              >
                {COPY.brandName}
              </Text>
            </View>

            {/* Headline + subtitle */}
            <View
              style={[styles.hero, { paddingTop: isCompactHeight ? 12 : 20 }]}
            >
              <Text
                style={styles.headline}
                accessibilityRole="header"
                maxFontSizeMultiplier={1.3}
              >
                {`${COPY.headline.l1}\n${COPY.headline.l2}\n${COPY.headline.trailer}`}
                <Text style={styles.headlineHighlight}>
                  {COPY.headline.highlight}
                </Text>
              </Text>
              <Text style={styles.subhead} maxFontSizeMultiplier={1.4}>
                {COPY.subhead.join("\n")}
              </Text>
            </View>

            {/* Feature card — vertical gradient matches reference:
              linear-gradient(180deg, GREEN_SOFT 0% → rgba(230,242,217,0.55) 100%) */}
            <LinearGradient
              colors={[ViridoTheme.greenSoft, ViridoTheme.greenSoftFade]}
              start={{ x: 0, y: 0 }}
              end={{ x: 0, y: 1 }}
              style={styles.featureCard}
            >
              {COPY.features.map((f, i) => {
                const Icon = TONE_TO_ICON[f.tone];
                const tones = TONE_TO_TILE[f.tone];
                return (
                  <FeatureRow
                    key={f.id}
                    tileColor={tones.bg}
                    tileShadowColor={tones.shadowColor}
                    tileShadowOpacity={tones.shadowOpacity}
                    icon={<Icon />}
                    title={f.title}
                    body={f.body}
                    isLast={i === COPY.features.length - 1}
                  />
                );
              })}
            </LinearGradient>
          </Animated.View>

          <View style={styles.spacer} />

          {/* ── CTA dock ── */}
          <Animated.View
            style={[
              styles.ctaDock,
              { paddingBottom: Math.max(insets.bottom, 12) + 14 },
              enterStyle,
            ]}
          >
            <PrimaryButton
              label={COPY.cta.primary}
              onPress={onGetStarted}
              testID="landing.getStarted"
            />
            <Text style={styles.legal} maxFontSizeMultiplier={1.3}>
              {COPY.legal.intro}{" "}
              <Text
                style={styles.legalLink}
                accessibilityRole="link"
                onPress={onOpenTerms}
              >
                {COPY.legal.terms}
              </Text>
              {"\n"}
              {COPY.legal.and}{" "}
              <Text
                style={styles.legalLink}
                accessibilityRole="link"
                onPress={onOpenPrivacy}
              >
                {COPY.legal.privacy}
              </Text>
            </Text>
          </Animated.View>
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

/* ── Subcomponents ── */

type FeatureRowProps = {
  tileColor: string;
  tileShadowColor: string;
  tileShadowOpacity: number;
  icon: React.ReactNode;
  title: string;
  body: string;
  isLast?: boolean;
};

const FeatureRow = React.memo(function FeatureRow({
  tileColor,
  tileShadowColor,
  tileShadowOpacity,
  icon,
  title,
  body,
  isLast,
}: FeatureRowProps) {
  const a11yLabel = `${title}. ${body.replace(/\n/g, " ")}`;
  return (
    <View
      style={[styles.featureRowWrap, isLast ? null : styles.featureRowDivider]}
      accessible
      accessibilityRole="text"
      accessibilityLabel={a11yLabel}
    >
      <View
        style={[
          styles.featureTile,
          { backgroundColor: tileColor },
          Platform.OS === "web"
            ? {
                boxShadow: webDropShadow(
                  tileShadowColor,
                  tileShadowOpacity,
                  0,
                  4,
                  10,
                ),
              }
            : {
                shadowColor: tileShadowColor,
                shadowOpacity: tileShadowOpacity,
              },
        ]}
        importantForAccessibility="no"
      >
        {icon}
      </View>
      <View style={styles.featureTextWrap}>
        <Text style={styles.featureTitle} maxFontSizeMultiplier={1.3}>
          {title}
        </Text>
        <Text style={styles.featureBody} maxFontSizeMultiplier={1.3}>
          {body}
        </Text>
      </View>
    </View>
  );
});

type ButtonProps = { label: string; onPress: () => void; testID?: string };

const PrimaryButton = React.memo(function PrimaryButton({
  label,
  onPress,
  testID,
}: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      testID={testID}
      style={styles.primaryBtnHit}
      android_ripple={{ color: "rgba(255,255,255,0.18)", borderless: false }}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.primaryBtnFace,
            pressed && Platform.OS !== "android"
              ? styles.primaryBtnFacePressed
              : null,
          ]}
        >
          <Text style={styles.primaryBtnLabel} maxFontSizeMultiplier={1.2}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
});

/* ── Styles — values taken directly from the HTML reference ── */

const { green, greenSoft, greenDeep, cream, ink, inkSoft, white, divider } =
  ViridoTheme;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: cream,
    overflow: "hidden",
    ...Platform.select({
      web: { alignItems: "center" },
      default: {},
    }),
  },
  /**
   * Native: passes through (`flex:1`).
   * Web: phone-shaped centered column so absolute art coordinates anchored to
   * `right: …` land relative to a phone-width frame, not the browser window.
   */
  frame: {
    flex: 1,
    width: "100%",
    ...Platform.select({
      web: { maxWidth: WEB_FRAME_MAX_WIDTH, alignSelf: "center" },
      default: {},
    }),
  },
  artLayer: {
    ...StyleSheet.absoluteFillObject,
    pointerEvents: "none",
  },
  /** Coordinate origin for hero art = below status bar (matches HTML `paddingTop: 59`). */
  artSafe: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
  },
  foodImg: {
    position: "absolute",
    ...Platform.select({
      ios: {
        shadowColor: "#281E0A",
        shadowOpacity: 0.18,
        shadowRadius: 22,
        shadowOffset: { width: 0, height: 14 },
      },
      android: { elevation: 6 },
      web: {
        // `boxShadow` follows the layout rectangle → visible “white boxes” around PNG food art.
        // `drop-shadow` follows alpha like iOS shadow on transparency.
        filter: "drop-shadow(0 14px 18px rgba(40, 30, 10, 0.22))",
      },
      default: {},
    }),
  },
  decorAbs: { position: "absolute" },

  scroll: { flex: 1 },
  /** Web flexbox: ScrollView needs minHeight 0 so it receives a bounded height and paints. */
  scrollWeb: {
    width: "100%",
    minHeight: 0,
    alignSelf: "stretch",
  },
  scrollContent: {
    flexGrow: 1,
  },
  contentLayer: {
    flexGrow: 1,
    position: "relative",
    backgroundColor: cream,
    overflow: "hidden",
  },

  // Logo row  — matches HTML: padding '14px 22px 0', gap 8, fontSize 28
  lockup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 22,
    paddingTop: 14,
  },
  wordmark: {
    fontWeight: "800",
    fontSize: 28,
    lineHeight: 32,
    letterSpacing: -0.56,
    color: ink,
    includeFontPadding: false,
  },

  // Hero — matches HTML: padding '20px 22px 0', fontSize 32, maxWidth 240
  hero: {
    paddingHorizontal: 22,
  },
  headline: {
    fontWeight: "800",
    fontSize: 32,
    // Reference uses CSS `lineHeight: 1.08` → 34.56px. Rounded to 35 to match
    // the design's tight headline rhythm; `includeFontPadding:false` keeps
    // Android from clipping ascenders.
    lineHeight: 35,
    letterSpacing: -0.8,
    color: ink,
    maxWidth: 240,
    includeFontPadding: false,
  },
  headlineHighlight: { color: green },
  subhead: {
    marginTop: 12,
    fontWeight: "500",
    fontSize: 14,
    lineHeight: 20,
    color: inkSoft,
    maxWidth: 215,
    includeFontPadding: false,
  },

  // Feature card — matches HTML: width 230, margin '18px 22px 0', borderRadius 20
  featureCard: {
    marginHorizontal: 22,
    marginTop: 18,
    width: 230,
    backgroundColor: greenSoft,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  featureRowWrap: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    paddingVertical: 14,
  },
  featureRowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: divider,
  },
  // Per-row `shadowColor` + `shadowOpacity` are injected inline so each tile
  // can take its tint without double-dimming.
  featureTile: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    ...Platform.select({
      ios: {
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
      },
      android: { elevation: 4 },
      default: {},
    }),
  },
  featureTextWrap: { flex: 1, paddingTop: 1 },
  featureTitle: {
    fontWeight: "700",
    fontSize: 14,
    color: ink,
    letterSpacing: -0.14,
    includeFontPadding: false,
  },
  featureBody: {
    fontWeight: "500",
    fontSize: 12.5,
    color: inkSoft,
    lineHeight: 17,
    marginTop: 2,
    includeFontPadding: false,
  },

  spacer: { flex: 1, minHeight: 24 },

  // CTA dock — white sheet hugging buttons + legal copy (no forced min slab height).
  // Horizontal inset matches HTML reference (same 22px gutter as hero / lockup / feature card).
  ctaDock: {
    backgroundColor: white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 18,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOpacity: 0.06,
        shadowRadius: 30,
        shadowOffset: { width: 0, height: -12 },
      },
      android: {
        elevation: 18,
      },
      web: {
        boxShadow: "0px -12px 30px rgba(0, 0, 0, 0.06)",
      },
      default: {},
    }),
  },

  // Primary — green fill lives on inner View; Fabric/New Arch often drops Pressable bg paint on iOS.
  primaryBtnHit: {
    width: "100%",
  },
  primaryBtnFace: {
    height: 52,
    borderRadius: 999,
    backgroundColor: green,
    alignItems: "center",
    justifyContent: "center",
    ...Platform.select({
      ios: {
        shadowColor: green,
        shadowOpacity: 0.35,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 6 },
      },
      android: { elevation: 6 },
      web: {
        boxShadow: webDropShadow(green, 0.35, 0, 6, 16),
      },
      default: {},
    }),
  },
  primaryBtnFacePressed: {
    backgroundColor: greenDeep,
    transform: [{ scale: 0.985 }],
  },
  primaryBtnLabel: {
    color: white,
    fontWeight: "700",
    fontSize: 17,
    letterSpacing: -0.17,
    includeFontPadding: false,
  },

  // Legal — matches HTML: marginTop 10, fontSize 11.5, lineHeight 1.45
  legal: {
    marginTop: 8,
    textAlign: "center",
    fontSize: 11.5,
    color: inkSoft,
    fontWeight: "500",
    lineHeight: 16,
    includeFontPadding: false,
  },
  legalLink: {
    color: green,
    fontWeight: "700",
  },
});
