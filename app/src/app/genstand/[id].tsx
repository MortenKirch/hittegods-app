import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  ImageIcon,
  LayoutGrid,
  Map,
  MessageSquareText,
  type LucideIcon,
} from "lucide-react-native";
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useCallback, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SuccessDialog } from "@/components/create-item/success-dialog";
import { ContactSheet } from "@/components/items/contact-sheet";
import { MapPreview } from "@/components/items/map-preview";
import { StatusBadge } from "@/components/items/status-badge";
import { colors, fonts } from "@/constants/theme";
import { useItems } from "@/context/items";
import type { Item } from "@/lib/items-api";

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace("/genstande");
}

/** Opens the platform's maps app at the item's position or address. */
function openInMaps(item: Item) {
  const query = encodeURIComponent(item.location);
  const ll = item.coords
    ? `${item.coords.latitude},${item.coords.longitude}`
    : null;
  const url =
    Platform.OS === "ios"
      ? `https://maps.apple.com/?q=${query}${ll ? `&ll=${ll}` : ""}`
      : `https://www.google.com/maps/search/?api=1&query=${ll ?? query}`;
  Linking.openURL(url);
}

export default function ItemDetailsScreen() {
  // `created` is set by the create flow right after publishing.
  const { id, created } = useLocalSearchParams<{
    id: string;
    created?: string;
  }>();
  // Clear the param so the confirmation doesn't come back on its own.
  const closeSuccess = useCallback(
    () => router.setParams({ created: undefined }),
    [],
  );
  const { getItem } = useItems();
  const insets = useSafeAreaInsets();
  const item = getItem(id);
  // The "Er det din genstand?" / "Har du fundet den?" sheet.
  const [contactOpen, setContactOpen] = useState(false);

  const header = (
    <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
      <Pressable
        onPress={goBack}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel="Tilbage til genstande"
        style={({ pressed }) => [styles.headerBack, pressed && styles.pressed]}
      >
        <ArrowLeft size={24} color={colors.brownLight} strokeWidth={2} />
        <Text style={styles.headerTitle}>Genstande</Text>
      </Pressable>
    </View>
  );

  if (!item) {
    return (
      <View style={styles.screen}>
        <StatusBar style="dark" />
        {header}
        <View style={styles.notFound}>
          <Text style={styles.notFoundText}>
            Genstanden findes ikke længere.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      {header}

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          {item.image ? (
            <Image
              source={item.image}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
            />
          ) : (
            <ImageIcon size={40} color={colors.textMuted} strokeWidth={1.5} />
          )}
          <StatusBadge status={item.status} style={styles.heroBadge} />
        </View>

        <View style={styles.intro}>
          <Text style={styles.title}>{item.title}</Text>
          {item.description !== "" && (
            <Text style={styles.description}>{item.description}</Text>
          )}
        </View>

        <View style={styles.cards}>
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.eyebrow}>DETALJER</Text>
            </View>
            <View style={styles.grid}>
              <Detail Icon={Map} label="OMRÅDE" value={item.location} />
              <Detail Icon={CalendarDays} label="DATO" value={item.date} />
              <Detail
                Icon={LayoutGrid}
                label="KATEGORI"
                value={item.category}
              />
            </View>
          </View>

          <View style={[styles.card, styles.locationCard]}>
            <View style={styles.locationHeader}>
              <Map size={20} color={colors.ink} strokeWidth={1.75} />
              <View style={styles.locationText}>
                <Text style={styles.locationTitle}>Lokation</Text>
                <Text style={styles.locationSub} numberOfLines={1}>
                  {item.location}
                </Text>
              </View>
              <Pressable
                onPress={() => openInMaps(item)}
                accessibilityRole="link"
                style={({ pressed }) => [
                  styles.openMap,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.openMapText}>Åbn kort</Text>
                <ArrowUpRight size={14} color={colors.ink} strokeWidth={2} />
              </Pressable>
            </View>
            <MapPreview />
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        <Pressable
          onPress={() => setContactOpen(true)}
          accessibilityRole="button"
          style={({ pressed }) => [styles.cta, pressed && styles.pressed]}
        >
          <Text style={styles.ctaText}>
            {item.status === "fundet"
              ? "Det er min genstand"
              : "Jeg har fundet den"}
          </Text>
          <MessageSquareText size={18} color={colors.white} strokeWidth={2} />
        </Pressable>
      </View>

      <SuccessDialog visible={created === "1"} onClose={closeSuccess} />
      <ContactSheet item={item} visible={contactOpen} onClose={() => setContactOpen(false)} />
    </View>
  );
}

function Detail({
  Icon,
  label,
  value,
}: {
  Icon: LucideIcon;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.detail}>
      <Icon size={20} color={colors.ink} strokeWidth={1.5} />
      <View style={styles.detailText}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue} numberOfLines={2}>
          {value}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.page,
  },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: colors.cream,
  },
  headerBack: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 12,
  },
  headerTitle: {
    fontFamily: fonts.serifBold,
    fontSize: 18,
    color: colors.brownLight,
  },
  content: {
    paddingBottom: 24,
  },
  hero: {
    aspectRatio: 1.15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.chip,
  },
  heroBadge: {
    position: "absolute",
    top: 14,
    left: 14,
  },
  intro: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 20,
    backgroundColor: colors.cream,
  },
  title: {
    fontFamily: fonts.serif,
    fontSize: 32,
    color: colors.ink,
  },
  description: {
    marginTop: 4,
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
  },
  cards: {
    gap: 14,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    boxShadow: "0 2px 8px rgba(54, 35, 27, 0.05)",
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  eyebrow: {
    fontFamily: fonts.sansBold,
    fontSize: 12,
    letterSpacing: 1.6,
    color: colors.red,
  },

  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 18,
    padding: 16,
  },
  detail: {
    width: "50%",
    flexDirection: "row",
    gap: 12,
    paddingRight: 8,
  },
  detailText: {
    flex: 1,
  },
  detailLabel: {
    fontFamily: fonts.sansMedium,
    fontSize: 9,
    letterSpacing: 0.8,
    color: colors.textMuted,
  },
  detailValue: {
    marginTop: 2,
    fontFamily: fonts.sansBold,
    fontSize: 13,
    color: colors.ink,
  },
  locationCard: {
    overflow: "hidden",
  },
  locationHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
  },
  locationText: {
    flex: 1,
  },
  locationTitle: {
    fontFamily: fonts.sansBold,
    fontSize: 15,
    color: colors.ink,
  },
  locationSub: {
    marginTop: 1,
    fontFamily: fonts.sans,
    fontSize: 12,
    color: colors.textMuted,
  },
  openMap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    height: 32,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  openMapText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 12,
    color: colors.ink,
  },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.cream,
  },
  cta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    height: 54,
    borderRadius: 14,
    backgroundColor: colors.brownLight,
  },
  ctaText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 16,
    color: colors.white,
  },
  notFound: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  notFoundText: {
    fontFamily: fonts.sans,
    fontSize: 15,
    color: colors.textMuted,
  },
  pressed: {
    opacity: 0.75,
  },
});
