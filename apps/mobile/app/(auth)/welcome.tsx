import * as React from "react";
import { Image } from "expo-image";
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
  ChatBubbleDecor,
  GoogleG,
  MagicWandIcon,
  ScooterIcon,
  ShieldIcon,
  Sparkle,
  ViridoLogoMark,
} from "../../src/components/landing/LandingArt";
import { ViridoTheme } from "../../src/constants/theme";
import { hapticTap } from "../../src/lib/haptics";

/* ──────────────────────────────────────────────────────────────────────────
 *  Copy + links
 *  Centralized so QA / localization can swap strings without touching JSX.
 *  Wrap in `t(...)` once an i18n layer lands.
 * ────────────────────────────────────────────────────────────────────────── */

const COPY = {
  brandName: "Virido",
  headline: { l1: "Fast Delivery", l2: "Food Ordering", trailer: "Made ", highlight: "for You" },
  subhead: ["Smart recommendations.", "Faster delivery. Better meals.", "Every time."],
  features: [
    { id: "best-picks", title: "Best Picks", body: "Personalized picks\nyou'll love", tone: "green" },
    { id: "fast-delivery", title: "Fast Delivery", body: "Quick & reliable\nright to your door", tone: "orange" },
    { id: "top-quality", title: "Top Quality", body: "Best restaurants.\nGreat food.", tone: "yellow" },
  ] as const,
  cta: {
    primary: "Get Started",
    google: "Continue with Google",
    signInPrompt: "Already have an account?",
    signInLink: "Sign in",
  },
  legal: { intro: "By continuing, you agree to our", terms: "Terms of Service", and: "and", privacy: "Privacy Policy" },
} as const;

const LINKS = {
  terms: "https://virido.app/terms",
  privacy: "https://virido.app/privacy",
} as const;

/* ──────────────────────────────────────────────────────────────────────────
 *  Responsive scaling
 *  Reference design is iPhone 14 Pro (393pt). We clamp the scale so iPads /
 *  large foldables don't oversize the hero, and small Androids / iPhone SE
 *  don't shrink past readability. Recomputed live via useWindowDimensions().
 * ────────────────────────────────────────────────────────────────────────── */

const REFERENCE_WIDTH = 393;
const SCALE_MIN = 0.78;
const SCALE_MAX = 1.18;

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

const TONE_TO_TILE: Record<"green" | "orange" | "yellow", { bg: string; shadow: string }> = {
  green: { bg: ViridoTheme.green, shadow: "rgba(34,166,54,0.35)" },
  orange: { bg: ViridoTheme.orange, shadow: "rgba(255,149,46,0.35)" },
  yellow: { bg: ViridoTheme.yellow, shadow: "rgba(245,193,60,0.4)" },
};

const TONE_TO_ICON: Record<"green" | "orange" | "yellow", React.ComponentType<{ size?: number }>> = {
  green: MagicWandIcon,
  orange: ScooterIcon,
  yellow: ShieldIcon,
};

