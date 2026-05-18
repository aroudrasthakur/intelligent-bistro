import { useState } from "react";
import {
  TextInput,
  TouchableOpacity,
  View,
  Text,
  type TextInputProps,
} from "react-native";
import { Eye, EyeOff, Lock, Mail, Smartphone, User } from "lucide-react-native";

import { ViridoTheme } from "../constants/theme";

const { green, ink, inkSoft } = ViridoTheme;

export type AuthFieldIcon = "mail" | "lock" | "user" | "phone";

type AuthInputProps = TextInputProps & {
  label: string;
  icon?: AuthFieldIcon;
  isPassword?: boolean;
  error?: string;
};

function LeftGlyph({ type }: { type: AuthFieldIcon }) {
  const size = 20;
  const stroke = 2.2;
  switch (type) {
    case "lock":
      return <Lock size={size} color={green} strokeWidth={stroke} />;
    case "user":
      return <User size={size} color={green} strokeWidth={stroke} />;
    case "phone":
      return <Smartphone size={size} color={green} strokeWidth={stroke} />;
    default:
      return <Mail size={size} color={green} strokeWidth={stroke} />;
  }
}

export default function AuthInput({
  label,
  icon = "mail",
  isPassword,
  error,
  value,
  onFocus,
  onBlur,
  style,
  ...rest
}: AuthInputProps) {
  const [focused, setFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const borderColor = error ? "#E53E3E" : focused ? green : "rgba(22, 24, 26, 0.14)";

  return (
    <View style={{ marginBottom: 18 }}>
      <Text
        style={{
          fontSize: 13,
          fontWeight: "700",
          color: ink,
          marginBottom: 8,
          letterSpacing: -0.15,
        }}
      >
        {label}
      </Text>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          borderWidth: 1.5,
          borderColor,
          borderRadius: 14,
          backgroundColor: ViridoTheme.white,
          paddingLeft: 14,
          paddingRight: isPassword ? 12 : 14,
          minHeight: 52,
        }}
      >
        <LeftGlyph type={icon} />
        <TextInput
          {...rest}
          value={value}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          secureTextEntry={isPassword && !showPassword}
          placeholderTextColor={inkSoft}
          style={[
            {
              flex: 1,
              marginLeft: 12,
              fontSize: 15,
              fontWeight: "500",
              color: ink,
              paddingVertical: 14,
              minHeight: 52,
            },
            style,
          ]}
          autoCapitalize={isPassword ? "none" : rest.autoCapitalize}
          autoCorrect={isPassword ? false : rest.autoCorrect}
        />
        {isPassword && (
          <TouchableOpacity
            onPress={() => setShowPassword((v) => !v)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword
              ? <EyeOff size={20} color={inkSoft} />
              : <Eye size={20} color={inkSoft} />}
          </TouchableOpacity>
        )}
      </View>
      {!!error && (
        <Text style={{ color: "#E53E3E", fontSize: 12, marginTop: 6, marginLeft: 2 }}>
          {error}
        </Text>
      )}
    </View>
  );
}
