import { Image } from "expo-image";
import { ChevronRight, ImageIcon, Map, Pencil } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { StatusBadge } from "@/components/items/status-badge";
import { colors, fonts } from "@/constants/theme";
import type { Item } from "@/lib/items-api";

type Props = {
  item: Item;
  /** `compact` (front page) shows the category; `detailed` is taller with a "Se genstand" link. */
  variant?: "compact" | "detailed";
  onPress?: () => void;
  /** Shows a "Rediger" button in the bottom right corner, e.g. for the item's owner. */
  onEdit?: () => void;
};

export function ItemCard({ item, variant = "compact", onPress, onEdit }: Props) {
  const detailed = variant === "detailed";

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.card,
        detailed && styles.cardDetailed,
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.imageWrap, detailed && styles.imageWrapDetailed]}>
        {item.image ? (
          <Image source={item.image} style={styles.image} contentFit="cover" />
        ) : (
          <View style={[styles.image, styles.imagePlaceholder]}>
            <ImageIcon size={26} color={colors.textMuted} strokeWidth={1.5} />
          </View>
        )}
        <StatusBadge status={item.status} style={styles.badgeOnImage} />
      </View>

      <View style={[styles.body, detailed && styles.bodyDetailed]}>
        <View style={styles.meta}>
          <Map size={14} color={colors.textMuted} strokeWidth={1.75} />
          <Text style={styles.metaText} numberOfLines={1}>
            {item.location}
          </Text>
          <Text style={styles.metaDate}>{item.date}</Text>
        </View>

        <Text
          style={[styles.title, detailed && styles.titleDetailed]}
          numberOfLines={1}
        >
          {item.title}
        </Text>
        <Text
          style={[styles.description, detailed && styles.descriptionDetailed]}
          numberOfLines={detailed ? 3 : 2}
        >
          {item.description}
        </Text>

        <View style={styles.footer}>
          {detailed ? (
            <View style={styles.link}>
              <Text style={styles.linkText}>Se genstand</Text>
              <ChevronRight size={16} color={colors.ink} strokeWidth={2} />
            </View>
          ) : (
            <View style={styles.chip}>
              <Text style={styles.chipText}>{item.category}</Text>
            </View>
          )}

          {onEdit && (
            // A button inside the card: pressing it doesn't also open the item.
            <Pressable
              onPress={onEdit}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`Rediger ${item.title}`}
              style={({ pressed }) => [styles.edit, pressed && styles.pressed]}
            >
              <Pencil size={12} color={colors.ink} strokeWidth={2} />
              <Text style={styles.editText}>Rediger</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const IMAGE_WIDTH = 82;

/**
 * Room for the place/date line, 1 line of title, 3 lines of description and
 * "Se genstand", with the padding around them.
 */
const DETAILED_HEIGHT = 168;

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    minHeight: 96,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    overflow: "hidden",
    boxShadow: "0 2px 6px rgba(54, 35, 27, 0.06)",
  },
  // The same height for every card on Genstande, however long the texts are:
  // the title gets 1 line, the description up to 3 (the rest becomes "…").
  cardDetailed: {
    height: DETAILED_HEIGHT,
    borderRadius: 14,
  },
  pressed: {
    opacity: 0.85,
  },
  imageWrap: {
    width: IMAGE_WIDTH,
  },
  imageWrapDetailed: {
    width: "30%",
  },
  image: {
    flex: 1,
    width: "100%",
  },
  imagePlaceholder: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.chip,
  },
  badgeOnImage: {
    position: "absolute",
    top: 8,
    left: 7,
  },
  body: {
    flex: 1,
    paddingHorizontal: 10,
    paddingTop: 9,
    paddingBottom: 10,
  },
  bodyDetailed: {
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 12,
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaText: {
    flex: 1,
    fontFamily: fonts.sans,
    fontSize: 11,
    color: colors.textMuted,
  },
  metaDate: {
    fontFamily: fonts.sans,
    fontSize: 11,
    color: colors.textMuted,
  },
  title: {
    marginTop: 8,
    fontFamily: fonts.serif,
    fontSize: 17,
    color: colors.ink,
  },
  titleDetailed: {
    marginTop: 12,
    fontSize: 20,
  },
  description: {
    marginTop: 2,
    fontFamily: fonts.sans,
    fontSize: 11,
    color: colors.textMuted,
  },
  descriptionDetailed: {
    marginTop: 4,
    fontSize: 12.5,
    lineHeight: 17,
  },
  // The bottom row: category (or "Se genstand") on the left, "Rediger" on the right.
  footer: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 8,
    marginTop: "auto",
  },
  link: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingTop: 12,
  },
  linkText: {
    fontFamily: fonts.sansBold,
    fontSize: 13,
    color: colors.ink,
  },
  chip: {
    alignSelf: "flex-start",
    marginTop: 10,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 4,
    backgroundColor: colors.chip,
  },
  chipText: {
    fontFamily: fonts.sans,
    fontSize: 10,
    color: colors.textMuted,
  },
  edit: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: colors.chip,
  },
  editText: {
    fontFamily: fonts.sansBold,
    fontSize: 11,
    color: colors.ink,
  },
});
