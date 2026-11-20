import { File } from "expo-file-system";
import { Image } from "expo-image";
import { router, type Href } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ChevronRight, ImageIcon, Map } from "lucide-react-native";
import { useCallback, useRef, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { CreateStepFooter } from "@/components/create-item/create-step-footer";
import { CreateStepHeader } from "@/components/create-item/create-step-header";
import { StatusBadge } from "@/components/items/status-badge";
import { colors, fonts } from "@/constants/theme";
import { useAuth } from "@/context/auth";
import {
  useCreateItemDraft,
  type CreateItemDraft,
} from "@/context/create-item-draft";
import { useItems } from "@/context/items";
import { NETWORK, useOrganization } from "@/context/organization";
import { ApiError, NetworkError } from "@/lib/api";

const numericDate = new Intl.DateTimeFormat("da-DK", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});
const shortDate = new Intl.DateTimeFormat("da-DK", {
  day: "numeric",
  month: "short",
});
const time = new Intl.DateTimeFormat("da-DK", {
  hour: "2-digit",
  minute: "2-digit",
});

/** "I dag, 10.42" for today, otherwise "24. okt." – matches the item cards. */
function cardDate(date: Date) {
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  return sameDay ? `I dag, ${time.format(now)}` : shortDate.format(date);
}

/**
 * The draft as a form for POST /items. A form (not JSON) is used because it
 * can carry the photo file. Every value in a form is text, so numbers and
 * dates are turned into strings.
 */
function draftToForm(draft: CreateItemDraft, organizationId: string | null) {
  const form = new FormData();
  // Created in an organization: only its members can see it.
  if (organizationId) form.append("organizationId", organizationId);
  form.append("type", draft.status === "fundet" ? "found" : "lost");
  form.append("title", draft.title.trim());
  form.append("description", draft.description.trim());
  form.append("categoryId", String(draft.categoryId));
  form.append("address", draft.address.trim());
  form.append("region", draft.region.trim());
  form.append("postalCode", draft.postalCode.trim());
  form.append("city", draft.city.trim());
  form.append("occurredAt", draft.date);
  if (draft.coords) {
    form.append("latitude", String(draft.coords.latitude));
    form.append("longitude", String(draft.coords.longitude));
    // Whether it's the phone's own position, or looked up from the address.
    form.append("locationExact", String(draft.coordsExact));
  }
  if (draft.photoUri) {
    // The photo file on the phone. Expo's fetch reads it when sending, and
    // takes the file name and type (e.g. image/jpeg) from the file itself.
    form.append("photo", new File(draft.photoUri));
  }
  return form;
}

