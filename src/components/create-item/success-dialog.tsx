import { Check } from "lucide-react-native";
import { useEffect } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "@/constants/theme";

/** Closes on its own after this long. */
const AUTO_CLOSE_MS = 4000;

type Props = {
  visible: boolean;
  onClose: () => void;
};

/**
 * "Opslaget er oprettet" confirmation, shown after publishing an item.
 * A centered dialog; tap anywhere to close.
 */
export function SuccessDialog({ visible, onClose }: Props) {
  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(onClose, AUTO_CLOSE_MS);
    return () => clearTimeout(timer);
  }, [visible, onClose]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable
        style={styles.backdrop}
        onPress={onClose}
        accessibilityLabel="Luk"
      >
        <View style={styles.card} accessibilityViewIsModal>
          <View style={styles.check}>
            <Check size={44} color={colors.green} strokeWidth={2.25} />
          </View>
          <Text style={styles.eyebrow}>FÆRDIG</Text>
          <Text style={styles.title} accessibilityRole="header">
            Opslaget er oprettet
          </Text>
          <Text style={styles.text}>
            Tak fordi du hjælper med at gøre det lettere at finde tabte
            genstande.
          </Text>
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    backgroundColor: "rgba(20, 12, 8, 0.55)",
  },
  card: {
    width: "100%",
    maxWidth: 420,
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 36,
    borderRadius: 28,
    backgroundColor: colors.cream,
    boxShadow: "0 8px 32px rgba(0, 0, 0, 0.25)",
  },
  check: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "#C5DDBB",
    backgroundColor: "#E4EFDD",
  },
  eyebrow: {
    marginTop: 28,
    fontFamily: fonts.sansBold,
    fontSize: 12,
    letterSpacing: 1.6,
    color: colors.red,
  },
  title: {
    marginTop: 12,
    textAlign: "center",
    fontFamily: fonts.serif,
    fontSize: 34,
    color: colors.ink,
  },
  text: {
    marginTop: 12,
    maxWidth: 320,
    textAlign: "center",
    fontFamily: fonts.sans,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textMuted,
  },
});
