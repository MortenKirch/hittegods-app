import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ArrowLeft, Check, CircleCheck, CheckCheck, ChevronRight, ShieldCheck } from "lucide-react-native";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { StatusBadge } from "@/components/items/status-badge";
import { colors, fonts } from "@/constants/theme";
import { useConversation } from "@/hooks/use-conversations";
import { ApiError } from "@/lib/api";
import {
  avatarColor,
  dayLabel,
  endedText,
  messageTime,
  sameDay,
  toStatus,
  type ChatMessage,
} from "@/lib/messages-api";
import { initials } from "@/lib/utils";

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace("/beskeder");
}

/** One conversation: the messages, and a field to write a new one. */
export default function ConversationScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { conversation, error, send } = useConversation(id);
  const list = useRef<FlatList<ChatMessage>>(null);

  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  const submit = async () => {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      await send(body);
      setText("");
    } catch (e) {
      Alert.alert(
        "Beskeden blev ikke sendt",
        e instanceof ApiError ? e.message : "Tjek din forbindelse og prøv igen.",
      );
    } finally {
      setSending(false);
    }
  };

  if (!conversation) {
    return (
      <View style={[styles.screen, styles.center]}>
        {error ? (
          <Text style={styles.muted}>Kunne ikke hente samtalen.</Text>
        ) : (
          <ActivityIndicator color={colors.brownLight} />
        )}
      </View>
    );
  }

  const messages = conversation.messages;
  // "Opslaget er markeret som løst" / "Opslaget er fjernet" once the item isn't
  // active any more; then the conversation has ended and can't be written in.
  const ended = endedText(conversation.itemStatus);

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <StatusBar style="dark" />

      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Pressable
          onPress={goBack}
          accessibilityRole="button"
          accessibilityLabel="Tilbage"
          hitSlop={10}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <ArrowLeft size={26} color={colors.brownLight} strokeWidth={2} />
        </Pressable>
        <View style={[styles.avatar, { backgroundColor: avatarColor(conversation.otherName) }]}>
          <Text style={styles.avatarText}>{initials(conversation.otherName)}</Text>
        </View>
        <Text style={styles.name} numberOfLines={1}>
          {conversation.otherName}
        </Text>
      </View>

      {/* The item the conversation is about. */}
      <Pressable
        onPress={() => router.push({ pathname: "/genstand/[id]", params: { id: conversation.itemId } })}
        disabled={!!ended}
        accessibilityRole={ended ? undefined : "button"}
        style={({ pressed }) => [styles.itemBar, pressed && styles.pressed]}
      >
        <StatusBadge status={toStatus(conversation.itemType)} />
        <Text style={styles.itemTitle} numberOfLines={1}>
          {conversation.itemTitle}
        </Text>
        {ended ? (
          <Text style={styles.endedTag}>Afsluttet</Text>
        ) : (
          <>
            <Text style={styles.seeItem}>Se opslag</Text>
            <ChevronRight size={16} color={colors.brown} strokeWidth={2} />
          </>
        )}
      </Pressable>

      <View style={styles.privacy}>
        <ShieldCheck size={12} color={colors.green} strokeWidth={2} />
        <Text style={styles.privacyText}>Dine kontaktoplysninger forbliver private</Text>
      </View>

      <FlatList
        ref={list}
        data={messages}
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.messages}
        // Always show the newest message at the bottom.
        onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}
        keyboardDismissMode="interactive"
        renderItem={({ item, index }) => (
          <>
            {/* A date chip when a new day starts. */}
            {(index === 0 || !sameDay(messages[index - 1].createdAt, item.createdAt)) && (
              <Text style={styles.day}>{dayLabel(item.createdAt)}</Text>
            )}
            <Bubble message={item} />
          </>
        )}
        ListEmptyComponent={
          ended ? undefined : (
            <Text style={[styles.muted, styles.emptyChat]}>
              Skriv den første besked til {conversation.otherName}.
            </Text>
          )
        }
        ListFooterComponent={
          ended ? (
            <View style={styles.endedNote}>
              <CircleCheck size={16} color={colors.green} strokeWidth={2} />
              <Text style={styles.endedNoteText}>
                {ended} · Samtalen er afsluttet
              </Text>
            </View>
          ) : undefined
        }
      />

      {ended ? (
        <View style={[styles.endedBar, { paddingBottom: insets.bottom + 16 }]}>
          <Text style={styles.endedBarText}>
            Samtalen er afsluttet, så du kan ikke skrive flere beskeder.
          </Text>
        </View>
      ) : (
        <View style={[styles.composer, { paddingBottom: insets.bottom + 12 }]}>
          <TextInput
            style={styles.input}
            value={text}
            onChangeText={setText}
            placeholder="Skriv en besked…"
            placeholderTextColor={colors.textMuted}
            multiline
            maxLength={2000}
          />
          <Pressable
            onPress={submit}
            disabled={!text.trim() || sending}
            accessibilityRole="button"
            accessibilityLabel="Send"
            style={({ pressed }) => [
              styles.sendButton,
              (!text.trim() || sending) && styles.sendDisabled,
              pressed && styles.pressed,
            ]}
          >
            {sending ? (
              <ActivityIndicator color={colors.ink} />
            ) : (
              <ChevronRight size={24} color={colors.ink} strokeWidth={2.25} />
            )}
          </Pressable>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

/** One message: mine on the right in brown, theirs on the left in white. */
function Bubble({ message }: { message: ChatMessage }) {
  const mine = message.fromMe;
  return (
    <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]}>
      <Text style={[styles.body, mine && styles.bodyMine]}>{message.body}</Text>
      <View style={styles.meta}>
        <Text style={[styles.time, mine && styles.timeMine]}>{messageTime(message.createdAt)}</Text>
        {/* ✓ = sent, ✓✓ = the other person has read it. */}
        {mine &&
          (message.readAt ? (
            <CheckCheck size={14} color="rgba(255, 255, 255, 0.75)" strokeWidth={2} />
          ) : (
            <Check size={14} color="rgba(255, 255, 255, 0.6)" strokeWidth={2} />
          ))}
      </View>
    </View>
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
  },
  muted: {
    fontFamily: fonts.sans,
    fontSize: 14,
    color: colors.textMuted,
    textAlign: "center",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.cream,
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
  name: {
    flex: 1,
    fontFamily: fonts.serifBold,
    fontSize: 20,
    color: colors.ink,
  },
  itemBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.cream,
  },
  itemTitle: {
    flex: 1,
    fontFamily: fonts.serifBold,
    fontSize: 15,
    color: colors.ink,
  },
  endedTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: "hidden",
    backgroundColor: colors.chip,
    fontFamily: fonts.sansBold,
    fontSize: 11,
    color: colors.textMuted,
  },
  endedNote: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "center",
    gap: 8,
    marginTop: 16,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "#E3EEE0",
  },
  endedNoteText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 12,
    color: colors.green,
  },
  endedBar: {
    paddingHorizontal: 24,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.cream,
  },
  endedBarText: {
    textAlign: "center",
    fontFamily: fonts.sans,
    fontSize: 13,
    color: colors.textMuted,
  },
  seeItem: {
    fontFamily: fonts.sansBold,
    fontSize: 12,
    color: colors.brown,
  },
  privacy: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
    backgroundColor: colors.chip,
  },
  privacyText: {
    fontFamily: fonts.sans,
    fontSize: 11,
    color: colors.textMuted,
  },
  messages: {
    flexGrow: 1,
    padding: 16,
    gap: 10,
  },
  day: {
    alignSelf: "center",
    marginVertical: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    overflow: "hidden",
    backgroundColor: colors.chip,
    fontFamily: fonts.sans,
    fontSize: 11,
    color: colors.textMuted,
  },
  emptyChat: {
    marginTop: 40,
  },
  bubble: {
    maxWidth: "80%",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    borderRadius: 22,
  },
  bubbleMine: {
    alignSelf: "flex-end",
    backgroundImage: `linear-gradient(135deg, ${colors.brown} 0%, ${colors.brownLight} 100%)`,
  },
  bubbleTheirs: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  body: {
    fontFamily: fonts.sans,
    fontSize: 15,
    lineHeight: 21,
    color: colors.ink,
  },
  bodyMine: {
    color: colors.white,
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 4,
    marginTop: 6,
  },
  time: {
    fontFamily: fonts.sans,
    fontSize: 10,
    color: colors.textMuted,
  },
  timeMine: {
    color: "rgba(255, 255, 255, 0.7)",
  },
  composer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.cream,
  },
  input: {
    flex: 1,
    minHeight: 52,
    maxHeight: 120,
    paddingHorizontal: 18,
    paddingTop: 15,
    paddingBottom: 15,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    fontFamily: fonts.sans,
    fontSize: 15,
    color: colors.ink,
  },
  sendButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.gold,
  },
  sendDisabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.75,
  },
});
