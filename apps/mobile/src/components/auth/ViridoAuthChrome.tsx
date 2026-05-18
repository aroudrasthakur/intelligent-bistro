import { Image } from "expo-image";
import { router } from "expo-router";
import * as React from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronLeft, Shield } from "lucide-react-native";

import { ViridoTheme } from "../../constants/theme";
import { hapticTap } from "../../lib/haptics";
import { iosRubberBandVerticalScrollProps } from "../../lib/iosRubberBandScroll";
import { Sparkle, ViridoLogoMark } from "../landing/LandingArt";

const { cream, green, ink, inkSoft } = ViridoTheme;

const WEB_FRAME_MAX_WIDTH = 430;

function hexToRgba(hex: string, alpha: number): string {
  const raw = hex.replace("#", "").trim();
  if (raw.length !== 6 || !/^[0-9a-fA-F]{6}$/.test(raw)) return hex;
  const r = Number.parseInt(raw.slice(0, 2), 16);
  const g = Number.parseInt(raw.slice(2, 4), 16);
  const b = Number.parseInt(raw.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function webDropShadow(
  colorHex: string,
  opacity: number,
  offsetX: number,
  offsetY: number,
  blurRadius: number,
): string {
  return `${offsetX}px ${offsetY}px ${blurRadius}px ${hexToRgba(colorHex, opacity)}`;
}

export type ViridoAuthMode = "sign-in" | "sign-up";

type ViridoAuthChromeProps = {
  mode: ViridoAuthMode;
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
};

export default function ViridoAuthChrome({ mode, title, subtitle, children, footer }: ViridoAuthChromeProps) {
  const insets = useSafeAreaInsets();

  const goBack = React.useCallback(() => {
    hapticTap();
    if (router.canGoBack()) router.back();
    else router.replace("/(auth)/welcome");
  }, []);

  const switchToSignIn = React.useCallback(() => {
    hapticTap();
    router.replace("/(auth)/sign-in");
  }, []);

  const switchToSignUp = React.useCallback(() => {
    hapticTap();
    router.replace("/(auth)/sign-up");
  }, []);

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 20) + 12 },
          ]}
          {...iosRubberBandVerticalScrollProps}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Web phone-frame: keeps the auth layout phone-shaped instead of
              spreading the header art and form across a wide browser window. */}
          <View style={styles.frame}>
          <View style={styles.headerArea}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back"
              onPress={goBack}
              style={({ pressed }) => [styles.backBtn, pressed && styles.backBtnPressed]}
            >
              <ChevronLeft size={22} color={inkSoft} strokeWidth={2.2} />
            </Pressable>

            <View style={styles.bowlWrap}>
              <Image
                source={require("../../../assets/landing/bowl.png")}
                style={styles.bowlImg}
                contentFit="cover"
                {...(Platform.OS === "web" ? {} : ({ accessibilityIgnoresInvertColors: true } as const))}
              />
            </View>

            <View style={styles.lockupRow}>
              <ViridoLogoMark size={48} />
              <Text style={styles.wordmark}>Virido</Text>
              <View style={styles.sparklePair}>
                <Sparkle size={14} color={ViridoTheme.orange} />
                <Sparkle size={11} color={green} />
              </View>
            </View>

            <Text style={styles.title} accessibilityRole="header">{title}</Text>
            <Text style={styles.subtitle}>{subtitle}</Text>

            <View style={styles.tabs}>
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: mode === "sign-in" }}
                onPress={switchToSignIn}
                style={styles.tabHit}
              >
                <Text style={[styles.tabLabel, mode === "sign-in" ? styles.tabLabelActive : styles.tabLabelIdle]}>
                  Sign In
                </Text>
                <View style={styles.tabUnderlineSlot}>
                  {mode === "sign-in" ? <View style={styles.tabUnderline} /> : null}
                </View>
              </Pressable>

              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: mode === "sign-up" }}
                onPress={switchToSignUp}
                style={styles.tabHit}
              >
                <Text style={[styles.tabLabel, mode === "sign-up" ? styles.tabLabelActive : styles.tabLabelIdle]}>
                  Sign Up
                </Text>
                <View style={styles.tabUnderlineSlot}>
                  {mode === "sign-up" ? <View style={styles.tabUnderline} /> : null}
                </View>
              </Pressable>
            </View>
          </View>

          <View style={[styles.card, cardShadow]}>{children}</View>

          <View style={styles.footer}>{footer}</View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const cardShadow = Platform.select({
  ios: {
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: -4 },
  },
  android: { elevation: 6 },
  web: {
    boxShadow: "0px -6px 28px rgba(0, 0, 0, 0.06)",
  },
  default: {},
});

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: cream,
  },
  flex: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    ...Platform.select({
      web: { alignItems: "center" },
      default: {},
    }),
  },
  frame: {
    width: "100%",
    ...Platform.select({
      web: { maxWidth: WEB_FRAME_MAX_WIDTH, alignSelf: "center" },
      default: {},
    }),
  },
  headerArea: {
    paddingHorizontal: 22,
    paddingBottom: 8,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: ViridoTheme.white,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOpacity: 0.08,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
      },
      android: { elevation: 3 },
      web: {
        boxShadow: webDropShadow("#000000", 0.08, 0, 4, 10),
      },
      default: {},
    }),
  },
  backBtnPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.97 }],
  },
  bowlWrap: {
    position: "absolute",
    top: 4,
    right: -28,
    width: 148,
    height: 148,
    borderRadius: 74,
    overflow: "hidden",
    borderWidth: 3,
    borderColor: cream,
    pointerEvents: "none",
  },
  bowlImg: {
    width: "100%",
    height: "100%",
  },
  lockupRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 4,
    marginBottom: 18,
  },
  wordmark: {
    fontSize: 26,
    fontWeight: "800",
    color: ink,
    letterSpacing: -0.52,
  },
  sparklePair: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginLeft: 4,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: ink,
    letterSpacing: -0.6,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    fontWeight: "500",
    color: inkSoft,
    lineHeight: 22,
    maxWidth: 320,
  },
  tabs: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 48,
    marginTop: 22,
  },
  tabHit: {
    alignItems: "center",
    minWidth: 88,
  },
  tabLabel: {
    fontSize: 16,
    fontWeight: "700",
  },
  tabLabelActive: {
    color: green,
  },
  tabLabelIdle: {
    color: inkSoft,
  },
  tabUnderlineSlot: {
    height: 11,
    justifyContent: "flex-end",
    alignItems: "center",
    width: "100%",
  },
  tabUnderline: {
    height: 3,
    width: 72,
    borderRadius: 2,
    backgroundColor: green,
  },
  card: {
    backgroundColor: ViridoTheme.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 26,
    paddingBottom: 22,
    marginTop: 6,
  },
  footer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
    marginTop: 20,
  },
});

