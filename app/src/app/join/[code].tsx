import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { X } from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { OrganizationAvatar } from "@/components/layout/organization-avatar";
import { colors, fonts } from "@/constants/theme";
import { useAuth } from "@/context/auth";
import { useOrganization, type Organization } from "@/context/organization";
import { ApiError, NetworkError } from "@/lib/api";
import { initials } from "@/lib/utils";

type JoinPreview = {
  organizationId: string;
  name: string;
  logoUrl: string | null;
  primaryColor: string | null;
};

function close() {
  if (router.canGoBack()) router.back();
  else router.replace("/");
}

export default function JoinScreen() {
  const insets = useSafeAreaInsets();
  const { code } = useLocalSearchParams<{ code: string }>();
  const { authRequest } = useAuth();
  const { organizations, reload } = useOrganization();
  const [preview, setPreview] = useState<JoinPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    let current = true;
    authRequest<JoinPreview>(`/join/${encodeURIComponent(code)}`)
      .then((result) => current && setPreview(result))
      .catch((e) => current && setError(errorMessage(e)));
    return () => {
      current = false;
    };
  }, [authRequest, code]);

  const alreadyMember =
    preview !== null && organizations.some((o) => o.id === preview.organizationId);

  const open = (organizationId: string) =>
    router.replace({ pathname: "/organisation/[id]", params: { id: organizationId } });

  const join = async () => {
    if (!preview) return;
    setJoining(true);
    try {
      await authRequest(`/join/${encodeURIComponent(code)}`, { method: "POST" });
      reload();
      open(preview.organizationId);
    } catch (e) {
      setError(errorMessage(e));
      setJoining(false);
    }
  };

  const organization: Organization | null = preview && {
    id: preview.organizationId,
    name: preview.name,
    initials: initials(preview.name),
    color: preview.primaryColor ?? colors.brownDark,
    logoUrl: preview.logoUrl,
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24 }]}>
      <StatusBar style="dark" />

      <Pressable
        onPress={close}
        accessibilityRole="button"
        accessibilityLabel="Luk"
        hitSlop={12}
        style={({ pressed }) => [styles.close, pressed && styles.pressed]}
      >
        <X size={24} color={colors.ink} strokeWidth={2} />
      </Pressable>

      <View style={styles.content}>
        {error ? (
          <>
            <Text style={styles.title}>Linket virker ikke</Text>
            <Text style={styles.text}>{error}</Text>
          </>
        ) : !organization ? (
          <ActivityIndicator color={colors.brownLight} />
        ) : (
          <>
            <OrganizationAvatar organization={organization} size={96} />
            <Text style={styles.eyebrow}>TILMELDING</Text>
            <Text style={styles.title}>{organization.name}</Text>
            <Text style={styles.text}>
              {alreadyMember
                ? `Du er allerede medlem af ${organization.name}.`
                : `Bliv medlem af ${organization.name} på Hittegodscentralen, så kan du se og oprette opslag i organisationen.`}
            </Text>
          </>
        )}
      </View>

      {organization && !error && (
        <Pressable
          onPress={alreadyMember ? () => open(organization.id) : join}
          disabled={joining}
          accessibilityRole="button"
          aria-busy={joining}
          style={({ pressed }) => [styles.button, (pressed || joining) && styles.pressed]}
        >
          {joining ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.buttonText}>
              {alreadyMember ? `Åbn ${organization.name}` : "Tilmeld"}
            </Text>
          )}
        </Pressable>
      )}
    </View>
  );
}

function errorMessage(error: unknown) {
  if (error instanceof NetworkError) {
    return "Kan ikke få forbindelse til serveren. Prøv igen om lidt.";
  }
  if (error instanceof ApiError && error.status === 404) {
    return "Koden findes ikke, eller organisationen har lavet et nyt link. Bed om det nye link.";
  }
  return "Noget gik galt. Prøv igen.";
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: 24,
    backgroundColor: colors.cream,
  },
  close: {
    alignSelf: "flex-end",
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  eyebrow: {
    marginTop: 12,
    fontFamily: fonts.sansBold,
    fontSize: 12,
    letterSpacing: 1.6,
    color: colors.copper,
  },
  title: {
    textAlign: "center",
    fontFamily: fonts.serif,
    fontSize: 30,
    color: colors.ink,
  },
  text: {
    textAlign: "center",
    fontFamily: fonts.sans,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textMuted,
  },
  button: {
    height: 56,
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