/** Last step: review the listing, then publish it. */
export default function ReviewScreen() {
  const { draft } = useCreateItemDraft();
  const { authRequest } = useAuth();
  // The organization chosen in the header; the item is created in it.
  const { current: organization } = useOrganization();
  const organizationId = organization.id === NETWORK.id ? null : organization.id;
  const { rememberItems } = useItems();
  const [publishing, setPublishing] = useState(false);
  const finished = useRef(false);

  const date = new Date(draft.date);
  const place = [draft.address, draft.city].filter(Boolean).join(", ");
  const statusLabel = draft.status === "fundet" ? "Fundet" : "Tabt";

  // Close the whole flow and open the new item, where the
  // "Opslaget er oprettet" confirmation pops up. Genstande sits underneath,
  // so the back arrow leads to the list.
  const finish = useCallback((id: string) => {
    // Guards against a double tap navigating twice.
    if (finished.current) return;
    finished.current = true;
    router.dismissAll();
    router.back();
    router.navigate("/genstande");
    router.push({ pathname: "/genstand/[id]", params: { id, created: "1" } });
  }, []);

  const publish = async () => {
    if (publishing || !draft.status || draft.categoryId === null || !draft.category) return;
    setPublishing(true);
    try {
      const { id } = await authRequest<{ id: string }>("/items", {
        method: "POST",
        body: draftToForm(draft, organizationId),
      });
      // Show the new item right away, without fetching it again.
      rememberItems([
        {
          id,
          status: draft.status,
          title: draft.title.trim(),
          description: draft.description.trim(),
          location: place,
          date: cardDate(date),
          category: draft.category,
          image: draft.photoUri ? { uri: draft.photoUri } : undefined,
          coords: draft.coords ?? undefined,
        },
      ]);
      finish(id);
    } catch (error) {
      setPublishing(false);
      // While developing (__DEV__), show the real error to make it easy to fix.
      // Users of the finished app only see the friendly message.
      const details = !__DEV__
        ? ""
        : error instanceof ApiError
          ? `\n\n${error.status}: ${error.message}`
          : error instanceof NetworkError
            ? `\n\n${error.message} (${error.reason})\nPhoto: ${draft.photoUri ?? "none"}`
            : `\n\n${String(error)}`;
      Alert.alert(
        "Opslaget blev ikke oprettet",
        `Noget gik galt. Tjek din forbindelse og prøv igen.${details}`,
      );
    }
  };

  const rows: { label: string; value: string; href: Href }[] = [
    {
      label: "Type og billede",
      value: `${statusLabel} · ${draft.photoUri ? "1 billede" : "Intet billede"}`,
      // Without a photo the confirm step isn't in the stack; go to the camera.
      href: draft.photoUri ? "/opret/billede" : "/opret",
    },
    {
      label: "Detaljer",
      value: draft.category ?? "",
      href: "/opret/detaljer",
    },
    { label: "Sted og dato", value: place, href: "/opret/sted" },
  ];

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <CreateStepHeader step={5} />

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.eyebrow}>NÆSTEN FÆRDIG</Text>
        <Text style={styles.title}>Ser alt rigtigt ud?</Text>
        <Text style={styles.description}>
          {organizationId
            ? `Tjek dit opslag. Det oprettes i ${organization.name} og kan kun ses af organisationens medlemmer.`
            : "Tjek dit opslag, før det bliver synligt."}
        </Text>

        <View style={styles.preview}>
          <View style={styles.photo}>
            {draft.photoUri ? (
              <Image
                source={{ uri: draft.photoUri }}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
              />
            ) : (
              <ImageIcon size={32} color={colors.textMuted} strokeWidth={1.5} />
            )}
          </View>
          <View style={styles.previewBody}>
            <View style={styles.tags}>
              {draft.status && <StatusBadge status={draft.status} />}
              {draft.category && (
                <View style={styles.categoryTag}>
                  <Text style={styles.categoryTagText}>{draft.category}</Text>
                </View>
              )}
            </View>
            <Text style={styles.previewTitle}>{draft.title}</Text>
            {draft.description !== "" && (
              <Text style={styles.previewDescription}>{draft.description}</Text>
            )}
            <View style={styles.meta}>
              <Map size={14} color={colors.textMuted} strokeWidth={1.75} />
              <Text style={styles.metaText} numberOfLines={1}>
                {place} · {numericDate.format(date)}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.summary}>
          {rows.map((row, i) => (
            <Pressable
              key={row.label}
              onPress={() => router.dismissTo(row.href)}
              accessibilityRole="button"
              accessibilityLabel={`${row.label}: ${row.value}. Ret`}
              style={({ pressed }) => [
                styles.row,
                i > 0 && styles.rowDivider,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.rowLabel}>{row.label}</Text>
              <Text style={styles.rowValue} numberOfLines={1}>
                {row.value}
              </Text>
              <ChevronRight size={16} color={colors.ink} strokeWidth={2} />
            </Pressable>
          ))}
        </View>

        <Text style={styles.terms}>
          Ved at oprette accepterer du vores retningslinjer for opslag.
        </Text>
      </ScrollView>

      <CreateStepFooter
        onBack={() => router.back()}
        onNext={publish}
        nextLabel={publishing ? "Opretter…" : "Opret opslag"}
        nextDisabled={publishing}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.page,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 24,
  },
  eyebrow: {
    fontFamily: fonts.sansBold,
    fontSize: 12,
    letterSpacing: 1.6,
    color: colors.red,
  },
  title: {
    marginTop: 8,
    fontFamily: fonts.serif,
    fontSize: 32,
    color: colors.ink,
  },
  description: {
    marginTop: 6,
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
  },
  preview: {
    marginTop: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    overflow: "hidden",
    boxShadow: "0 2px 8px rgba(54, 35, 27, 0.06)",
  },
  photo: {
    aspectRatio: 1.6,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.chip,
  },
  previewBody: {
    padding: 16,
  },
  tags: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  categoryTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
  },
  categoryTagText: {
    fontFamily: fonts.sans,
    fontSize: 10,
    color: colors.textMuted,
  },
  previewTitle: {
    marginTop: 12,
    fontFamily: fonts.serif,
    fontSize: 24,
    color: colors.ink,
  },
  previewDescription: {
    marginTop: 4,
    fontFamily: fonts.sans,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textMuted,
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 14,
  },
  metaText: {
    flex: 1,
    fontFamily: fonts.sans,
    fontSize: 12,
    color: colors.textMuted,
  },
  summary: {
    marginTop: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 52,
    paddingHorizontal: 14,
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  rowLabel: {
    fontFamily: fonts.sans,
    fontSize: 13,
    color: colors.textMuted,
  },
  rowValue: {
    flex: 1,
    textAlign: "right",
    fontFamily: fonts.sansBold,
    fontSize: 13,
    color: colors.ink,
  },
  terms: {
    marginTop: 18,
    textAlign: "center",
    fontFamily: fonts.sans,
    fontSize: 11,
    color: colors.textMuted,
  },
  pressed: {
    opacity: 0.75,
  },
});
