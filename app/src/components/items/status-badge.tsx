import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { colors, fonts } from "@/constants/theme";
import type { ItemStatus } from "@/data/mock-items";

const STATUS = {
  fundet: { label: "FUNDET", color: colors.green },
  tabt: { label: "TABT", color: colors.red },
} as const;

/** Green FUNDET / red TABT pill. */
export function StatusBadge({
  status,
  style,
}: {
  status: ItemStatus;
  style?: StyleProp<ViewStyle>;
}) {
  const { label, color } = STATUS[status];
  return (
    <View style={[styles.badge, { backgroundColor: color }, style]}>
      <Text style={styles.badgeText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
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
});
