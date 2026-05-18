import { Stack } from "expo-router";

/** No slide/swipe between sign-in ↔ sign-up — instant replace; gestures disabled so tabs feel like one form. */
const authFormScreenOptions = {
  animation: "none" as const,
  gestureEnabled: false,
};

export default function AuthLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }} initialRouteName="welcome">
      <Stack.Screen name="welcome" />
      <Stack.Screen name="sign-in" options={authFormScreenOptions} />
      <Stack.Screen name="sign-up" options={authFormScreenOptions} />
      <Stack.Screen name="oauth-callback" options={authFormScreenOptions} />
    </Stack>
  );
}
