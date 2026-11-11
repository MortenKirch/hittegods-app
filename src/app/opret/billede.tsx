import { Image } from "expo-image";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ChevronRight, CircleX } from "lucide-react-native";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CreateStepHeader } from "@/components/create-item/create-step-header";
import { colors, fonts } from "@/constants/theme";
import { useCreateItemDraft } from "@/context/create-item-draft";

/** Step 2 (the camera is step 1): confirm the photo just taken or picked. */
export default function ConfirmPhotoScreen() {
  const insets = useSafeAreaInsets();
  const { draft, setPhotoUri } = useCreateItemDraft();

  const backToCamera = () => router.back();

  const removePhoto = () => {
    setPhotoUri(null);
    backToCamera();
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <CreateStepHeader step={2} />

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.eyebrow}>BILLEDE</Text>
        <Text style={styles.title}>Brug dette billede?</Text>
        <Text style={styles.description}>
          Et tydeligt billede gør genstanden meget nemmere at genkende.
        </Text>

        <View style={styles.photoWrap}>
          {draft.photoUri && (
            <Image
              source={{ uri: draft.photoUri }}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
            />
          )}
          <Pressable
            onPress={removePhoto}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Fjern billede"
            style={({ pressed }) => [styles.remove, pressed && styles.pressed]}
          >
            <CircleX size={18} color={colors.white} strokeWidth={2} />
          </Pressable>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        <Pressable
          onPress={backToCamera}
          accessibilityRole="button"
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}
        >
          <Text style={styles.backText}>Tilbage</Text>
        </Pressable>
        <Pressable
          onPress={() => router.push("/opret/detaljer")}
          accessibilityRole="button"
          style={({ pressed }) => [styles.next, pressed && styles.pressed]}
        >
          <Text style={styles.nextText}>Brug dette billede</Text>
          <ChevronRight size={18} color={colors.white} strokeWidth={2} />
        </Pressable>
      </View>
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
  photoWrap: {
    marginTop: 20,
    aspectRatio: 1,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: colors.chip,
  },
  remove: {
    position: "absolute",
    top: 12,
    right: 12,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(42, 26, 18, 0.65)",
  },
  retake: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 46,
    marginTop: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  retakeText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 14,
    color: colors.ink,
  },
  footer: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.cream,
  },
  back: {
    height: 50,
    paddingHorizontal: 22,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  backText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 15,
    color: colors.ink,
  },
  next: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 50,
    borderRadius: 12,
    backgroundColor: colors.brownLight,
  },
  nextText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 15,
    color: colors.white,
  },
  pressed: {
    opacity: 0.8,
  },
});
