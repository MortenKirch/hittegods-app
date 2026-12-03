import { router } from "expo-router";
import { Bell, ChevronDown } from "lucide-react-native";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BrandLogo } from "@/components/layout/brand-logo";
import { NotificationsSheet } from "@/components/layout/notifications-sheet";
import { OrganizationAvatar } from "@/components/layout/organization-avatar";
import { OrganizationSwitcher } from "@/components/layout/organization-switcher";
import { colors, fonts } from "@/constants/theme";
import { useConversationsContext } from "@/context/conversations";
import { useNotifications } from "@/context/notifications";
import { NETWORK, useOrganization } from "@/context/organization";
import { useBrand } from "@/hooks/use-brand";
import { textColorOn } from "@/lib/colors";

export function AppHeader() {
  const insets = useSafeAreaInsets();
  const { current } = useOrganization();
  const brand = useBrand();
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  // The dot on the bell: there are unread messages.
  const { unreadConversations, refresh } = useConversationsContext();
  const { notifications, refresh: refreshNotifications } = useNotifications();
  // The dot on the bell: unread messages, or a saved notification not seen yet.
  const hasNotifications = unreadConversations.length > 0 || notifications.length > 0;

  const openNotifications = () => {
    // Get the newest before showing them.
    refresh();
    refreshNotifications();
    setNotificationsOpen(true);
  };
  const isNetwork = current.id === NETWORK.id;

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top + 4,
          backgroundImage: `linear-gradient(135deg, ${brand.headerFrom} 0%, ${brand.headerTo} 100%)`,
        },
      ]}
    >
      {/* The logo leads to the front page ("/" is the Hjem tab). */}
      <Pressable
        onPress={() => router.navigate("/")}
        accessibilityRole="button"
        accessibilityLabel="Gå til forsiden"
        hitSlop={6}
        style={({ pressed }) => pressed && styles.pressed}
      >
        {isNetwork ? (
          <BrandLogo size={58} />
        ) : (
          <View style={[styles.logoRing, { borderColor: brand.onHeader }]}>
            <OrganizationAvatar organization={current} size={50} />
          </View>
        )}
      </Pressable>

      <View style={styles.titles}>
        <Text
          style={[styles.title, { color: brand.onHeader }]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {current.name}
        </Text>
        <Text
          style={[
            styles.tagline,
            { color: isNetwork ? brand.accent : brand.onHeader },
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {isNetwork ? "DÆKKER ALT - OVER ALT" : "Hittegodscentralen"}
        </Text>
      </View>

      <Pressable
        onPress={openNotifications}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Notifikationer"
        style={({ pressed }) => [styles.bell, pressed && styles.pressed]}
      >
        <Bell size={28} color={brand.onHeader} strokeWidth={2} />
        {hasNotifications && (
          <View style={[styles.badge, { backgroundColor: brand.accent }]} />
        )}
      </Pressable>

      <Pressable
        onPress={() => setSwitcherOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`Organisation: ${current.name}. Skift organisation`}
        style={({ pressed }) => [styles.profile, pressed && styles.pressed]}
      >
        <View style={[styles.avatar, { backgroundColor: brand.accent }]}>
          <Text style={[styles.initials, { color: textColorOn(brand.accent) }]}>
            {current.initials}
          </Text>
        </View>
        <ChevronDown size={20} color={brand.onHeader} strokeWidth={2.25} />
      </Pressable>

      <NotificationsSheet
        visible={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
      />
      <OrganizationSwitcher
        visible={switcherOpen}
        onClose={() => setSwitcherOpen(false)}
      />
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
  },
  logoRing: {
    padding: 3,
    borderRadius: 999,
    borderWidth: 1.5,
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
    fontFamily: fonts.sansSemiBold,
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
    fontFamily: fonts.sansBold,
    color: colors.ink,
  },
  pressed: {
    opacity: 0.7,
  },
});
