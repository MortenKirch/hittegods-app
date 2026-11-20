import { CircleCheck, Trash2 } from "lucide-react-native";
import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from "react-native";

import { PopupSheet } from "@/components/ui/popup-sheet";
import { colors, fonts } from "@/constants/theme";
import { useAuth } from "@/context/auth";
import type { Item } from "@/data/item";
import { ApiError } from "@/lib/api";

type Props = {
  /** The item to edit, or null when the sheet is closed. */
  item: Item | null;
  /**
   * Where the item's actions are, without the item id, e.g.
   * "/me/items" (your own items) or "/organizations/<id>/items" (owner/admin).
   */
  basePath: string;
  onClose: () => void;
  /** Called after the item was resolved or deleted, e.g. to refresh the list. */
  onChanged: () => void;
};

/** "Rediger opslag": mark the item as resolved, or delete it. */
export function ManageItemSheet({ item, basePath, onClose, onChanged }: Props) {
  const { authRequest } = useAuth();
  // Which action is running, so only that button shows a spinner.
  const [busy, setBusy] = useState<"resolve" | "delete" | null>(null);

  const run = async (action: "resolve" | "delete") => {
    if (!item) return;
    setBusy(action);
    try {
      const path = `${basePath}/${item.id}`;
      if (action === "resolve") {
        await authRequest(`${path}/resolve`, { method: "POST" });
      } else {
        await authRequest(path, { method: "DELETE" });
      }
      onClose();
      onChanged();
    } catch (error) {
      Alert.alert(
        action === "resolve" ? "Kunne ikke markere som løst" : "Kunne ikke slette opslaget",
        error instanceof ApiError ? error.message : "Noget gik galt. Prøv igen.",
      );
    } finally {
      setBusy(null);
    }
  };

  // Deleting can't be undone, so ask first.
  const confirmDelete = () =>
    Alert.alert("Slet opslag", `Vil du slette "${item?.title}"? Det kan ikke fortrydes.`, [
      { text: "Annuller", style: "cancel" },
      { text: "Slet", style: "destructive", onPress: () => run("delete") },
    ]);

  return (
    <PopupSheet visible={item !== null} onClose={onClose}>
      <Text style={styles.eyebrow}>OPSLAG</Text>
      <Text style={styles.title} numberOfLines={2}>
        {item?.title}
      </Text>
      <Text style={styles.description}>
        Markér opslaget som løst, når genstanden er afleveret til ejeren. Så forsvinder det fra
        listerne.
      </Text>

      <View style={styles.actions}>
        <Pressable
          onPress={() => run("resolve")}
          disabled={busy !== null}
          accessibilityRole="button"
          style={({ pressed }) => [styles.button, styles.resolve, pressed && styles.pressed]}
        >
          {busy === "resolve" ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <>
              <CircleCheck size={18} color={colors.white} strokeWidth={2} />
              <Text style={[styles.buttonText, styles.resolveText]}>Markér som løst</Text>
            </>
          )}
        </Pressable>

        <Pressable
          onPress={confirmDelete}
          disabled={busy !== null}
          accessibilityRole="button"
          style={({ pressed }) => [styles.button, styles.delete, pressed && styles.pressed]}
        >
          {busy === "delete" ? (
            <ActivityIndicator color={colors.red} />
          ) : (
            <>
              <Trash2 size={18} color={colors.red} strokeWidth={2} />
              <Text style={[styles.buttonText, styles.deleteText]}>Slet opslag</Text>
            </>
          )}
        </Pressable>
      </View>
    </PopupSheet>
  );
}

const styles = StyleSheet.create({
  eyebrow: {
    fontFamily: fonts.sansBold,
    fontSize: 11,
    letterSpacing: 1.6,
    color: colors.copper,
  },
  title: {
    marginTop: 8,
    fontFamily: fonts.serif,
    fontSize: 26,
    color: colors.ink,
  },
  description: {
    marginTop: 8,
    fontFamily: fonts.sans,
    fontSize: 13,
    lineHeight: 19,
    color: colors.textMuted,
  },
  actions: {
    gap: 10,
    marginTop: 22,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 54,
    borderRadius: 14,
  },
  resolve: {
    backgroundColor: colors.green,
  },
  delete: {
    borderWidth: 1,
    borderColor: colors.red,
    backgroundColor: colors.white,
  },
  buttonText: {
    fontFamily: fonts.sansBold,
    fontSize: 15,
  },
  resolveText: {
    color: colors.white,
  },
  deleteText: {
    color: colors.red,
  },
  pressed: {
    opacity: 0.8,
  },
});
