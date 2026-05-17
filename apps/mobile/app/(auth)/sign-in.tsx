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
import { useLogin } from "../../src/features/auth/useAuth";

export default function SignInScreen() {
  const insets = useSafeAreaInsets();
  const login = useLogin();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  function validate() {
    const errs: typeof fieldErrors = {};
    if (!email.trim()) errs.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errs.email = "Enter a valid email";
    if (!password) errs.password = "Password is required";
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit() {
    if (!validate()) return;
    login.mutate({ email: email.trim().toLowerCase(), password });
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#1F1A17" }}>
      {/* Hero Header */}
      <View
        style={{
          paddingTop: insets.top + 24,
          paddingBottom: 40,
          paddingHorizontal: 28,
          alignItems: "center",
        }}
      >
        <Image
          source={require("../../assets/lockup.png")}
          style={{ width: 240, height: 96, marginBottom: 12 }}
          resizeMode="contain"
          accessibilityRole="image"
          accessibilityLabel="Virido"
        />
        <Text style={{ color: "#7A6A60", fontSize: 15, marginTop: 6, textAlign: "center" }}>
          Your table awaits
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
              paddingTop: 32,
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
              Welcome back
            </Text>
            <Text style={{ fontSize: 14, color: "#7A6A60", marginBottom: 28 }}>
              Sign in to continue your experience
            </Text>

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

            {login.isError && (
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
                  {login.error instanceof Error
                    ? login.error.message.replace(/^Request failed \(\d+ [^)]+\): /, "")
                    : "Sign in failed. Please try again."}
                </Text>
              </View>
            )}

            <TouchableOpacity
              onPress={handleSubmit}
              disabled={login.isPending}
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
                opacity: login.isPending ? 0.75 : 1,
              }}
            >
              {login.isPending ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={{ color: "#fff", fontSize: 16, fontWeight: "700", letterSpacing: 0.2 }}>
                  Sign In
                </Text>
              )}
            </TouchableOpacity>

            <View style={{ flexDirection: "row", alignItems: "center", marginVertical: 24 }}>
              <View style={{ flex: 1, height: 1, backgroundColor: "#E8E0DA" }} />
              <Text style={{ color: "#7A6A60", fontSize: 12, marginHorizontal: 12 }}>or</Text>
              <View style={{ flex: 1, height: 1, backgroundColor: "#E8E0DA" }} />
            </View>

            <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center" }}>
              <Text style={{ color: "#7A6A60", fontSize: 14 }}>New to Virido? </Text>
              <Pressable onPress={() => router.replace("/(auth)/sign-up")}>
                <Text style={{ color: "#D9531E", fontSize: 14, fontWeight: "700" }}>Create account</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
