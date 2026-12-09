import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ArrowLeft, UserPlus } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ItemCard } from "@/components/items/item-card";
import { OrganizationAvatar } from "@/components/layout/organization-avatar";
import { AppearanceTab } from "@/components/organization/appearance-tab";
import { InviteMemberSheet } from "@/components/organization/invite-member-sheet";
import { JoinLinkCard } from "@/components/organization/join-link-card";
import { ManageItemSheet } from "@/components/items/manage-item-sheet";
import { colors, fonts } from "@/constants/theme";
import { useAuth } from "@/context/auth";
import {
  canCustomize,
  ROLE_LABELS,
  useOrganization,
  type Organization,
  type Role,
} from "@/context/organization";
import type { Item } from "@/lib/items-api";
import { brandFrom } from "@/hooks/use-brand";
import { useItemList } from "@/hooks/use-item-list";
import type { PendingInvitation } from "@/lib/invitations-api";
import { initials } from "@/lib/utils";

type Tab = "overblik" | "genstande" | "medlemmer" | "udseende";

export default function OrganizationScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id: string; tab?: Tab }>();
  const { organizations } = useOrganization();
  const organization = organizations.find((o) => o.id === params.id);
  const [tab, setTab] = useState<Tab>(params.tab ?? "overblik");

  if (!organization) {
    return (
      <View style={[styles.screen, styles.center]}>
        <Text style={styles.muted}>
          Organisationen findes ikke, eller du er ikke medlem.
        </Text>
      </View>
    );
  }

  const isAdmin = canCustomize(organization);
  const brand = brandFrom(
    organization.primaryColor ?? null,
    organization.secondaryColor ?? null,
  );
  const tabs: { value: Tab; label: string }[] = [
    { value: "overblik", label: "Overblik" },
    { value: "genstande", label: "Genstande" },

    ...(isAdmin
      ? [
          { value: "medlemmer" as const, label: "Medlemmer" },
          { value: "udseende" as const, label: "Udseende" },
        ]
      : []),
  ];

  const shownTab = tabs.some((t) => t.value === tab) ? tab : "overblik";

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />

      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={styles.headerRow}>
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Tilbage"
            hitSlop={10}
            style={({ pressed }) => pressed && styles.pressed}
          >
            <ArrowLeft size={24} color={colors.ink} strokeWidth={2} />
          </Pressable>
          <OrganizationAvatar organization={organization} size={56} />
          <View style={styles.headerText}>
            <Text style={styles.name} numberOfLines={2}>
              {organization.name}
            </Text>
            {organization.role && (
              <View style={[styles.roleBadge, { backgroundColor: brand.tint }]}>
                <Text style={styles.roleText}>
                  {ROLE_LABELS[organization.role]}
                </Text>
              </View>
            )}
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          role="tablist"
          style={styles.tabs}
        >
          {tabs.map(({ value, label }) => {
            const selected = shownTab === value;
            return (
              <Pressable
                key={value}
                onPress={() => setTab(value)}
                role="tab"
                aria-selected={selected}
                style={[
                  styles.tab,
                  selected && { borderBottomColor: brand.primary },
                ]}
              >
                <Text
                  style={[styles.tabText, selected && styles.tabTextSelected]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {shownTab === "overblik" && <OverviewTab organization={organization} />}
      {shownTab === "genstande" && <ItemsTab organization={organization} />}
      {shownTab === "medlemmer" && <MembersTab organization={organization} />}
      {shownTab === "udseende" && <AppearanceTab organization={organization} />}
    </View>
  );
}

function OverviewTab({ organization }: { organization: Organization }) {
  const { setCurrentId } = useOrganization();
  const rows = [
    { label: "Beskrivelse", value: organization.description },
    { label: "E-mail", value: organization.email },
    { label: "Telefon", value: organization.phone },
    { label: "Afhentning", value: organization.pickupInfo },
  ];

  const showFrontPage = () => {
    setCurrentId(organization.id);
    router.dismissTo("/");
  };

  return (
    <ScrollView contentContainerStyle={styles.tabContent}>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Organisationens information</Text>
        {rows.map((row, i) => (
          <View
            key={row.label}
            style={[styles.infoRow, i > 0 && styles.divider]}
          >
            <Text style={styles.infoLabel}>{row.label}</Text>
            <Text style={row.value ? styles.infoValue : styles.infoEmpty}>
              {row.value || "Ikke angivet"}
            </Text>
          </View>
        ))}
      </View>

      <Pressable
        onPress={showFrontPage}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.card,
          styles.action,
          pressed && styles.pressed,
        ]}
      >
        <Text style={styles.actionText}>Vis {organization.name}s forside</Text>
      </Pressable>
    </ScrollView>
  );
}

function ItemsTab({ organization }: { organization: Organization }) {
  const { items, loading, loadingMore, error, loadMore, reload } = useItemList(
    { organization: organization.id },
    10,
  );
  const [editing, setEditing] = useState<Item | null>(null);

  const canEdit = canCustomize(organization);
  const isOwnItem = (item: Item) => item.organizationId === organization.id;

  return (
    <>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.tabContent}
        renderItem={({ item }) => (
          <ItemCard
            item={item}
            onPress={() => router.push(`/genstand/${item.id}`)}
            onEdit={canEdit ? () => setEditing(item) : undefined}
          />
        )}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        ListFooterComponent={
          loadingMore ? (
            <ActivityIndicator
              style={styles.status}
              color={colors.brownLight}
            />
          ) : undefined
        }
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator
              style={styles.status}
              color={colors.brownLight}
            />
          ) : error ? (
            <Pressable
              onPress={reload}
              accessibilityRole="button"
              style={styles.status}
            >
              <Text style={styles.muted}>
                Kunne ikke hente genstande. Tryk for at prøve igen.
              </Text>
            </Pressable>
          ) : (
            <Text style={[styles.status, styles.muted]}>
              Der er ingen genstande inden for {organization.name}s område
              endnu.
            </Text>
          )
        }
      />
      <ManageItemSheet
        item={editing}
        basePath={`/organizations/${organization.id}/items`}
        hideOnlyFrom={
          editing && !isOwnItem(editing) ? organization.name : undefined
        }
        onClose={() => setEditing(null)}
        onChanged={reload}
      />
    </>
  );
}

