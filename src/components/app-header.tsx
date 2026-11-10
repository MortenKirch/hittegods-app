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
    <View style={[styles.container, { paddingTop: insets.top + 12 }]}>
      <BrandLogo size={48} />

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
          size={24}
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
          size={14}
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
    paddingBottom: 14,
    backgroundImage: `linear-gradient(135deg, ${colors.brownLight} 0%, ${colors.brownDark} 100%)`,
  },
  titles: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontFamily: fonts.serifBold,
    fontSize: 21,
    color: colors.white,
  },
  tagline: {
    marginTop: 2,
    fontSize: 10.5,
    fontWeight: "600",
    letterSpacing: 1.6,
    color: colors.gold,
  },
  bell: {
    padding: 4,
  },
  badge: {
    position: "absolute",
    top: 3,
    right: 3,
    width: 7,
    height: 7,
    borderRadius: 3.5,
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
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.gold,
  },
  initials: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.ink,
  },
  pressed: {
    opacity: 0.7,
  },
});