/* ──────────────────────────────────────────────────────────────────────────
 *  Screen
 * ────────────────────────────────────────────────────────────────────────── */

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const scale = clamp(width / REFERENCE_WIDTH, SCALE_MIN, SCALE_MAX);
  const isCompactHeight = height < 700; // iPhone SE / split-screen

  const entrance = React.useRef(new Animated.Value(0)).current;
  const navigatingRef = React.useRef(false);

  React.useEffect(() => {
    Animated.timing(entrance, {
      toValue: 1,
      duration: 380,
      delay: 60,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [entrance]);

  /**
   * Swallow rapid double-taps so we never enqueue two `router.push` calls in
   * the same frame. The 350ms window is long enough for the Stack push to
   * settle on slower Androids without feeling unresponsive.
   */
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
    guardedNavigate(() => router.push("/(auth)/sign-up"));
  }, [guardedNavigate]);

  // TODO(auth): wire `expo-auth-session` Google provider + backend exchange.
  // Until then we degrade into email sign-in so the button is never a dead end.
  const onContinueWithGoogle = React.useCallback(() => {
    guardedNavigate(() => router.push("/(auth)/sign-in"));
  }, [guardedNavigate]);

  const onSignIn = React.useCallback(() => {
    guardedNavigate(() => router.push("/(auth)/sign-in"));
  }, [guardedNavigate]);

  // Pre-bind the two legal link handlers so we don't allocate a new closure
  // on every render. Errors are intentionally swallowed — a toast layer is
  // overkill for a static external URL; the user can simply tap again.
  const onOpenTerms = React.useCallback(() => {
    void Linking.openURL(LINKS.terms).catch(() => {});
  }, []);
  const onOpenPrivacy = React.useCallback(() => {
    void Linking.openURL(LINKS.privacy).catch(() => {});
  }, []);

  /* Hero art — coordinates baked against the 393×852 design and scaled live.
   * Decorative items are anchored to the right edge so they keep their visual
   * relationship to the food collage on every device width. */
  const food = {
    bowl: { top: 24 * scale, right: -78 * scale, size: 290 * scale },
    pizza: { top: 348 * scale, right: 14 * scale, size: 175 * scale },
    burger: { top: 452 * scale, right: -60 * scale, size: 245 * scale },
  };
  const decor = {
    sparkleOrange: { top: 158 * scale, right: 161 * scale, size: 16 * scale },
    sparkleGreen: { top: 200 * scale, right: 131 * scale, size: 10 * scale },
    chatBubble: { top: 296 * scale, right: 195 * scale, size: 46 * scale },
  };

  const enterStyle = {
    opacity: entrance,
    transform: [
      {
        translateY: entrance.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }),
      },
    ],
  };

  return (
    <View style={styles.screen} testID="landing.screen">
      {/* `translucent` lets the cream backdrop bleed under the status bar on
          Android, matching the iOS edge-to-edge look. `style="dark"` ensures
          status icons are visible against our light hero. */}
      <StatusBar style="dark" translucent />

      {/* Decorative art layer — non-interactive, hidden from screen readers,
          renders below the scrollable content. Bounded by `screen.overflow:hidden`
          so the bowl / burger that hang off the right edge are clipped. */}
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.artLayer}
      >
        <Image
          source={require("../../assets/landing/bowl.png")}
          style={[styles.foodImg, { top: food.bowl.top, right: food.bowl.right, width: food.bowl.size, height: food.bowl.size }]}
          contentFit="contain"
          transition={220}
          priority="high"
          accessibilityIgnoresInvertColors
        />
        <Image
          source={require("../../assets/landing/pizza.png")}
          style={[styles.foodImg, { top: food.pizza.top, right: food.pizza.right, width: food.pizza.size, height: food.pizza.size }]}
          contentFit="contain"
          transition={220}
          accessibilityIgnoresInvertColors
        />
        <Image
          source={require("../../assets/landing/burger.png")}
          style={[styles.foodImg, { top: food.burger.top, right: food.burger.right, width: food.burger.size, height: food.burger.size }]}
          contentFit="contain"
          transition={220}
          accessibilityIgnoresInvertColors
        />
        <View style={[styles.decorAbs, { top: decor.sparkleOrange.top, right: decor.sparkleOrange.right }]}>
          <Sparkle size={decor.sparkleOrange.size} color={ViridoTheme.orange} />
        </View>
        <View style={[styles.decorAbs, { top: decor.sparkleGreen.top, right: decor.sparkleGreen.right }]}>
          <Sparkle size={decor.sparkleGreen.size} color={ViridoTheme.green} />
        </View>
        <View style={[styles.decorAbs, { top: decor.chatBubble.top, right: decor.chatBubble.right }]}>
          <ChatBubbleDecor size={decor.chatBubble.size} />
        </View>
      </View>

      {/* Scrollable content — `flexGrow:1` makes the column fill the screen on
          tall devices (so the spacer pushes the dock to the bottom), but lets
          the user scroll when content + dock exceed available height (iPhone
          SE, split-screen Android, large Dynamic Type). */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 6 }]}
        showsVerticalScrollIndicator={false}
        bounces={false}
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View style={enterStyle}>
          <View style={styles.lockup}>
            <ViridoLogoMark size={38} />
            <Text
              accessibilityRole="header"
              style={styles.wordmark}
              maxFontSizeMultiplier={1.2}
            >
              {COPY.brandName}
            </Text>
          </View>

          <View style={[styles.hero, { paddingTop: isCompactHeight ? 12 : 20 }]}>
            <Text accessibilityRole="header" style={styles.headline} maxFontSizeMultiplier={1.3}>
              {`${COPY.headline.l1}\n${COPY.headline.l2}\n${COPY.headline.trailer}`}
              <Text style={[styles.headline, styles.headlineHighlight]}>
                {COPY.headline.highlight}
              </Text>
            </Text>
            <Text style={styles.subhead} maxFontSizeMultiplier={1.4}>
              {COPY.subhead.join("\n")}
            </Text>
          </View>

          <View
            style={styles.featureCard}
            accessible={false /* let each row be its own a11y node */}
          >
            {COPY.features.map((f, i) => {
              const Icon = TONE_TO_ICON[f.tone];
              const tones = TONE_TO_TILE[f.tone];
              return (
                <FeatureRow
                  key={f.id}
                  tileColor={tones.bg}
                  shadowColor={tones.shadow}
                  icon={<Icon />}
                  title={f.title}
                  body={f.body}
                  isLast={i === COPY.features.length - 1}
                />
              );
            })}
          </View>
        </Animated.View>

        {/* Spacer flexes on tall screens (pushes dock to the bottom) and
            collapses to its `minHeight` on compact ones (where the ScrollView
            takes over). */}
        <View style={styles.spacer} />

        <Animated.View
          style={[
            styles.ctaDock,
            { paddingBottom: Math.max(insets.bottom, 14) + 14 },
            enterStyle,
          ]}
        >
          <PrimaryButton
            label={COPY.cta.primary}
            onPress={onGetStarted}
            testID="landing.getStarted"
          />
          <SecondaryButton
            label={COPY.cta.google}
            onPress={onContinueWithGoogle}
            testID="landing.googleSignIn"
          />

          <Pressable
            onPress={onSignIn}
            accessibilityRole="link"
            accessibilityLabel={`${COPY.cta.signInPrompt} ${COPY.cta.signInLink}`}
            style={({ pressed }) => [
              styles.signInRow,
              pressed && Platform.OS !== "android" ? styles.signInRowPressed : null,
            ]}
            android_ripple={{ color: "rgba(34,166,54,0.10)", borderless: false }}
            hitSlop={10}
            testID="landing.signIn"
          >
            <Text style={styles.signInPrompt} maxFontSizeMultiplier={1.3}>
              {COPY.cta.signInPrompt}{" "}
              <Text style={styles.signInLink}>{COPY.cta.signInLink}</Text>
            </Text>
          </Pressable>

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
      </ScrollView>
    </View>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
 *  Subcomponents (kept in this file — they are landing-only and tightly
 *  coupled to the screen's spacing/typography rules).
 * ────────────────────────────────────────────────────────────────────────── */

type FeatureRowProps = {
  tileColor: string;
  shadowColor: string;
  icon: React.ReactNode;
  title: string;
  body: string;
  isLast?: boolean;
};

const FeatureRow = React.memo(function FeatureRow({
  tileColor,
  shadowColor,
  icon,
  title,
  body,
  isLast,
}: FeatureRowProps) {
  // Provide a single combined a11y label so VoiceOver / TalkBack reads
  // "Best Picks. Personalized picks you'll love." as one node instead of two.
  const a11yLabel = `${title}. ${body.replace(/\n/g, " ")}`;
  return (
    <View
      style={[styles.featureRowWrap, isLast ? null : styles.featureRowDivider]}
      accessible
      accessibilityRole="text"
      accessibilityLabel={a11yLabel}
    >
      <View
        style={[styles.featureTile, { backgroundColor: tileColor, shadowColor }]}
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

const PrimaryButton = React.memo(function PrimaryButton({ label, onPress, testID }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.primaryBtn,
        pressed && Platform.OS !== "android" ? styles.primaryBtnPressed : null,
      ]}
      android_ripple={{ color: "rgba(255,255,255,0.18)", borderless: false }}
    >
      <Text style={styles.primaryBtnLabel} maxFontSizeMultiplier={1.2}>
        {label}
      </Text>
    </Pressable>
  );
});

const SecondaryButton = React.memo(function SecondaryButton({ label, onPress, testID }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.googleBtn,
        pressed && Platform.OS !== "android" ? styles.googleBtnPressed : null,
      ]}
      android_ripple={{ color: "rgba(34,166,54,0.10)", borderless: false }}
    >
      <GoogleG size={20} />
      <Text style={styles.googleLabel} maxFontSizeMultiplier={1.2}>
        {label}
      </Text>
    </Pressable>
  );
});

