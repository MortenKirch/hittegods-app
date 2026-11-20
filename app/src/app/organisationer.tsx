import { Image } from "expo-image";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ArrowLeft } from "lucide-react-native";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, fonts } from "@/constants/theme";
import {
  canCustomize,
  NETWORK,
  ROLE_LABELS,
  useOrganization,
  type Organization,
} from "@/context/organization";

/** "Organisationer": the organizations the user is a member of. */
export default function OrganizationsScreen() {
  const insets = useSafeAreaInsets();
  // The first one is the whole network, which isn't an organization you're a member of.
  const memberships = useOrganization().organizations.filter((o) => o.id !== NETWORK.id);

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />

      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Tilbage"
          hitSlop={8}
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}
        >
          <ArrowLeft size={22} color={colors.brownLight} strokeWidth={2} />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.eyebrow}>ORGANISATIONER</Text>
          <Text style={styles.title}>Dine organisationer</Text>
        </View>
        {/* Same width as the back button, so the title stays centered. */}
        <View style={styles.backSpacer} />
      </View>

      <FlatList
        data={memberships}
        keyExtractor={(org) => org.id}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 24 }]}
        renderItem={({ item }) => <OrganizationRow organization={item} />}
        ListEmptyComponent={
          <Text style={styles.empty}>
            Du er ikke medlem af nogen organisationer endnu. Har du fået et invitationslink,
            så åbn det for at blive medlem.
          </Text>
        }
      />
    </View>
  );
}

function OrganizationRow({ organization }: { organization: Organization }) {
  const open = () =>
    router.push({ pathname: "/organisation/[id]", params: { id: organization.id } });
  const picture = organization.coverImageUrl ?? organization.logoUrl;

  return (
    <Pressable
      onPress={open}
      accessibilityRole="button"
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={[styles.thumbnail, { backgroundColor: organization.color }]}>
        {picture ? (
          <Image source={{ uri: picture }} style={StyleSheet.absoluteFill} contentFit="cover" />
        ) : (
          <Text style={styles.thumbnailText}>{organization.initials}</Text>
        )}
      </View>

      <View style={styles.cardText}>
        <Text style={styles.name} numberOfLines={1}>
          {organization.name}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {[organization.role && ROLE_LABELS[organization.role], organization.description]
            .filter(Boolean)
            .join(" · ")}
        </Text>
      </View>

      {/* Owners and admins can change everything; members can only look. */}
      <View style={styles.button}>
        <Text style={styles.buttonText}>{canCustomize(organization) ? "Rediger" : "Se"}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.page,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.cream,
  },
  back: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.chip,
  },
  backSpacer: {
    width: 46,
  },
  headerText: {
    flex: 1,
    alignItems: "center",
  },
  eyebrow: {
    fontFamily: fonts.sansBold,
    fontSize: 11,
    letterSpacing: 1.6,
    color: colors.copper,
  },
  title: {
    marginTop: 6,
    fontFamily: fonts.serif,
    fontSize: 24,
    color: colors.ink,
  },
  list: {
    padding: 16,
    gap: 10,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    boxShadow: "0 2px 8px rgba(54, 35, 27, 0.06)",
  },
  thumbnail: {
    width: 68,
    height: 68,
    borderRadius: 12,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  thumbnailText: {
    fontFamily: fonts.sansBold,
    fontSize: 20,
    color: colors.white,
  },
  cardText: {
    flex: 1,
  },
  name: {
    fontFamily: fonts.sansBold,
    fontSize: 15,
    color: colors.ink,
  },
  meta: {
    marginTop: 4,
    fontFamily: fonts.sans,
    fontSize: 12,
    color: colors.textMuted,
  },
  button: {
    height: 44,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    backgroundColor: colors.chip,
  },
  buttonText: {
    fontFamily: fonts.sansBold,
    fontSize: 13,
    color: colors.ink,
  },
  empty: {
    marginTop: 24,
    paddingHorizontal: 16,
    textAlign: "center",
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
  },
  pressed: {
    opacity: 0.8,
  },
});
