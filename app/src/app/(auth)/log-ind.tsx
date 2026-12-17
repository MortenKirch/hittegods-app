import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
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

function loginErrorMessage(error: unknown) {
  if (error instanceof NetworkError) {
    return "Kan ikke få forbindelse til serveren. Prøv igen om lidt.";
  }
  // 401 carries the reason, e.g. that the e-mail isn't confirmed yet.
  if (error instanceof ApiError && error.status === 401) return error.message;
  if (error instanceof ApiError && error.status === 400) {
    return "Forkert e-mail eller adgangskode.";
  }
  return "Noget gik galt. Prøv igen.";
}

/** Placeholder until the feature is connected to the backend. */
function comingSoon(feature: string) {
  Alert.alert("Kommer snart", `${feature} er ikke klar endnu.`);
}

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { signIn } = useAuth();
  const passwordRef = useRef<TextInputInstance>(null);

  const sheet = useSheetTransition();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async () => {
    if (submitting) return;
    const trimmedEmail = email.trim();
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError("Indtast en gyldig e-mail.");
      return;
    }
    if (!password) {
      setError("Indtast din adgangskode.");
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await signIn(trimmedEmail, password);
    } catch (e) {
      setError(loginErrorMessage(e));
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
            <Text style={styles.eyebrow}>VELKOMMEN</Text>
            <Text style={styles.title}>Log ind</Text>

            <View style={styles.socials}>
              <SocialButton
                provider="google"
                onPress={() => comingSoon("Log ind med Google")}
              />
              <SocialButton
                provider="apple"
                onPress={() => comingSoon("Log ind med Apple")}
              />
            </View>

            <View style={styles.divider}>
              <View style={styles.line} />
              <Text style={styles.dividerText}>eller</Text>
              <View style={styles.line} />
            </View>

            <Text style={styles.label}>E-mail</Text>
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
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => passwordRef.current?.focus()}
            />

            <Text style={[styles.label, styles.labelSpacing]}>Adgangskode</Text>
            <TextInput
              ref={passwordRef}
              style={styles.input}
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (error) setError(null);
              }}
              placeholder="Indtast din adgangskode"
              placeholderTextColor={colors.textMuted}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="current-password"
              textContentType="password"
              returnKeyType="go"
              onSubmitEditing={handleLogin}
            />

            <Pressable
              onPress={() =>
                sheet.leave(() =>
                  router.push({
                    pathname: "/glemt-adgangskode",
                    params: { email: email.trim() },
                  }),
                )
              }
              accessibilityRole="button"
              hitSlop={8}
              style={({ pressed }) => [
                styles.forgot,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.forgotText}>Glemt adgangskode?</Text>
            </Pressable>

            {error && (
              <Text style={styles.error} accessibilityLiveRegion="polite">
                {error}
              </Text>
            )}

            <Pressable
              onPress={handleLogin}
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
                <Text style={styles.primaryText}>Log ind</Text>
              )}
            </Pressable>

            <View style={styles.signup}>
              <Text style={styles.signupText}>Har du ikke en konto? </Text>
              <Pressable
                onPress={() => sheet.leave(() => router.push("/opret-konto"))}
                accessibilityRole="button"
                hitSlop={8}
              >
                <Text style={styles.signupLink}>Opret konto</Text>
              </Pressable>
            </View>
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
  forgot: {
    alignSelf: "flex-end",
    marginTop: 12,
  },
  forgotText: {
    fontFamily: fonts.sansBold,
    fontSize: 12,
    color: colors.brownDark,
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
  signup: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 18,
  },
  signupText: {
    fontFamily: fonts.sans,
    fontSize: 13,
    color: colors.textMuted,
  },
  signupLink: {
    fontFamily: fonts.sansBold,
    fontSize: 13,
    color: colors.brownDark,
  },
  pressed: {
    opacity: 0.8,
  },
});
