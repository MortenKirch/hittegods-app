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
  // The splash screen is hidden by RootStack once the saved login is read too.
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

/** Shows the welcome/login screens until the user logs in. */
function RootStack() {
  const { isSignedIn, isReady } = useAuth();

  useEffect(() => {
    if (isReady) SplashScreen.hideAsync();
  }, [isReady]);

  // Wait so a saved login doesn't flash the welcome screen first.
  if (!isReady) return null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* redirectTo = where to go when the guard stops being true. Without it,
          Expo Router guesses from the first route, "(auth)", which has no page
          of its own, and shows "Unmatched route". */}
      {/* Logged out (also after "Log ud"): the welcome screen. */}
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
      </Stack.Protected>
      {/* Logged in: the front page. */}
      <Stack.Protected guard={!isSignedIn} redirectTo="/">
        <Stack.Screen name="(auth)" options={{ animation: "fade" }} />
      </Stack.Protected>
    </Stack>
  );
}
