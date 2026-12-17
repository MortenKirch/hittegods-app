import { Stack } from "expo-router";

export default function AuthLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, animation: "fade" }}>
      <Stack.Screen name="velkommen" />
      <Stack.Screen name="log-ind" />
      <Stack.Screen name="opret-konto" />
      <Stack.Screen name="glemt-adgangskode" />
    </Stack>
  );
}
