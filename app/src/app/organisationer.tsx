import { Image } from "expo-image";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ArrowLeft, KeyRound } from "lucide-react-native";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { OrganizationAvatar } from "@/components/layout/organization-avatar";
import { JoinCodeSheet } from "@/components/organization/join-code-sheet";
import { colors, fonts } from "@/constants/theme";
import { useNotifications } from "@/context/notifications";
import {
  canCustomize,
  NETWORK,
  ROLE_LABELS,
  useOrganization,
  type Organization,
} from "@/context/organization";
import { ApiError } from "@/lib/api";
import type { MyInvitation } from "@/lib/invitations-api";
import { initials } from "@/lib/utils";

export default function OrganizationsScreen() {
  const insets = useSafeAreaInsets();
  const memberships = useOrganization().organizations.filter(
    (o) => o.id !== NETWORK.id,
  );
  const { invitations } = useNotifications();
  const [enteringCode, setEnteringCode] = useState(false);

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />

      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Tilbage"
          hitSlop={8}
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}
        >
          <ArrowLeft size={22} color={colors.brownLight} strokeWidth={2} />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.eyebrow}>ORGANISATIONER</Text>
          <Text style={styles.title}>Dine organisationer</Text>
        </View>

        <View style={styles.backSpacer} />
      </View>

      <FlatList
        data={memberships}
        keyExtractor={(org) => org.id}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: insets.bottom + 24 },
        ]}
        renderItem={({ item }) => <OrganizationRow organization={item} />}
        ListHeaderComponent={
          <View style={styles.invitations}>
            <Pressable
              onPress={() => setEnteringCode(true)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.card, styles.codeButton, pressed && styles.pressed]}
            >
              <KeyRound size={18} color={colors.ink} strokeWidth={2} />
              <Text style={styles.codeButtonText}>Tilmeld med kode</Text>
            </Pressable>

            {invitations.length > 0 && (
              <>
                <Text style={styles.sectionTitle}>Invitationer</Text>
                {invitations.map((invitation) => (
                  <InvitationCard key={invitation.id} invitation={invitation} />
                ))}
                {memberships.length > 0 && (
                  <Text style={styles.sectionTitle}>Dine organisationer</Text>
                )}
              </>
            )}
          </View>
        }
        ListEmptyComponent={
          invitations.length > 0 ? undefined : (
            <Text style={styles.empty}>
              Du er ikke medlem af nogen organisationer endnu. Når en
              organisation inviterer dig, kan du se invitationen her. Har du
              fået en kode, så tryk på &quot;Tilmeld med kode&quot;.
            </Text>
          )
        }
      />

      <JoinCodeSheet visible={enteringCode} onClose={() => setEnteringCode(false)} />
    </View>
  );
}

