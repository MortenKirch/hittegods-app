import { Image } from "expo-image";
import { Link, router } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { ItemCard } from "@/components/items/item-card";
import { SearchField } from "@/components/ui/search-field";
import { colors, fonts } from "@/constants/theme";
import { useItemList } from "@/hooks/use-item-list";

/** How far the content panel overlaps the hero image. */
const PANEL_OVERLAP = 28;

/** How many of the newest items the front page shows. */
const LATEST_COUNT = 6;

export default function HomeScreen() {
  const { items, loading, error, reload } = useItemList({}, LATEST_COUNT);

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.hero}>
        <Image
          source={require("@/assets/images/frontpage-image.png")}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
        />
        <View style={styles.heroShade} />
        <View style={styles.heroText}>
          <View style={styles.eyebrow}>
            <Text style={styles.eyebrowText}>LOST & FOUND DANMARK</Text>
          </View>
          <Text style={styles.heroTitle} numberOfLines={1} adjustsFontSizeToFit>
            Hittegodscentralen
          </Text>
          <Text style={styles.heroSubtitle}>
            Den hurtigste vej mellem taber og finder.
          </Text>
        </View>
      </View>

      <View style={styles.panel}>
        <SearchField />

        <View style={styles.actions}>
          <Pressable
            onPress={() =>
              router.push({ pathname: "/opret", params: { status: "tabt" } })
            }
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.action,
              styles.actionLost,
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.actionText, styles.actionLostText]}>
              Opret tabt
            </Text>
          </Pressable>
          <Pressable
            onPress={() =>
              router.push({ pathname: "/opret", params: { status: "fundet" } })
            }
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.action,
              styles.actionFound,
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.actionText, styles.actionFoundText]}>
              Opret fundet
            </Text>
          </Pressable>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Seneste genstande</Text>
          <Link href="/genstande" asChild>
            <Pressable hitSlop={8} style={styles.seeAll}>
              <Text style={styles.seeAllText}>Se alle</Text>
              <ChevronRight size={16} color={colors.ink} strokeWidth={2} />
            </Pressable>
          </Link>
        </View>

        {loading ? (
          <ActivityIndicator style={styles.status} color={colors.brownLight} />
        ) : error ? (
          <View style={styles.status}>
            <Text style={styles.statusText}>Kunne ikke hente genstande.</Text>
            <Pressable onPress={reload} accessibilityRole="button" hitSlop={8}>
              <Text style={styles.retryText}>Prøv igen</Text>
            </Pressable>
          </View>
        ) : items.length === 0 ? (
          <Text style={[styles.status, styles.statusText]}>
            Der er ingen genstande endnu.
          </Text>
        ) : (
          <View style={styles.list}>
            {items.map((item) => (
              <ItemCard
                key={item.id}
                item={item}
                onPress={() => router.push(`/genstand/${item.id}`)}
              />
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    // Shows behind the hero when overscrolling at the top.
    backgroundColor: colors.brownDark,
  },
  scrollContent: {
    flexGrow: 1,
  },
  hero: {
    height: 200 + PANEL_OVERLAP,
    justifyContent: "flex-end",
    overflow: "hidden",
  },
  heroShade: {
    ...StyleSheet.absoluteFill,
    backgroundImage:
      "linear-gradient(180deg, rgba(20, 12, 8, 0.25) 0%, rgba(20, 12, 8, 0.6) 100%)",
  },
  heroText: {
    paddingHorizontal: 18,
    paddingBottom: PANEL_OVERLAP + 20,
  },
  eyebrow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  eyebrowText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 12,
    letterSpacing: 1.6,
    color: colors.gold,
  },
  heroTitle: {
    marginTop: 8,
    fontFamily: fonts.serif,
    fontSize: 36,
    color: colors.white,
  },
  heroSubtitle: {
    marginTop: 2,
    fontFamily: fonts.sans,
    fontSize: 15,
    color: colors.white,
  },
  panel: {
    flexGrow: 1,
    marginTop: -PANEL_OVERLAP,
    paddingHorizontal: 16,
    paddingTop: 20,
    // Leave room for the raised camera button in the tab bar.
    paddingBottom: 56,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: colors.page,
  },
  actions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 10,
  },
  action: {
    flex: 1,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
  },
  actionLost: {
    backgroundColor: colors.gold,
  },
  actionFound: {
    backgroundColor: colors.green,
  },
  actionText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 16,
  },
  actionLostText: {
    color: colors.ink,
  },
  actionFoundText: {
    color: colors.white,
  },
  pressed: {
    opacity: 0.8,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 34,
    marginBottom: 14,
  },
  sectionTitle: {
    fontFamily: fonts.serif,
    fontSize: 23,
    color: colors.ink,
  },
  seeAll: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  seeAllText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 13,
    color: colors.ink,
  },
  list: {
    gap: 10,
  },
  status: {
    marginTop: 24,
    alignItems: "center",
    gap: 8,
    textAlign: "center",
  },
  statusText: {
    fontFamily: fonts.sans,
    fontSize: 14,
    color: colors.textMuted,
  },
  retryText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 14,
    color: colors.brownLight,
  },
});
