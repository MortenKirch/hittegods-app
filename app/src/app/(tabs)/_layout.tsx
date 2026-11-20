import { router } from "expo-router";
import { Tabs } from "expo-router/js-tabs";

import { AppHeader } from "@/components/layout/app-header";
import { BottomNav } from "@/components/layout/bottom-nav";

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <BottomNav {...props} />}
      screenOptions={{ header: () => <AppHeader /> }}
    >
      <Tabs.Screen name="index" options={{ title: "Hjem" }} />
      <Tabs.Screen name="genstande" options={{ title: "Genstande" }} />
      <Tabs.Screen
        name="kamera"
        options={{ title: "Kamera" }}
        listeners={{
          // The camera button opens the full-screen create flow instead of a tab.
          tabPress: (e) => {
            e.preventDefault();
            router.push("/opret");
          },
        }}
      />
      <Tabs.Screen
        name="profil"
        options={{ title: "Profil", headerShown: false }}
      />
      <Tabs.Screen name="beskeder" options={{ title: "Beskeder" }} />
    </Tabs>
  );
}
