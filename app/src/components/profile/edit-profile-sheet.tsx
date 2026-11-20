import { X } from "lucide-react-native";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputInstance,
} from "react-native";

import { PopupSheet } from "@/components/ui/popup-sheet";
import { colors, fonts } from "@/constants/theme";
import type { UpdateProfileInput, UserProfile } from "@/hooks/use-profile";
import { ApiError, NetworkError } from "@/lib/api";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Digits, spaces, + and - only, e.g. "+45 20 30 40 50". */
const PHONE_PATTERN = /^\+?[\d\s-]{6,20}$/;

type Props = {
  visible: boolean;
  onClose: () => void;
  profile: UserProfile | null;
  email: string;
  onSave: (input: UpdateProfileInput) => Promise<void>;
  /** emailChanged: a new e-mail was typed, so Supabase mailed a confirmation. */
  onSaved: (emailChanged: boolean) => void;
};

/** "Rediger oplysninger" bottom sheet for name, e-mail and phone. */
export function EditProfileSheet({ visible, ...props }: Props) {
  return (
    <PopupSheet visible={visible} onClose={props.onClose} avoidKeyboard>
      {/* Mounted only while open, so the fields start from the saved values. */}
      {visible && <EditProfileForm {...props} />}
    </PopupSheet>
  );
}

function EditProfileForm({
  onClose,
  profile,
  email: currentEmail,
  onSave,
  onSaved,
}: Omit<Props, "visible">) {
  const emailRef = useRef<TextInputInstance>(null);
  const phoneRef = useRef<TextInputInstance>(null);

  const [fullName, setFullName] = useState(profile?.fullName ?? "");
  const [email, setEmail] = useState(currentEmail);
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const clearError = () => error && setError(null);

  const handleSave = async () => {
    if (saving) return;
    const trimmed = {
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
    };
    if (!trimmed.fullName) return setError("Skriv dit fulde navn.");
    if (!EMAIL_PATTERN.test(trimmed.email)) return setError("Indtast en gyldig e-mail.");
    if (trimmed.phone && !PHONE_PATTERN.test(trimmed.phone)) {
      return setError("Indtast et gyldigt telefonnummer.");
    }

    setError(null);
    setSaving(true);
    try {
      await onSave({ ...trimmed, phone: trimmed.phone || null });
      onSaved(trimmed.email !== currentEmail);
    } catch (e) {
      setError(saveErrorMessage(e));
      setSaving(false);
    }
  };

  return (
    <View>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.eyebrow}>KONTO</Text>
          <Text style={styles.title}>Rediger oplysninger</Text>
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

      <Text style={styles.label}>FULDE NAVN</Text>
      <TextInput
        style={styles.input}
        value={fullName}
        onChangeText={(text) => {
          setFullName(text);
          clearError();
        }}
        placeholder="Dit fulde navn"
        placeholderTextColor={colors.textMuted}
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => emailRef.current?.focus()}
      />

      <Text style={[styles.label, styles.labelSpacing]}>E-MAIL</Text>
      <TextInput
        ref={emailRef}
        style={styles.input}
        value={email}
        onChangeText={(text) => {
          setEmail(text);
          clearError();
        }}
        placeholder="din@email.dk"
        placeholderTextColor={colors.textMuted}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => phoneRef.current?.focus()}
      />

      <Text style={[styles.label, styles.labelSpacing]}>TELEFON</Text>
      <TextInput
        ref={phoneRef}
        style={styles.input}
        value={phone}
        onChangeText={(text) => {
          setPhone(text);
          clearError();
        }}
        placeholder="+45 12 34 56 78"
        placeholderTextColor={colors.textMuted}
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
      />

      {error && (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}

      <Pressable
        onPress={handleSave}
        disabled={saving}
        accessibilityRole="button"
        aria-busy={saving}
        style={({ pressed }) => [styles.save, (pressed || saving) && styles.pressed]}
      >
        {saving ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <Text style={styles.saveText}>Gem ændringer</Text>
        )}
      </Pressable>
    </View>
  );
}

function saveErrorMessage(error: unknown) {
  if (error instanceof NetworkError) {
    return "Kan ikke få forbindelse til serveren. Prøv igen om lidt.";
  }
  if (error instanceof ApiError && error.status === 422) {
    return "E-mailen er ugyldig eller allerede i brug.";
  }
  return "Dine ændringer kunne ikke gemmes. Prøv igen.";
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginBottom: 24,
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
  label: {
    marginBottom: 10,
    fontFamily: fonts.sansBold,
    fontSize: 11,
    letterSpacing: 1.2,
    color: colors.brownDark,
  },
  labelSpacing: {
    marginTop: 20,
  },
  input: {
    height: 56,
    paddingHorizontal: 18,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    fontFamily: fonts.sans,
    fontSize: 15,
    color: colors.ink,
  },
  error: {
    marginTop: 14,
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    color: colors.red,
  },
  save: {
    height: 56,
    marginTop: 22,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: colors.brownLight,
    boxShadow: "0 6px 14px rgba(54, 35, 27, 0.25)",
  },
  saveText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 15,
    color: colors.white,
  },
  pressed: {
    opacity: 0.8,
  },
});
