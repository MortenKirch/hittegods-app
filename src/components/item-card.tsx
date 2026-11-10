import { Image } from "expo-image";
import { ImageIcon, Map } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "@/constants/theme";
import type { Item } from "@/data/mock-items";

type Props = {
  item: Item;
  onPress?: () => void;
};

const STATUS = {
  fundet: { label: "FUNDET", color: colors.green },
  tabt: { label: "TABT", color: colors.red },
} as const;

export function ItemCard({ item, onPress }: Props) {
  const status = STATUS[item.status];

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.imageWrap}>
        {item.image ? (
          <Image source={item.image} style={styles.image} contentFit="cover" />
        ) : (
          <View style={[styles.image, styles.imagePlaceholder]}>
            <ImageIcon size={26} color={colors.textMuted} strokeWidth={1.5} />
          </View>
        )}
        <View style={[styles.badge, { backgroundColor: status.color }]}>
          <Text style={styles.badgeText}>{status.label}</Text>
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.meta}>
          <Map size={14} color={colors.textMuted} strokeWidth={1.75} />
          <Text style={styles.metaText} numberOfLines={1}>
            {item.location}
          </Text>
          <Text style={styles.metaDate}>{item.date}</Text>
        </View>

        <Text style={styles.title} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={styles.description} numberOfLines={2}>
          {item.description}
        </Text>

        <View style={styles.chip}>
          <Text style={styles.chipText}>{item.category}</Text>
        </View>
      </View>
    </Pressable>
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
  pressed: {
    opacity: 0.85,
  },
  imageWrap: {
    width: IMAGE_WIDTH,
  },
  image: {
    flex: 1,
    width: IMAGE_WIDTH,
  },
  imagePlaceholder: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.chip,
  },
  badge: {
    position: "absolute",
    top: 8,
    left: 7,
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
  description: {
    marginTop: 2,
    fontFamily: fonts.sans,
    fontSize: 11,
    color: colors.textMuted,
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
