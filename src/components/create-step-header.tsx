import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, fonts } from "@/constants/theme";

/** The camera counts as step 1. */
export const CREATE_STEP_COUNT = 5;

/** "Opret genstand · Trin X af 5" header used on every create step. */
export function CreateStepHeader({ step }: { step: number }) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: insets.top + 10 }]}>
      <Text style={styles.title}>Opret genstand</Text>
      <Text style={styles.step}>
        Trin {step} af {CREATE_STEP_COUNT}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.cream,
  },
  title: {
    fontFamily: fonts.serifBold,
    fontSize: 17,
    color: colors.ink,
  },
  step: {
    marginTop: 2,
    fontFamily: fonts.sans,
    fontSize: 12,
    color: colors.textMuted,
  },
});
