import { CircleCheck, EyeOff, Trash2 } from "lucide-react-native";
import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from "react-native";

import { PopupSheet } from "@/components/ui/popup-sheet";
import { colors, fonts } from "@/constants/theme";
import { useAuth } from "@/context/auth";
import type { Item } from "@/lib/items-api";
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
  /** Called after the item was resolved, deleted or removed, e.g. to refresh the list. */
  onChanged: () => void;
  /**
   * The item belongs to another user and is only shown because it's in the
   * organization's area. Then it can only be removed from the organization's
   * page (hidden), not resolved or deleted. Needs the organization's basePath.
   * Shown in the sheet as: "Fjern fra {organizationName}".
   */
  hideOnlyFrom?: string;
};

type Action = "resolve" | "delete" | "hide";

const ERROR_TITLES: Record<Action, string> = {
  resolve: "Kunne ikke markere som løst",
  delete: "Kunne ikke slette opslaget",
  hide: "Kunne ikke fjerne opslaget",
};

/**
 * "Rediger opslag": mark the item as resolved or delete it, or (for another
 * user's item on an organization's page) remove it from the organization.
 */
export function ManageItemSheet({
  item: openItem,
  basePath,
  onClose,
  onChanged,
  hideOnlyFrom: openHideOnlyFrom,
}: Props) {
  const { authRequest } = useAuth();

  // The item (and variant) to show. Kept after the sheet is closed, because
  // the sheet slides down for a moment afterwards: without this, it would
  // switch to an empty or different variant while it slides away.
  // (Updating state during render like this is React's way of remembering
  // something from earlier props; PopupSheet does the same.)
  const [shown, setShown] = useState({ item: openItem, hideOnlyFrom: openHideOnlyFrom });
  if (openItem && (openItem !== shown.item || openHideOnlyFrom !== shown.hideOnlyFrom)) {
    setShown({ item: openItem, hideOnlyFrom: openHideOnlyFrom });
  }
  const { item, hideOnlyFrom } = shown;
  // Which action is running, so only that button shows a spinner.
  const [busy, setBusy] = useState<Action | null>(null);

  const run = async (action: Action) => {
    if (!item) return;
    setBusy(action);
    try {
      const path = `${basePath}/${item.id}`;
      if (action === "resolve") await authRequest(`${path}/resolve`, { method: "POST" });
      if (action === "hide") await authRequest(`${path}/hide`, { method: "POST" });
      if (action === "delete") await authRequest(path, { method: "DELETE" });
      onClose();
      onChanged();
    } catch (error) {
      Alert.alert(
        ERROR_TITLES[action],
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
    <PopupSheet visible={openItem !== null} onClose={onClose}>
      <Text style={styles.eyebrow}>OPSLAG</Text>
      <Text style={styles.title} numberOfLines={2}>
        {item?.title}
      </Text>
      {hideOnlyFrom ? (
        // Another user's item: it can only disappear from the organization's page.
        <>
          <Text style={styles.description}>
            Opslaget er oprettet af en anden bruger og vises her, fordi det ligger i{" "}
            {hideOnlyFrom}s område. Du kan fjerne det fra {hideOnlyFrom}s side. Det bliver ikke
            slettet og kan stadig ses i hele netværket.
          </Text>
          <View style={styles.actions}>
            <Pressable
              onPress={() => run("hide")}
              disabled={busy !== null}
              accessibilityRole="button"
              style={({ pressed }) => [styles.button, styles.delete, pressed && styles.pressed]}
            >
              {busy === "hide" ? (
                <ActivityIndicator color={colors.red} />
              ) : (
                <>
                  <EyeOff size={18} color={colors.red} strokeWidth={2} />
                  <Text style={[styles.buttonText, styles.deleteText]}>
                    Fjern fra {hideOnlyFrom}
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        </>
      ) : (
        <>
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
        </>
      )}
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
