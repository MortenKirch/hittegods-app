import { Image } from "expo-image";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { colors } from "@/constants/theme";

type Props = {
  children: ReactNode;
  /** How dark the overlay on the photo is (0 to 1). */
  dim?: number;
};

/** Full-screen hands-and-plant photo behind the welcome and login screens. */
export function AuthBackground({ children, dim = 0.25 }: Props) {
  return (
    <View style={styles.screen}>
      <Image
        source={require("@/assets/images/frontpage-image.png")}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        contentPosition="center"
        accessible={false}
      />
      <View
        style={[StyleSheet.absoluteFill, { backgroundColor: `rgba(20, 12, 8, ${dim})` }]}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.camera,
  },
});
