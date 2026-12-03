import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";

import { SearchField } from "@/components/ui/search-field";
import { colors, fonts } from "@/constants/theme";
import { useConversations } from "@/hooks/use-conversations";
import { avatarColor, listDate, type ConversationSummary } from "@/lib/messages-api";
import { initials } from "@/lib/utils";

/** "Beskeder": the user's conversations, newest message first. */
export default function MessagesScreen() {
  const { conversations, loading, error } = useConversations();
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const shown = (conversations ?? []).filter(
    (c) => !q || c.otherName.toLowerCase().includes(q) || c.itemTitle.toLowerCase().includes(q),
  );
  // Conversations with something unread ("1 ny").
  const newCount = (conversations ?? []).filter((c) => c.unread > 0).length;

  const header = (
    <View style={styles.header}>
      <Text style={styles.eyebrow}>DIN INDBAKKE</Text>
      <View style={styles.titleRow}>
        <Text style={styles.title}>Beskeder</Text>
        {newCount > 0 && (
          <View style={styles.newBadge}>
            <Text style={styles.newBadgeText}>{newCount} ny</Text>
          </View>
        )}
      </View>
      <View style={styles.search}>
        <SearchField value={query} onChangeText={setQuery} placeholder="Søg i samtaler" />
      </View>
    </View>
  );

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      data={shown}
      keyExtractor={(c) => c.id}
      ListHeaderComponent={header}
      // All rows sit in one white card, as in the design.
      renderItem={({ item, index }) => (
        <ConversationRow
          conversation={item}
          first={index === 0}
          last={index === shown.length - 1}
        />
      )}
      ListEmptyComponent={
        loading ? (
          <ActivityIndicator style={styles.status} color={colors.brownLight} />
        ) : (
          <Text style={styles.empty}>
            {error
              ? "Kunne ikke hente dine beskeder."
              : q
                ? "Ingen samtaler matcher din søgning."
                : "Du har ingen beskeder endnu. Skriv til nogen fra et opslag."}
          </Text>
        )
      }
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    />
  );
}

function ConversationRow({
  conversation: c,
  first,
  last,
}: {
  conversation: ConversationSummary;
  first: boolean;
  last: boolean;
}) {
  // An ended conversation (the item is resolved or removed) says so instead.
  const ended = c.itemStatus !== "active";
  const typeLabel = ended ? "Afsluttet" : c.itemType === "found" ? "Fundet" : "Tabt";
  const preview = c.lastBody ? `${c.lastFromMe ? "Dig: " : ""}${c.lastBody}` : "Ingen beskeder endnu";

  return (
    <Pressable
      onPress={() => router.push({ pathname: "/besked/[id]", params: { id: c.id } })}
      accessibilityRole="button"
      accessibilityLabel={`Samtale med ${c.otherName} om ${c.itemTitle}${c.unread > 0 ? ", ulæst" : ""}`}
      style={({ pressed }) => [
        styles.row,
        first && styles.rowFirst,
        last && styles.rowLast,
        !first && styles.rowDivider,
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.avatar, { backgroundColor: avatarColor(c.otherName) }]}>
        <Text style={styles.avatarText}>{initials(c.otherName)}</Text>
      </View>

      <View style={styles.rowText}>
        <View style={styles.rowTop}>
          <Text style={styles.name} numberOfLines={1}>
            {c.otherName}
          </Text>
          <Text style={styles.date}>{listDate(c.lastMessageAt)}</Text>
        </View>
        <Text style={[styles.item, ended && styles.itemEnded]} numberOfLines={1}>
          {typeLabel} · {c.itemTitle}
        </Text>
        <View style={styles.rowBottom}>
          <Text style={[styles.preview, c.unread > 0 && styles.previewUnread]} numberOfLines={1}>
            {preview}
          </Text>
          {c.unread > 0 && <View style={styles.unreadDot} />}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.page,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 20,
    // Leave room for the raised camera button in the tab bar.
    paddingBottom: 56,
  },
  header: {
    marginBottom: 20,
  },
  eyebrow: {
    fontFamily: fonts.sansBold,
    fontSize: 12,
    letterSpacing: 1.6,
    color: colors.copper,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
  },
  title: {
    fontFamily: fonts.serif,
    fontSize: 40,
    color: colors.ink,
  },
  newBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "#F6DFD6",
  },
  newBadgeText: {
    fontFamily: fonts.sansBold,
    fontSize: 12,
    color: colors.copper,
  },
  search: {
    marginTop: 18,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  rowFirst: {
    borderTopWidth: 1,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
  },
  rowLast: {
    borderBottomWidth: 1,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
  },
  rowDivider: {
    borderTopWidth: 1,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontFamily: fonts.sansBold,
    fontSize: 18,
    color: colors.white,
  },
  rowText: {
    flex: 1,
  },
  rowTop: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 8,
  },
  name: {
    flex: 1,
    fontFamily: fonts.serifBold,
    fontSize: 17,
    color: colors.ink,
  },
  date: {
    fontFamily: fonts.sans,
    fontSize: 11,
    color: colors.textMuted,
  },
  item: {
    marginTop: 4,
    fontFamily: fonts.sansSemiBold,
    fontSize: 12,
    color: colors.copper,
  },
  itemEnded: {
    color: colors.textMuted,
  },
  rowBottom: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 4,
  },
  preview: {
    flex: 1,
    fontFamily: fonts.sans,
    fontSize: 12,
    color: colors.textMuted,
  },
  previewUnread: {
    fontFamily: fonts.sansSemiBold,
    color: colors.ink,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.copper,
  },
  status: {
    marginTop: 24,
  },
  empty: {
    marginTop: 24,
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
