import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Check, MailCheck } from "lucide-react-native";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextInputInstance,
  View,
} from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AuthBackground } from "@/components/auth/auth-background";
import { PagerDots } from "@/components/auth/pager-dots";
import { SocialButton } from "@/components/auth/social-button";
import { colors, fonts } from "@/constants/theme";
import { useAuth } from "@/context/auth";
import { useSheetTransition } from "@/hooks/use-sheet-transition";
import { ApiError, NetworkError } from "@/lib/api";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

function signUpErrorMessage(error: unknown) {
  if (error instanceof NetworkError) {
    return "Kan ikke få forbindelse til serveren. Prøv igen om lidt.";
  }

  // The backend answers these with a Danish message meant for the user.
  if (
    error instanceof ApiError &&
    [400, 409, 422, 429, 502].includes(error.status)
  ) {
    return error.message;
  }
  return "Noget gik galt. Prøv igen.";
}

/** Placeholder until the feature is connected to the backend. */
function comingSoon(feature: string) {
  Alert.alert("Kommer snart", `${feature} er ikke klar endnu.`);
}

export default function SignUpScreen() {
  const insets = useSafeAreaInsets();
  const { signUp } = useAuth();
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const repeatRef = useRef<TextInputInstance>(null);

  const sheet = useSheetTransition();

  const goToLogin = () => sheet.leave(() => router.dismissTo("/log-ind"));

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordRepeat, setPasswordRepeat] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [sentTo, setSentTo] = useState<string | null>(null);

  const change = (setter: (value: string) => void) => (text: string) => {
    setter(text);
    if (error) setError(null);
  };

  const handleSignUp = async () => {
    if (submitting) return;
    const name = fullName.trim();
    const trimmedEmail = email.trim();
    if (!name) return setError("Skriv dit fulde navn.");
    if (!EMAIL_PATTERN.test(trimmedEmail))
      return setError("Indtast en gyldig e-mail.");
    if (password.length < MIN_PASSWORD_LENGTH) {
      return setError(
        `Adgangskoden skal være mindst ${MIN_PASSWORD_LENGTH} tegn.`,
      );
    }
    if (!/\p{Lu}/u.test(password))
      return setError("Adgangskoden skal have mindst ét stort bogstav.");

    if (password !== passwordRepeat)
      return setError("Adgangskoderne er ikke ens.");
    if (!accepted)
      return setError(
        "Du skal acceptere betingelserne for at oprette en konto.",
      );

    setError(null);
    setSubmitting(true);
    try {
      await signUp(name, trimmedEmail, password);
      setSentTo(trimmedEmail);
      setSubmitting(false);
    } catch (e) {
      setError(signUpErrorMessage(e));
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
                <Text style={styles.eyebrow}>NÆSTEN FÆRDIG</Text>
                <Text style={styles.title}>Tjek din e-mail</Text>
                <Text style={styles.body}>
                  Vi har sendt et link til{" "}
                  <Text style={styles.bold}>{sentTo}</Text>. Klik på det for at
                  bekræfte din konto, og log så ind.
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
                <Text style={styles.eyebrow}>KONTO</Text>
                <Text style={styles.title}>Opret en konto</Text>

                <View style={styles.socials}>
                  <SocialButton
                    provider="google"
                    onPress={() => comingSoon("Opret med Google")}
                  />
                  <SocialButton
                    provider="apple"
                    onPress={() => comingSoon("Opret med Apple")}
                  />
                </View>

                <View style={styles.divider}>
                  <View style={styles.line} />
                  <Text style={styles.dividerText}>eller</Text>
                  <View style={styles.line} />
                </View>

                <Text style={styles.label}>Fulde navn</Text>
                <TextInput
                  style={styles.input}
                  value={fullName}
                  onChangeText={change(setFullName)}
                  placeholder="Dit fulde navn"
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="words"
                  autoComplete="name"
                  textContentType="name"
                  returnKeyType="next"
                  submitBehavior="submit"
                  onSubmitEditing={() => emailRef.current?.focus()}
                />

                <Text style={[styles.label, styles.labelSpacing]}>E-mail</Text>
                <TextInput
                  ref={emailRef}
                  style={styles.input}
                  value={email}
                  onChangeText={change(setEmail)}
                  placeholder="din@email.dk"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  textContentType="emailAddress"
                  returnKeyType="next"
                  submitBehavior="submit"
                  onSubmitEditing={() => passwordRef.current?.focus()}
                />

                <Text style={[styles.label, styles.labelSpacing]}>
                  Adgangskode
                </Text>
                <TextInput
                  ref={passwordRef}
                  style={styles.input}
                  value={password}
                  onChangeText={change(setPassword)}
                  placeholder={`Mindst ${MIN_PASSWORD_LENGTH} tegn og ét stort bogstav`}
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry
                  autoCapitalize="none"
                  autoComplete="new-password"
                  textContentType="newPassword"
                  returnKeyType="next"
                  submitBehavior="submit"
                  onSubmitEditing={() => repeatRef.current?.focus()}
                />

                <Text style={[styles.label, styles.labelSpacing]}>
                  Gentag adgangskode
                </Text>
                <TextInput
                  ref={repeatRef}
                  style={styles.input}
                  value={passwordRepeat}
                  onChangeText={change(setPasswordRepeat)}
                  placeholder="Skriv adgangskoden igen"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry
                  autoCapitalize="none"
                  autoComplete="new-password"
                  textContentType="newPassword"
                  returnKeyType="go"
                  onSubmitEditing={handleSignUp}
                />

                <View style={styles.terms}>
                  <Pressable
                    onPress={() => {
                      setAccepted((a) => !a);
                      if (error) setError(null);
                    }}
                    role="checkbox"
                    aria-checked={accepted}
                    accessibilityLabel="Jeg accepterer handelsbetingelser og privatlivspolitik"
                    hitSlop={8}
                    style={[
                      styles.checkbox,
                      accepted && styles.checkboxChecked,
                    ]}
                  >
                    {accepted && (
                      <Check size={14} color={colors.white} strokeWidth={3} />
                    )}
                  </Pressable>
                  <Text style={styles.termsText}>
                    Jeg accepterer{" "}
                    <Text
                      style={styles.termsLink}
                      onPress={() => comingSoon("Handelsbetingelser")}
                    >
                      handelsbetingelser
                    </Text>{" "}
                    og{" "}
                    <Text
                      style={styles.termsLink}
                      onPress={() => comingSoon("Privatlivspolitik")}
                    >
                      privatlivspolitik
                    </Text>
                    .
                  </Text>
                </View>

                {error && (
                  <Text style={styles.error} accessibilityLiveRegion="polite">
                    {error}
                  </Text>
                )}

                <Pressable
                  onPress={handleSignUp}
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
                    <Text style={styles.primaryText}>Opret konto</Text>
                  )}
                </Pressable>

                <View style={styles.switch}>
                  <Text style={styles.switchText}>
                    Har du allerede en konto?{" "}
                  </Text>
                  <Pressable
                    onPress={goToLogin}
                    accessibilityRole="button"
                    hitSlop={8}
                  >
                    <Text style={styles.switchLink}>Log ind</Text>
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
  socials: {
    marginTop: 24,
    gap: 12,
  },
  divider: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginVertical: 20,
  },
  line: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
  dividerText: {
    fontFamily: fonts.sans,
    fontSize: 11,
    color: colors.textMuted,
  },
  label: {
    marginBottom: 8,
    fontFamily: fonts.sansBold,
    fontSize: 13,
    color: colors.brownDark,
  },
  labelSpacing: {
    marginTop: 18,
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
  terms: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 18,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: colors.textMuted,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white,
  },
  checkboxChecked: {
    borderColor: colors.brownLight,
    backgroundColor: colors.brownLight,
  },
  termsText: {
    flex: 1,
    fontFamily: fonts.sans,
    fontSize: 12,
    color: colors.textMuted,
  },
  termsLink: {
    color: colors.ink,
    textDecorationLine: "underline",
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
  switchText: {
    fontFamily: fonts.sans,
    fontSize: 13,
    color: colors.textMuted,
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
