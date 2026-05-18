import { router } from "expo-router";
import * as React from "react";
import {
  Animated,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { ViridoTheme } from "../../constants/theme";
import { shadowFab } from "../../lib/crossPlatformShadow";
import { hapticTap } from "../../lib/haptics";

const LOGO = require("../../../assets/landing/virido-robot-logo.png");

const CYCLING_LABELS = ["Ask AI anything", "We know what you want", "Trust Virido"] as const;

const TICK_MS = 5000;

type Props = {
  /** Distance from bottom edge (includes safe area handling outside). */
  bottomOffset: number;
};

export default function HomeFloatingAiChat({ bottomOffset }: Props) {
  const [msgIndex, setMsgIndex] = React.useState(0);
  const scaleY = React.useRef(new Animated.Value(1)).current;
  const twinkle = React.useRef(new Animated.Value(1)).current;

  const runAnimation = React.useCallback(() => {
    const wink =
      Animated.sequence([
        Animated.timing(scaleY, {
          toValue: 0.18,
          duration: 90,
          useNativeDriver: Platform.OS !== "web",
        }),
        Animated.timing(scaleY, {
          toValue: 1,
          duration: 140,
          useNativeDriver: Platform.OS !== "web",
        }),
      ]);
    const sparkle = Animated.sequence([
      Animated.timing(twinkle, {
        toValue: 0.55,
        duration: 160,
        useNativeDriver: Platform.OS !== "web",
      }),
      Animated.timing(twinkle, {
        toValue: 1,
        duration: 260,
        useNativeDriver: Platform.OS !== "web",
      }),
    ]);
    Animated.parallel([wink, sparkle]).start();
  }, [scaleY, twinkle]);

  React.useEffect(() => {
    const id = setInterval(() => {
      setMsgIndex((i) => (i + 1) % CYCLING_LABELS.length);
      runAnimation();
    }, TICK_MS);
    return () => clearInterval(id);
  }, [runAnimation]);

  return (
    <View style={[styles.wrap, { bottom: bottomOffset }]} pointerEvents="box-none">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${CYCLING_LABELS[msgIndex]}. Open assistant`}
        onPress={() => {
          hapticTap();
          router.push("/assistant");
        }}
        style={[styles.pill, shadowFab]}
      >
        <Text style={styles.pillText} numberOfLines={1}>
          {CYCLING_LABELS[msgIndex]}
        </Text>
        <View style={styles.avatarRing}>
          <Animated.View
            style={{
              opacity: twinkle,
              transform: [{ scaleY }],
            }}
          >
            <Image
              source={LOGO}
              style={styles.avatarImg}
              resizeMode="contain"
              {...(Platform.OS === "web"
                ? {}
                : ({ accessibilityIgnoresInvertColors: true } as const))}
            />
          </Animated.View>
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    right: 16,
    zIndex: 40,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: ViridoTheme.green,
    borderRadius: 999,
    paddingLeft: 18,
    paddingRight: 8,
    paddingVertical: 8,
    gap: 10,
    maxWidth: 280,
  },
  pillText: {
    flexShrink: 1,
    color: ViridoTheme.white,
    fontWeight: "700",
    fontSize: 14,
    letterSpacing: -0.2,
  },
  avatarRing: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: ViridoTheme.white,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImg: {
    width: 34,
    height: 34,
  },
});
