import { ChevronRight } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, fonts } from "@/constants/theme";
import { useKeyboardVisible } from "@/hooks/use-keyboard";

type Props = {
  onBack: () => void;
  onNext: () => void;
  nextLabel?: string;
  nextDisabled?: boolean;
};

/** "Tilbage" + primary button bar at the bottom of each create step. */
export function CreateStepFooter({
  onBack,
  onNext,
  nextLabel = "Fortsæt",
  nextDisabled = false,
}: Props) {
  const insets = useSafeAreaInsets();
  // The keyboard covers the home indicator, so its inset isn't needed then.
  const keyboardVisible = useKeyboardVisible();

  return (
    <View
      style={[
        styles.footer,
        { paddingBottom: keyboardVisible ? 12 : insets.bottom + 16 },
      ]}
    >
      <Pressable
        onPress={onBack}
        accessibilityRole="button"
        style={({ pressed }) => [styles.back, pressed && styles.pressed]}
      >
        <Text style={styles.backText}>Tilbage</Text>
      </Pressable>
      <Pressable
        onPress={onNext}
        disabled={nextDisabled}
        accessibilityRole="button"
        aria-disabled={nextDisabled}
        style={({ pressed }) => [
          styles.next,
          nextDisabled && styles.nextDisabled,
          pressed && styles.pressed,
        ]}
      >
        <Text style={styles.nextText}>{nextLabel}</Text>
        <ChevronRight size={18} color={colors.white} strokeWidth={2} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.cream,
  },
  back: {
    height: 50,
    paddingHorizontal: 22,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  backText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 15,
    color: colors.ink,
  },
  next: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 50,
    borderRadius: 12,
    backgroundColor: colors.brownLight,
  },
  nextDisabled: {
    opacity: 0.45,
  },
  nextText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 15,
    color: colors.white,
  },
  pressed: {
    opacity: 0.8,
  },
});
