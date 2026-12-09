import { router } from "expo-router";
import { X } from "lucide-react-native";
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { PopupSheet } from "@/components/ui/popup-sheet";
import { colors, fonts } from "@/constants/theme";

type Props = {
  visible: boolean;
  onClose: () => void;
};

export function JoinCodeSheet({ visible, onClose }: Props) {
  return (
    <PopupSheet visible={visible} onClose={onClose} avoidKeyboard>
      {visible && <JoinCodeForm onClose={onClose} />}
    </PopupSheet>
  );
}

function JoinCodeForm({ onClose }: { onClose: () => void }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  const next = () => {
    const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (clean.length !== 8) return setError("Koden har 8 tegn, fx K7Q2-9XPA.");
    onClose();
    router.push({ pathname: "/join/[code]", params: { code: clean } });
  };

  return (
    <View>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.eyebrow}>ORGANISATIONER</Text>
          <Text style={styles.title}>Tilmeld med kode</Text>
        </View>
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Luk"
          hitSlop={12}
          style={({ pressed }) => [styles.close, pressed && styles.pressed]}
        >
          <X size={22} color={colors.ink} strokeWidth={2} />
        </Pressable>
      </View>

      <Text style={styles.text}>
        Skriv koden fra organisationens tilmeldingslink.
      </Text>

      <TextInput
        style={styles.input}
        value={code}
        onChangeText={(text) => {
          setCode(text);
          setError(null);
        }}
        placeholder="K7Q2-9XPA"
        placeholderTextColor={colors.textMuted}
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={12}
        returnKeyType="go"
        onSubmitEditing={next}
      />

      {error && (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}

      <Pressable
        onPress={next}
        accessibilityRole="button"
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        <Text style={styles.buttonText}>Fortsæt</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginBottom: 16,
  },
  headerText: {
    flex: 1,
  },
  eyebrow: {
    fontFamily: fonts.sansBold,
    fontSize: 11,
    letterSpacing: 1.6,
    color: colors.copper,
  },
  title: {
    marginTop: 8,
    fontFamily: fonts.serif,
    fontSize: 28,
    color: colors.ink,
  },
  close: {
    marginBottom: 8,
  },
  text: {
    marginBottom: 16,
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
  },
  input: {
    height: 56,
    paddingHorizontal: 18,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    fontFamily: fonts.sansBold,
    fontSize: 18,
    letterSpacing: 2,
    color: colors.ink,
  },
  error: {
    marginTop: 14,
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    color: colors.red,
  },
  button: {
    height: 56,
    marginTop: 22,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: colors.brownLight,
  },
  buttonText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 15,
    color: colors.white,
  },
  pressed: {
    opacity: 0.8,
  },
});
