import { router } from "expo-router";
import { ChevronRight, X } from "lucide-react-native";
import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { PopupSheet } from "@/components/ui/popup-sheet";
import { colors, fonts } from "@/constants/theme";
import { useAuth } from "@/context/auth";
import { ApiError } from "@/lib/api";
import type { Item } from "@/lib/items-api";

type Props = {
  item: Item;
  visible: boolean;
  onClose: () => void;
};

/**
 * "Er det din genstand?" / "Har du fundet den?": write the first message to
 * the person who posted the item. Sending starts the conversation (or opens
 * the one the user already has about it) and opens the chat.
 */
export function ContactSheet({ item, visible, onClose }: Props) {
  return (
    <PopupSheet visible={visible} onClose={onClose} avoidKeyboard>
      {/* Mounted only while open, so the field starts empty every time. */}
      {visible && <ContactForm item={item} onClose={onClose} />}
    </PopupSheet>
  );
}

function ContactForm({ item, onClose }: { item: Item; onClose: () => void }) {
  const { authRequest } = useAuth();
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  // A found item: you think it's yours, so you write to the finder.
  // A lost item: you've found it, so you write to the owner.
  const found = item.status === "fundet";

  const send = async () => {
    const body = message.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      // 1. The conversation about the item (an existing one is reused).
      const { id } = await authRequest<{ id: string }>("/conversations", {
        method: "POST",
        body: { itemId: item.id },
      });
      // 2. The first message in it.
      await authRequest(`/conversations/${id}/messages`, { method: "POST", body: { body } });

      onClose();
      router.push({ pathname: "/besked/[id]", params: { id } });
    } catch (e) {
      setSending(false);
      Alert.alert(
        "Beskeden blev ikke sendt",
        e instanceof ApiError ? e.message : "Tjek din forbindelse og prøv igen.",
      );
    }
  };

  return (
    <View>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.eyebrow}>{found ? "KONTAKT FINDEREN" : "KONTAKT EJEREN"}</Text>
          <Text style={styles.title}>{found ? "Er det din genstand?" : "Har du fundet den?"}</Text>
        </View>
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Luk"
          hitSlop={12}
          style={({ pressed }) => [styles.close, pressed && styles.pressed]}
        >
          <X size={24} color={colors.ink} strokeWidth={2} />
        </Pressable>
      </View>

      <Text style={styles.description}>
        Beskriv kort hvor og hvornår. Dine kontaktoplysninger forbliver private.
      </Text>

      <Text style={styles.label}>BESKED</Text>
      <TextInput
        style={styles.input}
        value={message}
        onChangeText={setMessage}
        placeholder={
          found
            ? "Fx Hej, jeg tror, at det er mit earpods-etui."
            : "Fx Hej, jeg har fundet den ved indgangen."
        }
        placeholderTextColor={colors.textMuted}
        multiline
        maxLength={2000}
        textAlignVertical="top"
        autoFocus
      />

      <Pressable
        onPress={send}
        disabled={!message.trim() || sending}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.send,
          !message.trim() && styles.sendDisabled,
          (pressed || sending) && styles.pressed,
        ]}
      >
        {sending ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <>
            <Text style={styles.sendText}>Send besked</Text>
            <ChevronRight size={18} color={colors.white} strokeWidth={2} />
          </>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "flex-end",
  },
  headerText: {
    flex: 1,
  },
  eyebrow: {
    fontFamily: fonts.sansBold,
    fontSize: 12,
    letterSpacing: 1.6,
    color: colors.copper,
  },
  title: {
    marginTop: 10,
    fontFamily: fonts.serif,
    fontSize: 30,
    color: colors.ink,
  },
  close: {
    marginBottom: 10,
  },
  description: {
    marginTop: 12,
    fontFamily: fonts.sans,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textMuted,
  },
  label: {
    marginTop: 22,
    marginBottom: 10,
    fontFamily: fonts.sansBold,
    fontSize: 12,
    letterSpacing: 1.2,
    color: colors.brownDark,
  },
  input: {
    minHeight: 120,
    maxHeight: 200,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    fontFamily: fonts.sans,
    fontSize: 15,
    lineHeight: 21,
    color: colors.ink,
  },
  send: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    height: 58,
    marginTop: 20,
    borderRadius: 14,
    backgroundColor: colors.brownLight,
    boxShadow: "0 6px 14px rgba(54, 35, 27, 0.25)",
  },
  sendDisabled: {
    opacity: 0.5,
  },
  sendText: {
    fontFamily: fonts.sansBold,
    fontSize: 16,
    color: colors.white,
  },
  pressed: {
    opacity: 0.8,
  },
});
