import { Tabs } from "expo-router/js-tabs";

import { AppHeader } from "@/components/app-header";
import { BottomNav } from "@/components/bottom-nav";

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <BottomNav {...props} />}
      screenOptions={{ header: () => <AppHeader /> }}
    >
      <Tabs.Screen name="index" options={{ title: "Hjem" }} />
      <Tabs.Screen name="genstande" options={{ title: "Genstande" }} />
      <Tabs.Screen name="kamera" options={{ title: "Kamera" }} />
      <Tabs.Screen name="profil" options={{ title: "Profil" }} />
      <Tabs.Screen name="beskeder" options={{ title: "Beskeder" }} />
    </Tabs>
  );
}
