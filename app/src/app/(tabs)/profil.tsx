import { Image } from "expo-image";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ArrowLeft, Building2, ChevronRight } from "lucide-react-native";
import { useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ItemCard } from "@/components/items/item-card";
import { ManageItemSheet } from "@/components/items/manage-item-sheet";
import { EditProfileSheet } from "@/components/profile/edit-profile-sheet";
import { initials } from "@/lib/utils";
import { colors, fonts } from "@/constants/theme";
import { useAuth } from "@/context/auth";
import { ApiError } from "@/lib/api";
import { NETWORK, useOrganization } from "@/context/organization";
import type { Item } from "@/lib/items-api";
import { useItemList } from "@/hooks/use-item-list";
import { useProfile } from "@/hooks/use-profile";

/** Placeholder until the feature is connected to the backend. */
function comingSoon(feature: string) {
  Alert.alert("Kommer snart", `${feature} er ikke klar endnu.`);
}

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace("/profil");
}

export default function AccountScreen() {
  const insets = useSafeAreaInsets();
  const { user, signOut, authRequest } = useAuth();
  // The organizations the user is a member of (the first one is the whole network).
  const memberships = useOrganization().organizations.filter(
    (o) => o.id !== NETWORK.id,
  );
  const { profile, loading, error, reload, updateProfile } = useProfile();
  // "Mine opslag": the user's own active items, 5 at a time.
  const myItems = useItemList({ mine: true }, 5);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const email = user?.email ?? "";

  const handleSaved = (emailChanged: boolean) => {
    setEditing(false);
    if (emailChanged) {
      Alert.alert(
        "Bekræft din nye e-mail",
        "Vi har sendt et link til din nye e-mail. Din e-mail skifter, når du har klikket på det.",
      );
    }
  };
  const name = profile?.fullName?.trim() || email;

  const confirmSignOut = () =>
    Alert.alert("Log ud", "Vil du logge ud af Hittegodscentralen?", [
      { text: "Annuller", style: "cancel" },
      { text: "Log ud", style: "destructive", onPress: signOut },
    ]);

  // "Slet konto": asks first, because it can't be undone. Afterwards the user
  // is logged out and lands on Velkommen.
  const deleteAccount = async () => {
    setDeleting(true);
    try {
      await authRequest("/me", { method: "DELETE" });
      await signOut();
    } catch (e) {
      setDeleting(false);
      Alert.alert(
        "Kontoen blev ikke slettet",
        // 409: the user is the only owner of an organization (the server says which).
        e instanceof ApiError && e.status === 409 ? e.message : "Prøv igen om lidt.",
      );
    }
  };

  const confirmDeleteAccount = () =>
    Alert.alert(
      "Slet konto",
      "Din konto, dine opslag og dine beskeder bliver slettet for altid. Det kan ikke fortrydes.",
      [
        { text: "Annuller", style: "cancel" },
        { text: "Slet konto", style: "destructive", onPress: deleteAccount },
      ],
    );

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />

      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Pressable
          onPress={goBack}
          accessibilityRole="button"
          accessibilityLabel="Tilbage"
          hitSlop={8}
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}
        >
          <ArrowLeft size={22} color={colors.brownLight} strokeWidth={2} />
        </Pressable>
        <Text style={styles.eyebrow}>MIN PROFIL</Text>
        <Text style={styles.title}>Konto og login</Text>
      </View>

      {loading && !profile ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.brownLight} />
        </View>
      ) : error && !profile ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>Kunne ikke hente din profil.</Text>
          <Pressable
            onPress={reload}
            accessibilityRole="button"
            style={({ pressed }) => [styles.retry, pressed && styles.pressed]}
          >
            <Text style={styles.retryText}>Prøv igen</Text>
          </Pressable>
          {/* Always possible to log out, even when the profile can't be loaded. */}
          <Pressable
            onPress={confirmSignOut}
            accessibilityRole="button"
            hitSlop={10}
          >
            <Text style={styles.deleteText}>Log ud</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: insets.bottom + 32 },
          ]}
        >
          <View style={[styles.card, styles.profileCard]}>
            <View style={styles.avatar}>
              {profile?.avatarUrl ? (
                <Image
                  source={{ uri: profile.avatarUrl }}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                />
              ) : (
                <Text style={styles.avatarText}>{initials(name)}</Text>
              )}
            </View>

            <View style={styles.profileText}>
              <Text style={styles.name} numberOfLines={2}>
                {name}
              </Text>
              <Text style={styles.email} numberOfLines={1}>
                {email}
              </Text>
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Personlige oplysninger</Text>
              <Pressable
                onPress={() => setEditing(true)}
                accessibilityRole="button"
                hitSlop={10}
              >
                <Text style={styles.edit}>Rediger</Text>
              </Pressable>
            </View>
            <InfoRow label="Fulde navn" value={profile?.fullName} />
            <InfoRow label="E-mail" value={email} divider />
            <InfoRow label="Telefon" value={profile?.phone} divider />
            <InfoRow
              label="Adgangskode"
              value="••••••••"
              divider
              onEdit={() => comingSoon("Skift adgangskode")}
            />
          </View>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Organisationer</Text>
            <Pressable
              onPress={() => router.push("/organisationer")}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.securityRow,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.securityIcon}>
                <Building2
                  size={18}
                  color={colors.brownLight}
                  strokeWidth={2}
                />
              </View>
              <View style={styles.securityText}>
                <Text style={styles.securityTitle}>Mine organisationer</Text>
                <Text style={styles.securitySubtitle}>
                  {memberships.length === 0
                    ? "Du er ikke medlem af nogen endnu"
                    : `Du er medlem af ${memberships.length} ${memberships.length === 1 ? "organisation" : "organisationer"}`}
                </Text>
              </View>
              <ChevronRight size={18} color={colors.ink} strokeWidth={2} />
            </Pressable>
          </View>

          <Text style={styles.cardTitle}>Mine opslag</Text>
          {myItems.loading ? (
            <ActivityIndicator
              style={styles.myItemsStatus}
              color={colors.brownLight}
            />
          ) : myItems.items.length === 0 ? (
            <Text style={styles.myItemsEmpty}>Du har ingen aktive opslag.</Text>
          ) : (
            <View style={styles.myItems}>
              {myItems.items.map((item) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  onPress={() => router.push(`/genstand/${item.id}`)}
                  onEdit={() => setEditingItem(item)}
                />
              ))}
              {myItems.items.length < myItems.total && (
                <Pressable
                  onPress={myItems.loadMore}
                  disabled={myItems.loadingMore}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.showMore,
                    pressed && styles.pressed,
                  ]}
                >
                  {myItems.loadingMore ? (
                    <ActivityIndicator color={colors.brownLight} />
                  ) : (
                    <Text style={styles.showMoreText}>
                      Vis flere ({myItems.total - myItems.items.length})
                    </Text>
                  )}
                </Pressable>
              )}
            </View>
          )}

          <Pressable
            onPress={confirmSignOut}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.card,
              styles.signOut,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.signOutText}>Log ud</Text>
          </Pressable>

          <Pressable
            onPress={confirmDeleteAccount}
            disabled={deleting}
            accessibilityRole="button"
            aria-busy={deleting}
            hitSlop={10}
            style={({ pressed }) => [styles.delete, pressed && styles.pressed]}
          >
            {deleting ? (
              <ActivityIndicator color={colors.copper} />
            ) : (
              <Text style={styles.deleteText}>Slet konto</Text>
            )}
          </Pressable>
        </ScrollView>
      )}

      <EditProfileSheet
        visible={editing}
        onClose={() => setEditing(false)}
        profile={profile}
        email={email}
        onSave={updateProfile}
        onSaved={handleSaved}
      />

      <ManageItemSheet
        item={editingItem}
        basePath="/me/items"
        onClose={() => setEditingItem(null)}
        // Resolved and deleted items disappear, so fetch the list again.
        onChanged={myItems.reload}
      />
    </View>
  );
}

