import { X } from "lucide-react-native";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { PopupSheet } from "@/components/ui/popup-sheet";
import { colors, fonts } from "@/constants/theme";
import { useAuth } from "@/context/auth";
import type { Organization } from "@/context/organization";
import { ApiError, NetworkError } from "@/lib/api";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Props = {
  organization: Organization;
  visible: boolean;
  onClose: () => void;
  /** The invitation was sent. */
  onInvited: (email: string) => void;
};

/**
 * "Inviter medlem": invites an e-mail as a member. The person sees the
 * invitation in their app, or when they sign up with that e-mail.
 */
export function InviteMemberSheet({ visible, ...props }: Props) {
  return (
    <PopupSheet visible={visible} onClose={props.onClose} avoidKeyboard>
      {/* Mounted only while open, so the field is empty every time. */}
      {visible && <InviteMemberForm {...props} />}
    </PopupSheet>
  );
}

function InviteMemberForm({
  organization,
  onClose,
  onInvited,
}: Omit<Props, "visible">) {
  const { authRequest } = useAuth();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const send = async () => {
    if (sending) return;
    const trimmed = email.trim();
    if (!EMAIL_PATTERN.test(trimmed)) return setError("Indtast en gyldig e-mail.");

    setError(null);
    setSending(true);
    try {
      await authRequest(`/organizations/${organization.id}/invitations`, {
        method: "POST",
        body: { email: trimmed },
      });
      onInvited(trimmed);
    } catch (e) {
      setError(errorMessage(e));
      setSending(false);
    }
  };

  return (
    <View>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.eyebrow}>MEDLEMMER</Text>
          <Text style={styles.title}>Inviter medlem</Text>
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
        Personen får invitationen i appen og kan acceptere den der. Har de ikke en
        konto endnu, ser de den, når de opretter sig med e-mailen. Invitationen
        gælder i 30 dage.
      </Text>

      <Text style={styles.label}>E-MAIL</Text>
      <TextInput
        style={styles.input}
        value={email}
        onChangeText={(text) => {
          setEmail(text);
          setError(null);
        }}
        placeholder="navn@eksempel.dk"
        placeholderTextColor={colors.textMuted}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="send"
        onSubmitEditing={send}
      />

      {error && (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}

      <Pressable
        onPress={send}
        disabled={sending}
        accessibilityRole="button"
        aria-busy={sending}
        style={({ pressed }) => [styles.send, (pressed || sending) && styles.pressed]}
      >
        {sending ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <Text style={styles.sendText}>Send invitation</Text>
        )}
      </Pressable>
    </View>
  );
}

function errorMessage(error: unknown) {
  if (error instanceof NetworkError) {
    return "Kan ikke få forbindelse til serveren. Prøv igen om lidt.";
  }
  // The server's own message, e.g. "Personen er allerede medlem".
  if (error instanceof ApiError && error.status < 500) return `${error.message}.`;
  return "Invitationen kunne ikke sendes. Prøv igen.";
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
    marginBottom: 20,
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
  },
  label: {
    marginBottom: 10,
    fontFamily: fonts.sansBold,
    fontSize: 11,
    letterSpacing: 1.2,
    color: colors.brownDark,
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
  send: {
    height: 56,
    marginTop: 22,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: colors.brownLight,
    boxShadow: "0 6px 14px rgba(54, 35, 27, 0.25)",
  },
  sendText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 15,
    color: colors.white,
  },
  pressed: {
    opacity: 0.8,
  },
});
