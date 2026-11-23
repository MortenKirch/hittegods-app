import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AuthBackground } from "@/components/auth/auth-background";
import { PagerDots } from "@/components/auth/pager-dots";
import { BrandLogo } from "@/components/layout/brand-logo";
import { colors, fonts } from "@/constants/theme";
import { useSheetTransition } from "@/hooks/use-sheet-transition";

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();

  const sheet = useSheetTransition();

  // The card slides down, then "Log ind" opens with its card sliding up.
  const goToLogin = () => sheet.leave(() => router.push("/log-ind"));

  return (
    <AuthBackground>
      <StatusBar style="light" />

      <View style={[styles.hero, { paddingTop: insets.top + 40 }]}>
        <BrandLogo size={132} />
        <Text style={styles.title}>Hittegodscentralen</Text>
        <Text style={styles.tagline}>
          Den hurtigste vej mellem taber og finder.
        </Text>
      </View>

      <PagerDots
        count={2}
        active={0}
        onPress={goToLogin}
        style={styles.dots}
      />

      <Animated.View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }, sheet.style]}>
        <Text style={styles.heading}>
          Gør det nemt at finde{"\n"}hvad der er dit
        </Text>
        <Text style={styles.body}>
          Find, opret og få hjælp fra skoler, virksomheder og hele Danmark.
        </Text>

        <Pressable
          onPress={goToLogin}
          accessibilityRole="button"
          style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
        >
          <Text style={styles.primaryText}>Kom i gang</Text>
        </Pressable>
      </Animated.View>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  hero: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 24,
  },
  title: {
    marginTop: 18,
    fontFamily: fonts.serif,
    fontSize: 34,
    color: colors.white,
    textAlign: "center",
  },
  tagline: {
    marginTop: 8,
    fontFamily: fonts.sans,
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.9)",
    textAlign: "center",
  },
  dots: {
    marginBottom: 16,
  },
  sheet: {
    paddingTop: 32,
    paddingHorizontal: 24,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: colors.cream,
    alignItems: "center",
  },
  heading: {
    fontFamily: fonts.serif,
    fontSize: 26,
    lineHeight: 32,
    color: colors.ink,
    textAlign: "center",
  },
  body: {
    marginTop: 10,
    fontFamily: fonts.sans,
    fontSize: 13,
    lineHeight: 19,
    color: colors.textMuted,
    textAlign: "center",
  },
  primary: {
    alignSelf: "stretch",
    height: 54,
    marginTop: 26,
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
  pressed: {
    opacity: 0.8,
  },
});