type Member = {
  userId: string;
  fullName: string | null;
  avatarUrl: string | null;
  role: Role;
  joinedAt: string;
};

function MembersTab({ organization }: { organization: Organization }) {
  const { authRequest } = useAuth();
  const [members, setMembers] = useState<Member[] | null>(null);
  const [pending, setPending] = useState<PendingInvitation[]>([]);
  const [error, setError] = useState(false);
  const [inviting, setInviting] = useState(false);

  const loadPending = useCallback(() => {
    authRequest<PendingInvitation[]>(
      `/organizations/${organization.id}/invitations`,
    )
      .then(setPending)
      .catch(() => {});
  }, [authRequest, organization.id]);

  useEffect(() => {
    let current = true;
    authRequest<Member[]>(`/organizations/${organization.id}/members`)
      .then((result) => current && setMembers(result))
      .catch(() => current && setError(true));
    loadPending();
    return () => {
      current = false;
    };
  }, [authRequest, organization.id, loadPending]);

  const invited = (email: string) => {
    setInviting(false);
    loadPending();
    Alert.alert("Invitation sendt", `${email} kan nu se invitationen i appen.`);
  };

  const cancel = (invitation: PendingInvitation) =>
    Alert.alert(
      "Annuller invitation",
      `Vil du annullere invitationen til ${invitation.email}?`,
      [
        { text: "Behold", style: "cancel" },
        {
          text: "Annuller invitation",
          style: "destructive",
          onPress: async () => {
            try {
              await authRequest(
                `/organizations/${organization.id}/invitations/${invitation.id}`,
                { method: "DELETE" },
              );
            } catch {
              Alert.alert("Det lykkedes ikke", "Prøv igen om lidt.");
            }
            loadPending();
          },
        },
      ],
    );

  return (
    <>
      <FlatList
        data={members ?? []}
        keyExtractor={(member) => member.userId}
        contentContainerStyle={styles.tabContent}
        ListHeaderComponent={
          <View style={styles.membersHeader}>
            <Pressable
              onPress={() => setInviting(true)}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.card,
                styles.action,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.actionRow}>
                <UserPlus size={18} color={colors.ink} strokeWidth={2} />
                <Text style={styles.actionText}>Inviter medlem</Text>
              </View>
            </Pressable>

            <JoinLinkCard organization={organization} />

            {pending.length > 0 && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Afventer svar</Text>
                {pending.map((invitation, i) => (
                  <View
                    key={invitation.id}
                    style={[styles.pendingRow, i > 0 && styles.divider]}
                  >
                    <View style={styles.headerText}>
                      <Text style={styles.memberName} numberOfLines={1}>
                        {invitation.email}
                      </Text>
                      <Text style={styles.muted}>
                        Inviteret{" "}
                        {new Date(invitation.createdAt).toLocaleDateString(
                          "da-DK",
                        )}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => cancel(invitation)}
                      accessibilityRole="button"
                      accessibilityLabel={`Annuller invitationen til ${invitation.email}`}
                      hitSlop={10}
                    >
                      <Text style={styles.cancelText}>Annuller</Text>
                    </Pressable>
                  </View>
                ))}
              </View>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <View style={[styles.card, styles.memberRow]}>
            <View
              style={[
                styles.memberAvatar,
                { backgroundColor: organization.color },
              ]}
            >
              <Text style={styles.memberInitials}>
                {initials(item.fullName ?? "?")}
              </Text>
            </View>
            <View style={styles.headerText}>
              <Text style={styles.memberName}>
                {item.fullName || "Uden navn"}
              </Text>
              <Text style={styles.muted}>
                Medlem siden{" "}
                {new Date(item.joinedAt).toLocaleDateString("da-DK")}
              </Text>
            </View>
            <Text style={styles.memberRole}>{ROLE_LABELS[item.role]}</Text>
          </View>
        )}
        ListEmptyComponent={
          error ? (
            <Text style={[styles.status, styles.muted]}>
              Kunne ikke hente medlemmerne.
            </Text>
          ) : (
            <ActivityIndicator
              style={styles.status}
              color={colors.brownLight}
            />
          )
        }
      />
      <InviteMemberSheet
        organization={organization}
        visible={inviting}
        onClose={() => setInviting(false)}
        onInvited={invited}
      />
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.page,
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  header: {
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.cream,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  headerText: {
    flex: 1,
  },
  name: {
    fontFamily: fonts.serif,
    fontSize: 26,
    color: colors.ink,
  },
  roleBadge: {
    alignSelf: "flex-start",
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  roleText: {
    fontFamily: fonts.sansBold,
    fontSize: 12,
    color: colors.ink,
  },
  tabs: {
    flexGrow: 0,
    marginTop: 18,
  },
  tab: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  tabText: {
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    color: colors.textMuted,
  },
  tabTextSelected: {
    fontFamily: fonts.sansSemiBold,
    color: colors.ink,
  },
  tabContent: {
    padding: 16,
    gap: 10,
  },
  card: {
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  cardTitle: {
    marginBottom: 4,
    fontFamily: fonts.sansMedium,
    fontSize: 16,
    color: colors.ink,
  },
  infoRow: {
    paddingVertical: 14,
  },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  infoLabel: {
    fontFamily: fonts.sans,
    fontSize: 12,
    color: colors.textMuted,
  },
  infoValue: {
    marginTop: 4,
    fontFamily: fonts.sansSemiBold,
    fontSize: 14,
    lineHeight: 20,
    color: colors.ink,
  },
  infoEmpty: {
    marginTop: 4,
    fontFamily: fonts.sans,
    fontSize: 14,
    color: colors.textMuted,
  },
  action: {
    alignItems: "center",
    paddingVertical: 16,
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  actionText: {
    fontFamily: fonts.sansBold,
    fontSize: 14,
    color: colors.ink,
  },
  membersHeader: {
    gap: 10,
  },
  pendingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
  },
  cancelText: {
    fontFamily: fonts.sansBold,
    fontSize: 12,
    color: colors.copper,
  },
  memberRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
  },
  memberAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
  memberInitials: {
    fontFamily: fonts.sansBold,
    fontSize: 13,
    color: colors.white,
  },
  memberName: {
    fontFamily: fonts.sansBold,
    fontSize: 14,
    color: colors.ink,
  },
  memberRole: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 12,
    color: colors.textMuted,
  },
  status: {
    marginTop: 24,
    alignItems: "center",
  },
  muted: {
    fontFamily: fonts.sans,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textMuted,
  },
  pressed: {
    opacity: 0.7,
  },
});
