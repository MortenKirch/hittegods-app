import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { MailCheck } from "lucide-react-native";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AuthBackground } from "@/components/auth/auth-background";
import { PagerDots } from "@/components/auth/pager-dots";
import { colors, fonts } from "@/constants/theme";
import { useAuth } from "@/context/auth";
import { useSheetTransition } from "@/hooks/use-sheet-transition";
import { ApiError, NetworkError } from "@/lib/api";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function resetErrorMessage(error: unknown) {
  if (error instanceof NetworkError) {
    return "Kan ikke få forbindelse til serveren. Prøv igen om lidt.";
  }
  if (error instanceof ApiError && [400, 429].includes(error.status)) {
    return error.message;
  }
  return "Noget gik galt. Prøv igen.";
}

// The link in the mail opens the website, where the new password is chosen.
// Afterwards the user logs in here with it.
export default function ForgotPasswordScreen() {
  const insets = useSafeAreaInsets();
  const { requestPasswordReset } = useAuth();
  const params = useLocalSearchParams<{ email?: string }>();

  const sheet = useSheetTransition();
  const goToLogin = () => sheet.leave(() => router.dismissTo("/log-ind"));

  const [email, setEmail] = useState(params.email ?? "");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const handleSend = async () => {
    if (submitting) return;
    const trimmedEmail = email.trim();
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError("Indtast en gyldig e-mail.");
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await requestPasswordReset(trimmedEmail);
      setSentTo(trimmedEmail);
    } catch (e) {
      setError(resetErrorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthBackground dim={0.55}>
      <StatusBar style="light" />

      <PagerDots
        count={2}
        active={1}
        onPress={() => sheet.leave(() => router.dismissTo("/velkommen"))}
        style={{ paddingTop: insets.top + 12, paddingBottom: 14 }}
      />

      <Animated.View style={[styles.sheet, sheet.style]}>
        <KeyboardAvoidingView
          style={styles.fill}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <ScrollView
            contentContainerStyle={[
              styles.content,
              { paddingBottom: insets.bottom + 24 },
            ]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
          >
            {sentTo ? (
              <View>
                <View style={styles.mailIcon}>
                  <MailCheck
                    size={30}
                    color={colors.green}
                    strokeWidth={1.75}
                  />
                </View>
                <Text style={styles.eyebrow}>LINK SENDT</Text>
                <Text style={styles.title}>Tjek din e-mail</Text>
                <Text style={styles.body}>
                  Hvis der findes en konto med{" "}
                  <Text style={styles.bold}>{sentTo}</Text>, har vi sendt et
                  link, hvor du kan vælge en ny adgangskode. Log så ind med den
                  nye.
                </Text>
                <Pressable
                  onPress={goToLogin}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.primary,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.primaryText}>Gå til log ind</Text>
                </Pressable>
              </View>
            ) : (
              <View>
                <Text style={styles.eyebrow}>ADGANGSKODE</Text>
                <Text style={styles.title}>Glemt adgangskode</Text>
                <Text style={styles.body}>
                  Skriv din e-mail, så sender vi dig et link til at vælge en ny
                  adgangskode.
                </Text>

                <Text style={[styles.label, styles.labelSpacing]}>E-mail</Text>
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={(text) => {
                    setEmail(text);
                    if (error) setError(null);
                  }}
                  placeholder="din@email.dk"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  textContentType="emailAddress"
                  returnKeyType="send"
                  onSubmitEditing={handleSend}
                />

                {error && (
                  <Text style={styles.error} accessibilityLiveRegion="polite">
                    {error}
                  </Text>
                )}

                <Pressable
                  onPress={handleSend}
                  disabled={submitting}
                  accessibilityRole="button"
                  aria-busy={submitting}
                  style={({ pressed }) => [
                    styles.primary,
                    (pressed || submitting) && styles.pressed,
                  ]}
                >
                  {submitting ? (
                    <ActivityIndicator color={colors.white} />
                  ) : (
                    <Text style={styles.primaryText}>Send link</Text>
                  )}
                </Pressable>

                <View style={styles.switch}>
                  <Pressable
                    onPress={goToLogin}
                    accessibilityRole="button"
                    hitSlop={8}
                  >
                    <Text style={styles.switchLink}>Tilbage til log ind</Text>
                  </Pressable>
                </View>
              </View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </Animated.View>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  sheet: {
    flex: 1,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: colors.cream,
    overflow: "hidden",
  },
  content: {
    paddingTop: 28,
    paddingHorizontal: 24,
  },
  eyebrow: {
    fontFamily: fonts.sansBold,
    fontSize: 12,
    letterSpacing: 1.6,
    color: colors.copper,
  },
  title: {
    marginTop: 6,
    fontFamily: fonts.serif,
    fontSize: 36,
    color: colors.ink,
  },
  body: {
    marginTop: 12,
    fontFamily: fonts.sans,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textMuted,
  },
  bold: {
    fontFamily: fonts.sansBold,
    color: colors.ink,
  },
  mailIcon: {
    width: 60,
    height: 60,
    marginBottom: 20,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#E6F0E2",
  },
  label: {
    marginBottom: 8,
    fontFamily: fonts.sansBold,
    fontSize: 13,
    color: colors.brownDark,
  },
  labelSpacing: {
    marginTop: 24,
  },
  input: {
    height: 54,
    paddingHorizontal: 16,
    borderRadius: 12,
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
  primary: {
    height: 54,
    marginTop: 22,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: colors.brownLight,
  },
  primaryText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 15,
    color: colors.white,
  },
  switch: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 18,
  },
  switchLink: {
    fontFamily: fonts.sansBold,
    fontSize: 13,
    color: colors.brownDark,
  },
  pressed: {
    opacity: 0.8,
  },
});
