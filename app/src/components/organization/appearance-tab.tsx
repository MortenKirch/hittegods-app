import { File } from "expo-file-system";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { Check, ImagePlus } from "lucide-react-native";
import { useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { OrganizationAvatar } from "@/components/layout/organization-avatar";
import { colors, fonts } from "@/constants/theme";
import { useOrganization, type Organization } from "@/context/organization";
import { brandFrom } from "@/hooks/use-brand";
import { ApiError } from "@/lib/api";
import { textColorOn } from "@/lib/colors";

/** Suggestions; any color can also be typed as a hex code. */
const PRIMARY_SWATCHES = [
  "#2B5F82",
  "#1F4E5F",
  "#3E7C7B",
  "#5B8F4E",
  "#8A5A9E",
  "#B9533A",
  "#4E3123",
  "#2A2A2A",
];
const SECONDARY_SWATCHES = [
  "#E8BD5F",
  "#F2D16B",
  "#FFFFFF",
  "#9FD3E6",
  "#F4A261",
  "#C7E8A3",
  "#F2A7B8",
  "#B8924F",
];

/** "#2B5F82": a "#" and six digits or letters A–F. */
const HEX = /^#[0-9A-Fa-f]{6}$/;

/** Opens the photo library and returns the chosen picture, cropped to `aspect`. */
async function pickImage(aspect: [number, number]) {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect,
    quality: 0.8,
  });
  return result.canceled ? null : (result.assets[0]?.uri ?? null);
}

/**
 * The "Udseende" tab on an organization's page (owner/admin only): front page
 * picture, logo, colors and pickup text.
 */
export function AppearanceTab({
  organization,
}: {
  organization: Organization;
}) {
  const insets = useSafeAreaInsets();
  const { updateOrganization } = useOrganization();

  const [primary, setPrimary] = useState(organization.primaryColor ?? "");
  const [secondary, setSecondary] = useState(organization.secondaryColor ?? "");
  const [pickupInfo, setPickupInfo] = useState(organization.pickupInfo ?? "");
  // Pictures chosen here; not saved until "Gem ændringer".
  const [newLogo, setNewLogo] = useState<string | null>(null);
  const [newCover, setNewCover] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // The preview uses the colors as typed, once they are complete.
  const preview = brandFrom(
    HEX.test(primary) ? primary : null,
    HEX.test(secondary) ? secondary : null,
  );
  const logoPreview = {
    ...organization,
    logoUrl: newLogo ?? organization.logoUrl,
  };
  const coverPreview = newCover ?? organization.coverImageUrl;

  const save = async () => {
    for (const color of [primary, secondary]) {
      if (color !== "" && !HEX.test(color)) {
        Alert.alert("Ugyldig farve", `"${color}" skal skrives som fx #2B5F82.`);
        return;
      }
    }

    // A form, because it can carry the pictures. Colors and text are always
    // sent (empty = back to the app's own look); pictures only when changed.
    const form = new FormData();
    form.append("primaryColor", primary);
    form.append("secondaryColor", secondary);
    form.append("pickupInfo", pickupInfo.trim());
    if (newLogo) form.append("logo", new File(newLogo));
    if (newCover) form.append("coverImage", new File(newCover));

    setSaving(true);
    try {
      await updateOrganization(organization.id, form);
      // Saved: go back to where the user came from (e.g. Organisationer).
      // If there's nothing to go back to, show the organization's overview.
      if (router.canGoBack()) router.back();
      else
        router.replace({
          pathname: "/organisation/[id]",
          params: { id: organization.id },
        });
    } catch (error) {
      Alert.alert(
        "Ændringerne blev ikke gemt",
        error instanceof ApiError
          ? error.message
          : "Noget gik galt. Prøv igen.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 24 },
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {/* How the header will look with the chosen colors and logo. */}
        <View
          style={[
            styles.previewHeader,
            {
              backgroundImage: `linear-gradient(135deg, ${preview.headerFrom} 0%, ${preview.headerTo} 100%)`,
            },
          ]}
        >
          <OrganizationAvatar organization={logoPreview} size={44} />
          <View>
            <Text style={[styles.previewName, { color: preview.onHeader }]}>
              {organization.name}
            </Text>
            <Text style={[styles.previewTag, { color: preview.accent }]}>
              HITTEGODS
            </Text>
          </View>
        </View>

        <Section title="FORSIDEBILLEDE">
          <Pressable
            onPress={async () =>
              setNewCover((await pickImage([16, 9])) ?? newCover)
            }
            accessibilityRole="button"
            accessibilityLabel="Vælg forsidebillede"
            style={({ pressed }) => [styles.cover, pressed && styles.pressed]}
          >
            <Image
              source={
                coverPreview
                  ? { uri: coverPreview }
                  : require("@/assets/images/frontpage-image.png")
              }
              style={StyleSheet.absoluteFill}
              contentFit="cover"
            />
            <View style={styles.coverButton}>
              <ImagePlus size={16} color={colors.ink} strokeWidth={2} />
              <Text style={styles.coverButtonText}>Vælg billede</Text>
            </View>
          </Pressable>
        </Section>

        <Section title="LOGO">
          <View style={styles.logoRow}>
            <OrganizationAvatar organization={logoPreview} size={64} />
            <Pressable
              onPress={async () =>
                setNewLogo((await pickImage([1, 1])) ?? newLogo)
              }
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.outlineButton,
                pressed && styles.pressed,
              ]}
            >
              <ImagePlus size={16} color={colors.ink} strokeWidth={2} />
              <Text style={styles.outlineButtonText}>Vælg logo</Text>
            </Pressable>
          </View>
        </Section>

        <Section title="PRIMÆRFARVE" hint="Header, menu og infokort">
          <ColorPicker
            value={primary}
            onChange={setPrimary}
            swatches={PRIMARY_SWATCHES}
          />
        </Section>

        <Section title="SEKUNDÆRFARVE" hint="Fremhævninger, fx den valgte fane">
          <ColorPicker
            value={secondary}
            onChange={setSecondary}
            swatches={SECONDARY_SWATCHES}
          />
        </Section>

        <Section title="AFHENTNING AF HITTEGODS" hint="Vises på forsiden" last>
          <TextInput
            style={[styles.input, styles.textarea]}
            value={pickupInfo}
            onChangeText={setPickupInfo}
            placeholder="Fx Henvend dig på kontoret i skolens åbningstid 08.00–15.00. Genstande opbevares i 3 måneder."
            placeholderTextColor={colors.textMuted}
            multiline
            maxLength={300}
            textAlignVertical="top"
          />
        </Section>

        <Pressable
          onPress={save}
          disabled={saving}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.save,
            (pressed || saving) && styles.pressed,
          ]}
        >
          {saving ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.saveText}>Gem ændringer</Text>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** Color swatches, a hex field, and "Standard" for the app's own color. */
