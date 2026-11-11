import { Image } from "expo-image";
import { ChevronRight, ImageIcon, Map } from "lucide-react-native";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { colors, fonts } from "@/constants/theme";
import type { Item } from "@/data/mock-items";

type Props = {
  item: Item;
  /** `compact` (front page) shows the category; `detailed` is taller with a "Se genstand" link. */
  variant?: "compact" | "detailed";
  onPress?: () => void;
};

const STATUS = {
  fundet: { label: "FUNDET", color: colors.green },
  tabt: { label: "TABT", color: colors.red },
} as const;

export function ItemCard({ item, variant = "compact", onPress }: Props) {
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
          numberOfLines={detailed ? 2 : 1}
        >
          {item.title}
        </Text>
        <Text
          style={[styles.description, detailed && styles.descriptionDetailed]}
          numberOfLines={detailed ? 3 : 2}
        >
          {item.description}
        </Text>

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
      </View>
    </Pressable>
  );
}

export function StatusBadge({
  status,
  style,
}: {
  status: Item["status"];
  style?: StyleProp<ViewStyle>;
}) {
  const { label, color } = STATUS[status];
  return (
    <View style={[styles.badge, { backgroundColor: color }, style]}>
      <Text style={styles.badgeText}>{label}</Text>
    </View>
  );
}

const IMAGE_WIDTH = 82;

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
  cardDetailed: {
    minHeight: 128,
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
  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeText: {
    fontFamily: fonts.sansBold,
    fontSize: 9,
    letterSpacing: 0.8,
    color: colors.white,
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
  link: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: "auto",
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
});
