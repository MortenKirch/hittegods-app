import { Map } from "lucide-react-native";
import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import MapView, { Marker } from "react-native-maps";

import { colors } from "@/constants/theme";

type Props = {
  coords?: { latitude: number; longitude: number };

  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

export function MapPreview({ coords, onPress, style }: Props) {
  if (!coords) return <DrawnMap style={style} />;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel="Kort over hvor genstanden er. Tryk for at åbne kortet."
      style={[styles.map, style]}
    >
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <MapView
          style={StyleSheet.absoluteFill}
          initialRegion={{
            ...coords,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          }}
          scrollEnabled={false}
          zoomEnabled={false}
          rotateEnabled={false}
          pitchEnabled={false}
          toolbarEnabled={false}
        >
          <Marker coordinate={coords}>
            <Pin />
          </Marker>
        </MapView>
      </View>
    </Pressable>
  );
}

function Pin() {
  return (
    <View style={styles.pinWrap}>
      <View style={styles.pin}>
        <Map size={18} color={colors.white} strokeWidth={2} />
      </View>
      <View style={styles.pinTip} />
    </View>
  );
}

function DrawnMap({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.map, styles.drawn, style]} accessible={false}>
      <View style={[styles.road, styles.roadA]} />
      <View style={[styles.road, styles.roadB]} />
      <View style={[styles.road, styles.roadC]} />
      <Pin />
    </View>
  );
}

const styles = StyleSheet.create({
  map: {
    height: 150,
    overflow: "hidden",
    backgroundColor: "#E9E1D6",
  },
  drawn: {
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
