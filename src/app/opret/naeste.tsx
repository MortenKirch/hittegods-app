import { StatusBar } from "expo-status-bar";
import { StyleSheet, Text, View } from "react-native";

import { CreateStepHeader } from "@/components/create-step-header";
import { colors, fonts } from "@/constants/theme";

/** Step 3 – placeholder until the design is ready. */
export default function NextStepScreen() {
  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <CreateStepHeader step={3} />
      <View style={styles.body}>
        <Text style={styles.text}>Næste trin kommer her.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.page,
  },
  body: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    fontFamily: fonts.sans,
    fontSize: 15,
    color: colors.textMuted,
  },
});