/* ────────────────────────────────────────────────────────────────────────── */

const { green, greenSoft, greenDeep, cream, ink, inkSoft, white, divider } = ViridoTheme;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: cream,
    overflow: "hidden",
  },
  artLayer: {
    ...StyleSheet.absoluteFillObject,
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
      default: {},
    }),
  },
  decorAbs: { position: "absolute" },

  scroll: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    minHeight: "100%",
  },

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

  hero: {
    paddingHorizontal: 22,
  },
  headline: {
    fontWeight: "800",
    fontSize: 32,
    // 36 (instead of 35) keeps Android ascenders from clipping under large
    // dynamic-type while still hugging the design's tight headline rhythm.
    lineHeight: 36,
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

  featureCard: {
    marginHorizontal: 22,
    marginTop: 18,
    width: 230,
    backgroundColor: greenSoft,
    borderRadius: 20,
    paddingHorizontal: 16,
    overflow: "hidden",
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
  featureTile: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    ...Platform.select({
      ios: {
        shadowOpacity: 0.4,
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

  ctaDock: {
    backgroundColor: white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 18,
    // Clip Android's elevation/ripple inside the rounded corners.
    overflow: "hidden",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOpacity: 0.08,
        shadowRadius: 24,
        shadowOffset: { width: 0, height: -8 },
      },
      android: { elevation: 18 },
      default: {},
    }),
  },
  primaryBtn: {
    width: "100%",
    height: 52,
    borderRadius: 999,
    backgroundColor: green,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    ...Platform.select({
      ios: {
        shadowColor: green,
        shadowOpacity: 0.35,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 6 },
      },
      android: { elevation: 6 },
      default: {},
    }),
  },
  primaryBtnPressed: {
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
  googleBtn: {
    marginTop: 10,
    width: "100%",
    height: 52,
    borderRadius: 999,
    backgroundColor: white,
    borderWidth: 1.6,
    borderColor: green,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    overflow: "hidden",
  },
  googleBtnPressed: {
    backgroundColor: "rgba(34,166,54,0.06)",
    transform: [{ scale: 0.985 }],
  },
  googleLabel: {
    color: ink,
    fontWeight: "700",
    fontSize: 16,
    includeFontPadding: false,
  },

  signInRow: {
    marginTop: 14,
    minHeight: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  signInRowPressed: { opacity: 0.6 },
  signInPrompt: {
    fontWeight: "500",
    fontSize: 13.5,
    color: inkSoft,
    letterSpacing: -0.1,
    textAlign: "center",
    includeFontPadding: false,
  },
  signInLink: {
    color: green,
    fontWeight: "700",
  },

  legal: {
    marginTop: 10,
    textAlign: "center",
    fontSize: 11.5,
    color: inkSoft,
    fontWeight: "500",
    lineHeight: 17,
    includeFontPadding: false,
  },
  legalLink: {
    color: green,
    fontWeight: "700",
  },
});
