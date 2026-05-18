import { useEffect, useRef } from "react";
import { Animated, View } from "react-native";

const DOT_DELAYS = [0, 150, 300] as const;

function Dot({ delay }: { delay: number }) {
  const opacity = useRef(new Animated.Value(0.25)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.25,
          duration: 450,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [delay, opacity]);

  return (
    <Animated.View
      style={{ opacity }}
      className="w-1.5 h-1.5 mx-0.5 rounded-full bg-bistro-primary"
    />
  );
}

export default function TypingIndicator({ label }: { label?: string }) {
  return (
    <View
      accessibilityRole="text"
      accessibilityLabel={label ?? "Virido is typing"}
      className="flex-row items-center"
    >
      {DOT_DELAYS.map((d, i) => (
        <Dot key={i} delay={d} />
      ))}
    </View>
  );
}
