import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BrandLogo } from "@/components/brand-logo";
import { colors, fonts } from "@/constants/theme";

type Props = {
  initials?: string;
  hasNotifications?: boolean;
  onPressNotifications?: () => void;
  onPressProfile?: () => void;
};

export function AppHeader({
  initials = "MP",
  hasNotifications = true,
  onPressNotifications,
  onPressProfile,
}: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: insets.top + 4 }]}>
      <BrandLogo size={58} />

      <View style={styles.titles}>
        <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit>
          Hittegodscentralen
        </Text>
        <Text style={styles.tagline} numberOfLines={1} adjustsFontSizeToFit>
          DÆKKER ALT - OVER ALT
        </Text>
      </View>

      <Pressable
        onPress={onPressNotifications}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Notifikationer"
        style={({ pressed }) => [styles.bell, pressed && styles.pressed]}
      >
        <SymbolView
          name={{ ios: "bell", android: "notifications", web: "notifications" }}
          size={28}
          tintColor={colors.white}
        />
        {hasNotifications && <View style={styles.badge} />}
      </Pressable>

      <Pressable
        onPress={onPressProfile}
        accessibilityRole="button"
        accessibilityLabel="Profil"
        style={({ pressed }) => [styles.profile, pressed && styles.pressed]}
      >
        <View style={styles.avatar}>
          <Text style={styles.initials}>{initials}</Text>
        </View>
        <SymbolView
          name={{
            ios: "chevron.down",
            android: "keyboard_arrow_down",
            web: "keyboard_arrow_down",
          }}
          size={16}
          weight="semibold"
          tintColor={colors.white}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundImage: `linear-gradient(135deg, ${colors.brownLight} 0%, ${colors.brownDark} 100%)`,
  },
  titles: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontFamily: fonts.serifBold,
    fontSize: 25,
    color: colors.white,
  },
  tagline: {
    marginTop: 2,
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 1.8,
    color: colors.gold,
  },
  bell: {
    padding: 4,
  },
  badge: {
    position: "absolute",
    top: 3,
    right: 4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.gold,
  },
  profile: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 4,
    paddingRight: 10,
    borderRadius: 999,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.gold,
  },
  initials: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.ink,
  },
  pressed: {
    opacity: 0.7,
  },
});
