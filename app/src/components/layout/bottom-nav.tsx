import type { BottomTabBarProps } from "expo-router/js-tabs";
import {
  Camera,
  House,
  LayoutGrid,
  MessageSquareText,
  User,
  type LucideIcon,
} from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "@/constants/theme";
import { useBrand } from "@/hooks/use-brand";

/** Route name of the raised camera button in the middle of the bar. */
const CENTER_ROUTE = "kamera";

const TABS: Record<string, { label: string; Icon: LucideIcon }> = {
  index: { label: "Hjem", Icon: House },
  genstande: { label: "Genstande", Icon: LayoutGrid },
  [CENTER_ROUTE]: { label: "Kamera", Icon: Camera },
  profil: { label: "Profil", Icon: User },
  beskeder: { label: "Beskeder", Icon: MessageSquareText },
};

const CAMERA_SIZE = 78;

export function BottomNav({
  state,
  emitter,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  // The chosen organization's colors, or the app's own brown and gold.
  const brand = useBrand();

  return (
    <View
      role="tablist"
      style={[
        styles.bar,
        {
          paddingBottom: Math.max(insets.bottom, 12),
          borderTopColor: brand.navBorder,
          backgroundImage: `linear-gradient(90deg, ${brand.navFrom} 0%, ${brand.navTo} 100%)`,
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const tab = TABS[route.name];
        if (!tab) return null;

        const focused = index === state.index;
        const onPress = () => {
          const event = emitter.emit({
            type: "tabPress",
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) navigateToTab(route.key);
        };

        if (route.name === CENTER_ROUTE) {
          return (
            <View key={route.key} style={styles.item}>
              <Pressable
                onPress={onPress}
                role="tab"
                aria-selected={focused}
                accessibilityLabel={tab.label}
                style={({ pressed }) => [
                  styles.cameraOuter,
                  { borderColor: brand.accentMuted, backgroundColor: brand.navFrom },
                  pressed && styles.pressed,
                ]}
              >
                <View
                  style={[
                    styles.cameraInner,
                    {
                      borderColor: brand.accent,
                      backgroundImage: `linear-gradient(135deg, ${brand.cameraFrom} 0%, ${brand.cameraTo} 100%)`,
                    },
                  ]}
                >
                  <tab.Icon size={30} color={brand.accent} strokeWidth={2} />
                </View>
              </Pressable>
            </View>
          );
        }

        const color = focused ? brand.accent : colors.navInactive;
        return (
          <Pressable
            key={route.key}
            onPress={onPress}
            role="tab"
            aria-selected={focused}
            accessibilityLabel={tab.label}
            style={({ pressed }) => [styles.item, pressed && styles.pressed]}
          >
            <tab.Icon size={26} color={color} strokeWidth={2} />
            <Text style={[styles.label, { color }]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    paddingTop: 14,
    borderTopWidth: 1.5,
  },
  item: {
    flex: 1,
    alignItems: "center",
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontFamily: fonts.sansSemiBold,
  },
  cameraOuter: {
    position: "absolute",
    // Centre the button on the bar's top border.
    top: -14 - 1.5 - CAMERA_SIZE / 2,
    width: CAMERA_SIZE,
    height: CAMERA_SIZE,
    borderRadius: CAMERA_SIZE / 2,
    padding: 5,
    borderWidth: 2.5,
    boxShadow: "0 6px 16px rgba(0, 0, 0, 0.45)",
  },
  cameraInner: {
    flex: 1,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
  },
  pressed: {
    opacity: 0.7,
  },
});