/** An invitation the user can accept or decline. */
function InvitationCard({ invitation }: { invitation: MyInvitation }) {
  const { answerInvitation } = useNotifications();
  const [busy, setBusy] = useState<"accept" | "decline" | null>(null);

  const answer = async (accept: boolean) => {
    setBusy(accept ? "accept" : "decline");
    try {
      await answerInvitation(invitation.id, accept);
    } catch (e) {
      setBusy(null);
      Alert.alert(
        "Det lykkedes ikke",
        // 404: cancelled, expired or already answered.
        e instanceof ApiError && e.status === 404
          ? "Invitationen findes ikke længere."
          : "Prøv igen om lidt.",
      );
    }
  };

  // The avatar shows the logo, or the initials on the organization's color.
  const organization: Organization = {
    id: invitation.organizationId,
    name: invitation.organizationName,
    initials: initials(invitation.organizationName),
    color: invitation.primaryColor ?? colors.brownDark,
    logoUrl: invitation.logoUrl,
  };

  return (
    <View style={[styles.card, styles.invitationCard]}>
      <View style={styles.invitationTop}>
        <OrganizationAvatar organization={organization} size={52} />
        <View style={styles.cardText}>
          <Text style={styles.name} numberOfLines={1}>
            {invitation.organizationName}
          </Text>
          <Text style={styles.meta} numberOfLines={2}>
            {invitation.invitedByName
              ? `${invitation.invitedByName} har inviteret dig som medlem`
              : "Du er inviteret som medlem"}
          </Text>
        </View>
      </View>

      <View style={styles.invitationButtons}>
        <Pressable
          onPress={() => answer(false)}
          disabled={busy !== null}
          accessibilityRole="button"
          accessibilityLabel={`Afvis invitationen fra ${invitation.organizationName}`}
          style={({ pressed }) => [
            styles.button,
            styles.invitationButton,
            pressed && styles.pressed,
          ]}
        >
          {busy === "decline" ? (
            <ActivityIndicator color={colors.ink} />
          ) : (
            <Text style={styles.buttonText}>Afvis</Text>
          )}
        </Pressable>
        <Pressable
          onPress={() => answer(true)}
          disabled={busy !== null}
          accessibilityRole="button"
          accessibilityLabel={`Accepter invitationen fra ${invitation.organizationName}`}
          style={({ pressed }) => [
            styles.button,
            styles.invitationButton,
            styles.acceptButton,
            pressed && styles.pressed,
          ]}
        >
          {busy === "accept" ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={[styles.buttonText, styles.acceptText]}>Accepter</Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

function OrganizationRow({ organization }: { organization: Organization }) {
  const open = () =>
    router.push({
      pathname: "/organisation/[id]",
      params: { id: organization.id },
    });
  const picture = organization.coverImageUrl ?? organization.logoUrl;

  return (
    <Pressable
      onPress={open}
      accessibilityRole="button"
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={[styles.thumbnail, { backgroundColor: organization.color }]}>
        {picture ? (
          <Image
            source={{ uri: picture }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
          />
        ) : (
          <Text style={styles.thumbnailText}>{organization.initials}</Text>
        )}
      </View>

      <View style={styles.cardText}>
        <Text style={styles.name} numberOfLines={1}>
          {organization.name}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {[
            organization.role && ROLE_LABELS[organization.role],
            organization.description,
          ]
            .filter(Boolean)
            .join(" · ")}
        </Text>
      </View>

      <View style={styles.button}>
        <Text style={styles.buttonText}>
          {canCustomize(organization) ? "Rediger" : "Se"}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.page,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.cream,
  },
  back: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.chip,
  },
  backSpacer: {
    width: 46,
  },
  headerText: {
    flex: 1,
    alignItems: "center",
  },
  eyebrow: {
    fontFamily: fonts.sansBold,
    fontSize: 11,
    letterSpacing: 1.6,
    color: colors.copper,
  },
  title: {
    marginTop: 6,
    fontFamily: fonts.serif,
    fontSize: 24,
    color: colors.ink,
  },
  list: {
    padding: 16,
    gap: 10,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    boxShadow: "0 2px 8px rgba(54, 35, 27, 0.06)",
  },
  thumbnail: {
    width: 68,
    height: 68,
    borderRadius: 12,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  thumbnailText: {
    fontFamily: fonts.sansBold,
    fontSize: 20,
    color: colors.white,
  },
  cardText: {
    flex: 1,
  },
  name: {
    fontFamily: fonts.sansBold,
    fontSize: 15,
    color: colors.ink,
  },
  meta: {
    marginTop: 4,
    fontFamily: fonts.sans,
    fontSize: 12,
    color: colors.textMuted,
  },
  button: {
    height: 44,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    backgroundColor: colors.chip,
  },
  buttonText: {
    fontFamily: fonts.sansBold,
    fontSize: 13,
    color: colors.ink,
  },
  codeButton: {
    justifyContent: "center",
    gap: 8,
  },
  codeButtonText: {
    fontFamily: fonts.sansBold,
    fontSize: 14,
    color: colors.ink,
  },
  invitations: {
    gap: 10,
    marginBottom: 10,
  },
  sectionTitle: {
    marginTop: 4,
    fontFamily: fonts.sansMedium,
    fontSize: 16,
    color: colors.ink,
  },
  invitationCard: {
    flexDirection: "column",
    alignItems: "stretch",
  },
  invitationTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  invitationButtons: {
    flexDirection: "row",
    gap: 10,
  },
  invitationButton: {
    flex: 1,
  },
  acceptButton: {
    backgroundColor: colors.brownLight,
  },
  acceptText: {
    color: colors.white,
  },
  empty: {
    marginTop: 24,
    paddingHorizontal: 16,
    textAlign: "center",
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
  },
  pressed: {
    opacity: 0.8,
  },
});
