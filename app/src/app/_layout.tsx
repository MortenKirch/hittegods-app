import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
} from "@expo-google-fonts/dm-sans";
import {
  PlayfairDisplay_400Regular,
  PlayfairDisplay_700Bold,
} from "@expo-google-fonts/playfair-display";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";

import { AuthProvider, useAuth } from "@/context/auth";
import { ConversationsProvider } from "@/context/conversations";
import { ItemFiltersProvider } from "@/context/item-filters";
import { NotificationsProvider } from "@/context/notifications";
import { ItemsProvider } from "@/context/items";
import { OrganizationProvider } from "@/context/organization";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PlayfairDisplay_400Regular,
    PlayfairDisplay_700Bold,
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
  });
  if (!fontsLoaded && !fontError) return null;

  return (
    <AuthProvider>
      <OrganizationProvider>
        <ItemsProvider>
          <ItemFiltersProvider>
            <ConversationsProvider>
              <NotificationsProvider>
                <StatusBar style="light" />
                <RootStack />
              </NotificationsProvider>
            </ConversationsProvider>
          </ItemFiltersProvider>
        </ItemsProvider>
      </OrganizationProvider>
    </AuthProvider>
  );
}

function RootStack() {
  const { isSignedIn, isReady } = useAuth();

  useEffect(() => {
    if (isReady) SplashScreen.hideAsync();
  }, [isReady]);

  if (!isReady) return null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={isSignedIn} redirectTo="/velkommen">
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="opret"
          options={{ presentation: "fullScreenModal" }}
        />
        <Stack.Screen name="genstand/[id]" />
        <Stack.Screen name="filtre" />
        <Stack.Screen name="organisationer" />
        <Stack.Screen name="organisation/[id]" />
        <Stack.Screen name="besked/[id]" />
        <Stack.Screen name="join/[code]" options={{ presentation: "modal" }} />
      </Stack.Protected>

      <Stack.Protected guard={!isSignedIn} redirectTo="/">
        <Stack.Screen name="(auth)" options={{ animation: "fade" }} />
      </Stack.Protected>
    </Stack>
  );
}
