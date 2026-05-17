import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import AuthInput from "../../src/components/AuthInput";
import { useRegister } from "../../src/features/auth/useAuth";

export default function SignUpScreen() {
  const insets = useSafeAreaInsets();
  const register = useRegister();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});

  function validate() {
    const errs: typeof fieldErrors = {};
    if (!name.trim() || name.trim().length < 2) errs.name = "Name must be at least 2 characters";
    if (!email.trim()) errs.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errs.email = "Enter a valid email";
    if (!password) errs.password = "Password is required";
    else if (password.length < 8) errs.password = "Password must be at least 8 characters";
    if (password !== confirmPassword) errs.confirmPassword = "Passwords do not match";
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit() {
    if (!validate()) return;
    register.mutate({ name: name.trim(), email: email.trim().toLowerCase(), password });
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#1F1A17" }}>
      {/* Hero Header */}
      <View
        style={{
          paddingTop: insets.top + 16,
          paddingBottom: 32,
          paddingHorizontal: 28,
          alignItems: "center",
        }}
      >
        <Image
          source={require("../../assets/lockup.png")}
          style={{ width: 220, height: 88, marginBottom: 8 }}
          resizeMode="contain"
          accessibilityRole="image"
          accessibilityLabel="Virido"
        />
        <Text style={{ color: "#7A6A60", fontSize: 14, marginTop: 4, textAlign: "center" }}>
          Reserve your experience
        </Text>
      </View>

      {/* Form Card */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
        >
          <View
            style={{
              flex: 1,
              backgroundColor: "#FBF7F2",
              borderTopLeftRadius: 32,
              borderTopRightRadius: 32,
              paddingHorizontal: 24,
              paddingTop: 28,
              paddingBottom: insets.bottom + 24,
            }}
          >
            <Text
              style={{
                fontSize: 22,
                fontWeight: "700",
                color: "#1F1A17",
                marginBottom: 6,
              }}
            >
              Create your account
            </Text>
            <Text style={{ fontSize: 14, color: "#7A6A60", marginBottom: 24 }}>
              Join us for an elevated dining experience
            </Text>

            <AuthInput
              label="Full name"
              value={name}
              onChangeText={(t) => { setName(t); setFieldErrors((e) => ({ ...e, name: undefined })); }}
              autoCapitalize="words"
              autoCorrect={false}
              error={fieldErrors.name}
            />

            <AuthInput
              label="Email address"
              value={email}
              onChangeText={(t) => { setEmail(t); setFieldErrors((e) => ({ ...e, email: undefined })); }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              error={fieldErrors.email}
            />

            <AuthInput
              label="Password"
              value={password}
              onChangeText={(t) => { setPassword(t); setFieldErrors((e) => ({ ...e, password: undefined })); }}
              isPassword
              error={fieldErrors.password}
            />

            <AuthInput
              label="Confirm password"
              value={confirmPassword}
              onChangeText={(t) => { setConfirmPassword(t); setFieldErrors((e) => ({ ...e, confirmPassword: undefined })); }}
              isPassword
              error={fieldErrors.confirmPassword}
            />

            {register.isError && (
              <View
                style={{
                  backgroundColor: "#FEF2F2",
                  borderWidth: 1,
                  borderColor: "#FECACA",
                  borderRadius: 10,
                  padding: 12,
                  marginBottom: 16,
                }}
              >
                <Text style={{ color: "#DC2626", fontSize: 13, textAlign: "center" }}>
                  {register.error instanceof Error
                    ? register.error.message.replace(/^Request failed \(\d+ [^)]+\): /, "")
                    : "Registration failed. Please try again."}
                </Text>
              </View>
            )}

            <TouchableOpacity
              onPress={handleSubmit}
              disabled={register.isPending}
              activeOpacity={0.85}
              style={{
                backgroundColor: "#D9531E",
                borderRadius: 14,
                height: 56,
                alignItems: "center",
                justifyContent: "center",
                marginTop: 4,
                shadowColor: "#D9531E",
                shadowOffset: { width: 0, height: 6 },
                shadowOpacity: 0.35,
                shadowRadius: 12,
                elevation: 8,
                opacity: register.isPending ? 0.75 : 1,
              }}
            >
              {register.isPending ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={{ color: "#fff", fontSize: 16, fontWeight: "700", letterSpacing: 0.2 }}>
                  Create Account
                </Text>
              )}
            </TouchableOpacity>

            <Text
              style={{
                color: "#7A6A60",
                fontSize: 11,
                textAlign: "center",
                marginTop: 16,
                lineHeight: 16,
              }}
            >
              By creating an account you agree to our Terms of Service and Privacy Policy.
            </Text>

            <View style={{ flexDirection: "row", alignItems: "center", marginVertical: 20 }}>
              <View style={{ flex: 1, height: 1, backgroundColor: "#E8E0DA" }} />
              <Text style={{ color: "#7A6A60", fontSize: 12, marginHorizontal: 12 }}>or</Text>
              <View style={{ flex: 1, height: 1, backgroundColor: "#E8E0DA" }} />
            </View>

            <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center" }}>
              <Text style={{ color: "#7A6A60", fontSize: 14 }}>Already have an account? </Text>
              <Pressable onPress={() => router.replace("/(auth)/sign-in")}>
                <Text style={{ color: "#D9531E", fontSize: 14, fontWeight: "700" }}>Sign in</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
