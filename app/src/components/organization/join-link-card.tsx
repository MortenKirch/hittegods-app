import { Link2, Share2 } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { colors, fonts } from "@/constants/theme";
import { useAuth } from "@/context/auth";
import type { Organization } from "@/context/organization";

type JoinLink = {
  code: string;
  url: string;
};

export function JoinLinkCard({ organization }: { organization: Organization }) {
  const { authRequest } = useAuth();
  const [link, setLink] = useState<JoinLink | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);

  const path = `/organizations/${organization.id}/join-link`;

  const load = useCallback(() => {
    authRequest<JoinLink | undefined>(path)
      .then((result) => setLink(result ?? null))
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, [authRequest, path]);

  useEffect(load, [load]);

  const create = async () => {
    setBusy(true);
    try {
      setLink(await authRequest<JoinLink>(path, { method: "POST" }));
    } catch {
      Alert.alert("Det lykkedes ikke", "Prøv igen om lidt.");
    }
    setBusy(false);
  };

  const share = (current: JoinLink) =>
    Share.share({
      message: `Bliv medlem af ${organization.name} på Hittegodscentralen: ${current.url}\n\nHar du ikke appen endnu, så hent den, opret dig, og skriv koden ${current.code} under "Mine organisationer".`,
    });

  const renew = () =>
    Alert.alert(
      "Lav et nyt link",
      "Det nuværende link og den nuværende kode holder op med at virke. Dem, der allerede er medlemmer, forbliver medlemmer.",
      [
        { text: "Annuller", style: "cancel" },
        { text: "Lav nyt link", style: "destructive", onPress: create },
      ],
    );

  const turnOff = () =>
    Alert.alert(
      "Slå linket fra",
      "Linket og koden holder op med at virke. Dem, der allerede er medlemmer, forbliver medlemmer.",
      [
        { text: "Annuller", style: "cancel" },
        {
          text: "Slå fra",
          style: "destructive",
          onPress: async () => {
            try {
              await authRequest(path, { method: "DELETE" });
              setLink(null);
            } catch {
              Alert.alert("Det lykkedes ikke", "Prøv igen om lidt.");
            }
          },
        },
      ],
    );

  if (!loaded) return null;

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Tilmeldingslink</Text>
      <Text style={styles.text}>
        Send linket ud, fx på mail. Alle, der bruger det, bliver medlemmer med
        det samme.
      </Text>

      {link ? (
        <>
          <View style={styles.linkBox}>
            <Link2 size={16} color={colors.textMuted} strokeWidth={2} />
            <Text style={styles.url} numberOfLines={1} selectable>
              {link.url}
            </Text>
          </View>
          <Text style={styles.codeLabel}>
            Kode: <Text style={styles.code}>{link.code}</Text>
          </Text>

          <Pressable
            onPress={() => share(link)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
          >
            <Share2 size={18} color={colors.white} strokeWidth={2} />
            <Text style={styles.primaryText}>Del eller kopiér link</Text>
          </Pressable>

          <View style={styles.secondaryRow}>
            <Pressable
              onPress={renew}
              disabled={busy}
              accessibilityRole="button"
              hitSlop={8}
            >
              {busy ? (
                <ActivityIndicator color={colors.copper} />
              ) : (
                <Text style={styles.secondaryText}>Lav nyt link</Text>
              )}
            </Pressable>
            <Pressable onPress={turnOff} accessibilityRole="button" hitSlop={8}>
              <Text style={styles.secondaryText}>Slå fra</Text>
            </Pressable>
          </View>
        </>
      ) : (
        <Pressable
          onPress={create}
          disabled={busy}
          accessibilityRole="button"
          style={({ pressed }) => [styles.primary, (pressed || busy) && styles.pressed]}
        >
          {busy ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.primaryText}>Lav tilmeldingslink</Text>
          )}
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  title: {
    fontFamily: fonts.sansMedium,
    fontSize: 16,
    color: colors.ink,
  },
  text: {
    marginTop: 6,
    fontFamily: fonts.sans,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textMuted,
  },
  linkBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 14,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: colors.chip,
  },
  url: {
    flex: 1,
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    color: colors.ink,
  },
  codeLabel: {
    marginTop: 10,
    fontFamily: fonts.sans,
    fontSize: 13,
    color: colors.textMuted,
  },
  code: {
    fontFamily: fonts.sansBold,
    letterSpacing: 1.2,
    color: colors.ink,
  },
  primary: {
    flexDirection: "row",
    gap: 8,
    height: 48,
    marginTop: 14,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: colors.brownLight,
  },
  primaryText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 14,
    color: colors.white,
  },
  secondaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 14,
  },
  secondaryText: {
    fontFamily: fonts.sansBold,
    fontSize: 12,
    color: colors.copper,
  },
  pressed: {
    opacity: 0.8,
  },
});
