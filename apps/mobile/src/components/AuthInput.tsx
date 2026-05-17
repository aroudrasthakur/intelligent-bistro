import { useRef, useState } from "react";
import {
  Animated,
  TextInput,
  TouchableOpacity,
  View,
  type TextInputProps,
} from "react-native";
import { Eye, EyeOff } from "lucide-react-native";

type AuthInputProps = TextInputProps & {
  label: string;
  isPassword?: boolean;
  error?: string;
};

export default function AuthInput({ label, isPassword, error, value, onFocus, onBlur, style, ...rest }: AuthInputProps) {
  const [focused, setFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const labelAnim = useRef(new Animated.Value(value ? 1 : 0)).current;

  const animateLabel = (toValue: number) => {
    Animated.timing(labelAnim, {
      toValue,
      duration: 180,
      useNativeDriver: false,
    }).start();
  };

  const handleFocus = (e: Parameters<NonNullable<TextInputProps["onFocus"]>>[0]) => {
    setFocused(true);
    animateLabel(1);
    onFocus?.(e);
  };

  const handleBlur = (e: Parameters<NonNullable<TextInputProps["onBlur"]>>[0]) => {
    setFocused(false);
    if (!value) animateLabel(0);
    onBlur?.(e);
  };

  const labelTop = labelAnim.interpolate({ inputRange: [0, 1], outputRange: [16, 4] });
  const labelSize = labelAnim.interpolate({ inputRange: [0, 1], outputRange: [16, 11] });
  const labelColor = labelAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["#7A6A60", focused ? "#D9531E" : "#7A6A60"],
  });

  const borderColor = error ? "#E53E3E" : focused ? "#D9531E" : "#E8E0DA";

  return (
    <View style={{ marginBottom: 16 }}>
      <View
        style={{
          borderWidth: 1.5,
          borderColor,
          borderRadius: 12,
          backgroundColor: "#FFFFFF",
          height: 60,
          justifyContent: "center",
          paddingHorizontal: 16,
          position: "relative",
        }}
      >
        <Animated.Text
          style={{
            position: "absolute",
            left: 16,
            top: labelTop,
            fontSize: labelSize,
            color: labelColor,
            fontWeight: "500",
          }}
        >
          {label}
        </Animated.Text>

        <TextInput
          {...rest}
          value={value}
          onFocus={handleFocus}
          onBlur={handleBlur}
          secureTextEntry={isPassword && !showPassword}
          style={{
            fontSize: 16,
            color: "#1F1A17",
            paddingTop: 18,
            paddingRight: isPassword ? 40 : 0,
          }}
          placeholderTextColor="#C4BAB4"
          autoCapitalize={isPassword ? "none" : rest.autoCapitalize}
          autoCorrect={isPassword ? false : rest.autoCorrect}
        />

        {isPassword && (
          <TouchableOpacity
            onPress={() => setShowPassword((v) => !v)}
            style={{ position: "absolute", right: 14, top: 18 }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            {showPassword
              ? <EyeOff size={20} color="#7A6A60" />
              : <Eye size={20} color="#7A6A60" />}
          </TouchableOpacity>
        )}
      </View>

      {!!error && (
        <Animated.Text style={{ color: "#E53E3E", fontSize: 12, marginTop: 4, marginLeft: 4 }}>
          {error}
        </Animated.Text>
      )}
    </View>
  );
}