function ColorPicker({
  value,
  onChange,
  swatches,
}: {
  value: string;
  onChange: (color: string) => void;
  swatches: string[];
}) {
  return (
    <View>
      <View role="radiogroup" style={styles.swatches}>
        {swatches.map((color) => {
          const selected = value.toUpperCase() === color;
          return (
            <Pressable
              key={color}
              onPress={() => onChange(color)}
              role="radio"
              aria-checked={selected}
              accessibilityLabel={color}
              style={[
                styles.swatch,
                { backgroundColor: color },
                selected && styles.swatchSelected,
              ]}
            >
              {selected && (
                <Check size={16} color={textColorOn(color)} strokeWidth={3} />
              )}
            </Pressable>
          );
        })}
      </View>
      <View style={styles.hexRow}>
        <TextInput
          style={[styles.input, styles.hexInput]}
          value={value}
          onChangeText={(text) => onChange(text.trim().toUpperCase())}
          placeholder="#2B5F82"
          placeholderTextColor={colors.textMuted}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={7}
        />
        <Pressable
          onPress={() => onChange("")}
          accessibilityRole="button"
          hitSlop={8}
        >
          <Text style={styles.reset}>Standard</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Section({
  title,
  hint,
  last = false,
  children,
}: {
  title: string;
  hint?: string;
  last?: boolean;
  children: ReactNode;
}) {
  return (
    <View style={[styles.section, !last && styles.sectionDivider]}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {hint && <Text style={styles.hint}>{hint}</Text>}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.page,
  },
  content: {
    padding: 20,
    paddingBottom: 24,
  },
  previewHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 16,
  },
  previewName: {
    fontFamily: fonts.serifBold,
    fontSize: 18,
  },
  previewTag: {
    marginTop: 2,
    fontFamily: fonts.sansSemiBold,
    fontSize: 10,
    letterSpacing: 1.6,
  },
  section: {
    paddingVertical: 22,
  },
  sectionDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sectionTitle: {
    fontFamily: fonts.sansBold,
    fontSize: 12,
    letterSpacing: 1.4,
    color: colors.brownDark,
  },
  hint: {
    marginTop: 4,
    fontFamily: fonts.sans,
    fontSize: 12,
    color: colors.textMuted,
  },
  cover: {
    marginTop: 14,
    aspectRatio: 16 / 9,
    borderRadius: 14,
    overflow: "hidden",
    justifyContent: "flex-end",
    alignItems: "flex-end",
    padding: 10,
    backgroundColor: colors.chip,
  },
  coverButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "rgba(255, 255, 255, 0.92)",
  },
  coverButtonText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 13,
    color: colors.ink,
  },
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    marginTop: 14,
  },
  outlineButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 42,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  outlineButtonText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 13,
    color: colors.ink,
  },
  swatches: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 14,
  },
  swatch: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(0, 0, 0, 0.12)",
  },
  swatchSelected: {
    borderWidth: 3,
    borderColor: colors.ink,
  },
  hexRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginTop: 12,
  },
  input: {
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    fontFamily: fonts.sans,
    fontSize: 14,
    color: colors.ink,
  },
  hexInput: {
    width: 130,
    height: 44,
  },
  reset: {
    fontFamily: fonts.sansBold,
    fontSize: 13,
    color: colors.copper,
  },
  textarea: {
    minHeight: 96,
    marginTop: 14,
    paddingTop: 12,
    paddingBottom: 12,
  },
  save: {
    height: 56,
    marginTop: 8,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: colors.brownLight,
  },
  saveText: {
    fontFamily: fonts.sansBold,
    fontSize: 15,
    color: colors.white,
  },
  pressed: {
    opacity: 0.8,
  },
});