type OutlineSocialButtonProps = {
  label: string;
  icon: React.ReactNode;
  onPress: () => void;
};

export function ViridoOutlineSocialButton({ label, icon, onPress }: OutlineSocialButtonProps) {
  return (
    <View style={stylesSoc.btnOutline} collapsable={false}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => {
          hapticTap();
          onPress();
        }}
        style={({ pressed }) => [stylesSoc.btnHit, pressed && stylesSoc.btnPressed]}
        android_ripple={{ color: "rgba(0,0,0,0.06)", borderless: false }}
      >
        <View style={stylesSoc.btnRow}>
          <View style={stylesSoc.iconSlot}>{icon}</View>
          <Text style={stylesSoc.btnLabel} numberOfLines={1} ellipsizeMode="tail">
            {label}
          </Text>
        </View>
      </Pressable>
    </View>
  );
}

export function ViridoOrDivider() {
  return (
    <View style={stylesSoc.orRow}>
      <View style={stylesSoc.orLine} />
      <Text style={stylesSoc.orText}>or</Text>
      <View style={stylesSoc.orLine} />
    </View>
  );
}

export function ViridoSecurityNote() {
  return (
    <View style={stylesSoc.secRow}>
      <Shield size={17} color={green} strokeWidth={2.4} />
      <Text style={stylesSoc.secText}>Your data is safe and secure with us.</Text>
    </View>
  );
}

const SOCIAL_BORDER_GREY = "#D1D5DB";

const stylesSoc = StyleSheet.create({
  /** Rounded rectangle; padding inside grey border (not on `Pressable`). */
  btnOutline: {
    width: "100%",
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: SOCIAL_BORDER_GREY,
    backgroundColor: ViridoTheme.white,
    overflow: "hidden",
    marginBottom: 10,
    paddingVertical: 10,
    paddingHorizontal: 24,
  },
  btnHit: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
  },
  btnRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    maxWidth: "100%",
  },
  iconSlot: {
    alignItems: "center",
    justifyContent: "center",
  },
  btnPressed: {
    backgroundColor: "rgba(0, 0, 0, 0.05)",
  },
  btnLabel: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: "700",
    color: ink,
    letterSpacing: -0.15,
    textAlign: "center",
  },
  orRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 22,
  },
  orLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(22, 24, 26, 0.12)",
  },
  orText: {
    marginHorizontal: 14,
    fontSize: 13,
    fontWeight: "600",
    color: inkSoft,
  },
  secRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 6,
    paddingHorizontal: 8,
  },
  secText: {
    fontSize: 12,
    fontWeight: "500",
    color: inkSoft,
    textAlign: "center",
    maxWidth: 280,
    flexShrink: 1,
  },
});
