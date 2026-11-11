import { Map } from "lucide-react-native";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { colors } from "@/constants/theme";

/** Illustrated map tile with a pin, as in the designs (not a live map). */
export function MapPreview({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.map, style]} accessible={false}>
      <View style={[styles.road, styles.roadA]} />
      <View style={[styles.road, styles.roadB]} />
      <View style={[styles.road, styles.roadC]} />
      <View style={styles.pinWrap}>
        <View style={styles.pin}>
          <Map size={18} color={colors.white} strokeWidth={2} />
        </View>
        <View style={styles.pinTip} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  map: {
    height: 150,
    backgroundColor: "#E9E1D6",
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  road: {
    position: "absolute",
    height: 7,
    backgroundColor: "rgba(255, 255, 255, 0.8)",
  },
  roadA: {
    width: "140%",
    top: "36%",
    transform: [{ rotate: "-12deg" }],
  },
  roadB: {
    width: "140%",
    top: "68%",
    transform: [{ rotate: "16deg" }],
  },
  roadC: {
    width: "90%",
    left: "40%",
    transform: [{ rotate: "72deg" }],
  },
  pinWrap: {
    alignItems: "center",
  },
  pin: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.copper,
    boxShadow: "0 3px 8px rgba(54, 35, 27, 0.3)",
  },
  pinTip: {
    width: 10,
    height: 10,
    marginTop: -6,
    backgroundColor: colors.copper,
    transform: [{ rotate: "45deg" }],
  },
});
