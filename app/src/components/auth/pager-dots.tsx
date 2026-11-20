import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

type Props = {
  count: number;
  active: number;
  onPress?: (index: number) => void;
  style?: StyleProp<ViewStyle>;
};

/** Page indicator: the active page is a wide pill, the others small dots. */
export function PagerDots({ count, active, onPress, style }: Props) {
  return (
    <View style={[styles.row, style]}>
      {Array.from({ length: count }, (_, index) => (
        <Pressable
          key={index}
          onPress={() => onPress?.(index)}
          disabled={!onPress || index === active}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Side ${index + 1} af ${count}`}
          accessibilityState={{ selected: index === active }}
        >
          <View style={[styles.dot, index === active && styles.active]} />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255, 255, 255, 0.55)",
  },
  active: {
    width: 18,
    backgroundColor: "#FFFFFF",
  },
});
