import { router } from "expo-router";
import {
  Bell,
  ChevronRight,
  Building2,
  LayoutGrid,
  MessageSquareText,
  Trash2,
  type LucideIcon,
} from "lucide-react-native";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { PopupSheet } from "@/components/ui/popup-sheet";
import { colors, fonts } from "@/constants/theme";
import { useConversationsContext } from "@/context/conversations";
import {
  useNotifications,
  type SavedNotification,
} from "@/context/notifications";
import type { MyInvitation } from "@/lib/invitations-api";
import { timeAgo, type ConversationSummary } from "@/lib/messages-api";

type Props = {
  visible: boolean;
  onClose: () => void;
};

type Entry = {
  key: string;
  time: string;
  title: string;
  body: string;
  Icon: LucideIcon;
  tone: { background: string; icon: string };

  onPress?: () => void;
};

const TONES = {
  orange: { background: "#F6DFD6", icon: colors.copper },
  green: { background: "#E3EEE0", icon: colors.green },
  grey: { background: colors.chip, icon: colors.textMuted },
};

function fromConversation(c: ConversationSummary, open: () => void): Entry {
  return {
    key: `conversation-${c.id}`,
    time: c.lastMessageAt ?? "",
    title: c.iOwnItem
      ? c.itemType === "lost"
        ? "Jeg tror, jeg har fundet din ting"
        : "Jeg tror, det er min genstand"
      : "Ny besked",
    body: c.iOwnItem
      ? `En bruger har skrevet til dig om "${c.itemTitle}".`
      : `Du har modtaget en ny besked om "${c.itemTitle}".`,
    Icon: MessageSquareText,

    tone: c.iOwnItem ? TONES.orange : TONES.green,
    onPress: open,
  };
}

function fromSaved(n: SavedNotification): Entry {
  const resolved = n.type === "item_resolved";
  return {
    key: `saved-${n.id}`,
    time: n.createdAt,
    title: n.title,
    body: n.body,
    Icon: resolved ? LayoutGrid : Trash2,
    tone: resolved ? TONES.green : TONES.grey,
  };
}

function fromInvitation(i: MyInvitation, open: () => void): Entry {
  return {
    key: `invitation-${i.id}`,
    time: i.createdAt,
    title: `Invitation fra ${i.organizationName}`,
    body: i.invitedByName
      ? `${i.invitedByName} har inviteret dig. Tryk for at svare.`
      : "Du er inviteret som medlem. Tryk for at svare.",
    Icon: Building2,
    tone: TONES.orange,
    onPress: open,
  };
}

export function NotificationsSheet({ visible, onClose }: Props) {
  const { unreadConversations } = useConversationsContext();
  const { notifications, invitations, markAllRead } = useNotifications();

  const close = () => {
    if (notifications.length > 0) markAllRead();
    onClose();
  };

  const entries = [
    ...unreadConversations.map((c) =>
      fromConversation(c, () => {
        close();
        router.push({ pathname: "/besked/[id]", params: { id: c.id } });
      }),
    ),
    // Answered on "Mine organisationer", where the invitations are listed.
    ...invitations.map((i) =>
      fromInvitation(i, () => {
        close();
        router.push("/organisationer");
      }),
    ),
    ...notifications.map(fromSaved),
  ].sort((a, b) => b.time.localeCompare(a.time));

  return (
    <PopupSheet visible={visible} onClose={close} reversed style={styles.sheet}>
      <Text style={styles.eyebrow}>Aktivitet</Text>
      <Text style={styles.title}>Notifikationer</Text>

      {entries.length === 0 ? (
        <View style={styles.empty}>
          <View style={[styles.icon, styles.emptyIcon]}>
            <Bell size={20} color={colors.textMuted} strokeWidth={1.75} />
          </View>
          <View style={styles.rowText}>
            <Text style={styles.emptyTitle}>Du er helt opdateret</Text>
            <Text style={styles.body}>
              Du får ingen nye notifikationer lige nu.
            </Text>
          </View>
        </View>
      ) : (
        <ScrollView style={styles.list} bounces={false}>
          {entries.map((entry, i) => (
            <Pressable
              key={entry.key}
              onPress={entry.onPress}
              disabled={!entry.onPress}
              accessibilityRole={entry.onPress ? "button" : undefined}
              style={({ pressed }) => [
                styles.row,
                i > 0 && styles.divider,
                pressed && styles.pressed,
              ]}
            >
              <View
                style={[
                  styles.icon,
                  { backgroundColor: entry.tone.background },
                ]}
              >
                <entry.Icon
                  size={20}
                  color={entry.tone.icon}
                  strokeWidth={1.75}
                />
              </View>
              <View style={styles.rowText}>
                <Text style={styles.time}>{timeAgo(entry.time)}</Text>
                <Text style={styles.rowTitle} numberOfLines={1}>
                  {entry.title}
                </Text>
                <Text style={styles.body} numberOfLines={2}>
                  {entry.body}
                </Text>
              </View>
              {entry.onPress && (
                <ChevronRight size={20} color={colors.ink} strokeWidth={2} />
              )}
            </Pressable>
          ))}
        </ScrollView>
      )}
    </PopupSheet>
  );
}

const styles = StyleSheet.create({
  sheet: {
    paddingHorizontal: 0,
  },
  eyebrow: {
    paddingHorizontal: 24,
    fontFamily: fonts.sansBold,
    fontSize: 14,
    letterSpacing: 1.2,
    color: colors.copper,
  },
  title: {
    marginTop: 6,
    marginBottom: 14,
    paddingHorizontal: 24,
    fontFamily: fonts.serif,
    fontSize: 36,
    color: colors.ink,
  },
  list: {
    flexGrow: 0,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.white,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 20,
    paddingVertical: 18,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  icon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  rowText: {
    flex: 1,
  },
  time: {
    alignSelf: "flex-end",
    fontFamily: fonts.sans,
    fontSize: 11,
    color: colors.textMuted,
  },
  rowTitle: {
    fontFamily: fonts.sansBold,
    fontSize: 15,
    color: colors.ink,
  },
  body: {
    marginTop: 3,
    fontFamily: fonts.sans,
    fontSize: 12,
    lineHeight: 17,
    color: colors.textMuted,
  },
  empty: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 18,
    backgroundColor: colors.chip,
  },
  emptyIcon: {
    width: 46,
    height: 46,
    backgroundColor: "rgba(0, 0, 0, 0.05)",
  },
  emptyTitle: {
    fontFamily: fonts.sansBold,
    fontSize: 15,
    color: colors.brown,
  },
  pressed: {
    opacity: 0.75,
  },
});