function InfoRow({
  label,
  value,
  divider = false,
  onEdit,
}: {
  label: string;
  value?: string | null;
  divider?: boolean;
  /** Shows a "Rediger" link on the right, for a row edited on its own. */
  onEdit?: () => void;
}): ReactNode {
  return (
    <View style={[styles.infoRow, divider && styles.divider]}>
      <Text style={styles.infoLabel}>{label}</Text>
      {value ? (
        <Text style={styles.infoValue}>{value}</Text>
      ) : (
        <Text style={styles.infoEmpty}>Ikke tilføjet</Text>
      )}
      {onEdit && (
        <Pressable
          onPress={onEdit}
          accessibilityRole="button"
          accessibilityLabel={`Rediger ${label.toLowerCase()}`}
          hitSlop={10}
        >
          <Text style={styles.edit}>Rediger</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.page,
  },
  header: {
    alignItems: "center",
    paddingBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.cream,
  },
  back: {
    position: "absolute",
    left: 20,
    bottom: 18,
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.chip,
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
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    paddingHorizontal: 24,
  },
  errorText: {
    fontFamily: fonts.sans,
    fontSize: 14,
    color: colors.textMuted,
  },
  retry: {
    height: 44,
    paddingHorizontal: 22,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: colors.brownLight,
  },
  retryText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 14,
    color: colors.white,
  },
  content: {
    padding: 16,
    gap: 14,
  },
  card: {
    padding: 18,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    backgroundColor: colors.brownDark,
  },
  avatarText: {
    fontFamily: fonts.serif,
    fontSize: 24,
    color: colors.white,
  },
  avatarBadge: {
    position: "absolute",
    right: -6,
    bottom: -6,
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 3,
    borderColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.gold,
  },
  profileText: {
    flex: 1,
  },
  name: {
    fontFamily: fonts.serif,
    fontSize: 22,
    color: colors.ink,
  },
  email: {
    marginTop: 4,
    fontFamily: fonts.sans,
    fontSize: 13,
    color: colors.textMuted,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  cardTitle: {
    fontFamily: fonts.sansMedium,
    fontSize: 16,
    color: colors.ink,
  },
  edit: {
    fontFamily: fonts.sansBold,
    fontSize: 12,
    color: colors.brown,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 18,
  },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  infoLabel: {
    width: 116,
    fontFamily: fonts.sans,
    fontSize: 12,
    color: colors.textMuted,
  },
  infoValue: {
    flex: 1,
    fontFamily: fonts.sansBold,
    fontSize: 14,
    color: colors.ink,
  },
  infoEmpty: {
    flex: 1,
    fontFamily: fonts.sans,
    fontSize: 14,
    color: colors.textMuted,
  },
  securityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginTop: 16,
  },
  securityIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FBEFD3",
  },
  securityText: {
    flex: 1,
  },
  securityTitle: {
    fontFamily: fonts.sansBold,
    fontSize: 14,
    color: colors.ink,
  },
  securitySubtitle: {
    marginTop: 3,
    fontFamily: fonts.sans,
    fontSize: 11,
    color: colors.textMuted,
  },
  signOut: {
    alignItems: "center",
    paddingVertical: 17,
    backgroundColor: colors.white,
  },
  signOutText: {
    fontFamily: fonts.sansBold,
    fontSize: 14,
    color: colors.ink,
  },
  delete: {
    alignSelf: "center",
    marginTop: 8,
    paddingVertical: 4,
  },
  deleteText: {
    fontFamily: fonts.sansBold,
    fontSize: 13,
    color: colors.copper,
  },
  pressed: {
    opacity: 0.75,
  },
  myItems: {
    gap: 10,
    marginTop: 14,
  },
  myItemsStatus: {
    marginTop: 16,
  },
  myItemsEmpty: {
    marginTop: 10,
    fontFamily: fonts.sans,
    fontSize: 13,
    color: colors.textMuted,
  },
  showMore: {
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  showMoreText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 13,
    color: colors.ink,
  },
});
