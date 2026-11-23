import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Check, ChevronDown, ChevronUp, Search } from "lucide-react-native";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { CreateStepFooter } from "@/components/create-item/create-step-footer";
import { CreateStepHeader } from "@/components/create-item/create-step-header";
import { colors, fonts } from "@/constants/theme";
import { useCreateItemDraft } from "@/context/create-item-draft";
import { useScrollToFocusedField } from "@/hooks/use-keyboard";
import { useCategories } from "@/hooks/use-categories";
import type { ItemStatus } from "@/lib/items-api";

const DESCRIPTION_MAX = 160;

const STATUS_OPTIONS: {
  value: ItemStatus;
  label: string;
  /** Background and text colour when selected. */
  color: string;
  textColor: string;
}[] = [
  { value: "tabt", label: "Tabt", color: colors.gold, textColor: colors.ink },
  {
    value: "fundet",
    label: "Fundet",
    color: colors.green,
    textColor: colors.white,
  },
];

/** Describe the item: lost/found, title, category and optional features. */
export default function DescribeItemScreen() {
  const { draft, updateDraft } = useCreateItemDraft();
  const [categoryOpen, setCategoryOpen] = useState(false);
  const { scrollRef, fieldLayout, fieldFocus } = useScrollToFocusedField();
  const { categories, error: categoriesError } = useCategories();

  const canContinue =
    draft.status !== null &&
    draft.title.trim().length > 0 &&
    draft.categoryId !== null;

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <StatusBar style="dark" />
      <CreateStepHeader step={3} />

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <Text style={styles.eyebrow}>BESKRIV GENSTANDEN</Text>
        <Text style={styles.title}>Beskriv genstanden</Text>
        <Text style={styles.description}>
          Giv en kort og præcis beskrivelse, så andre lettere kan genkende den.
        </Text>

        <FieldLabel>TYPE</FieldLabel>
        <View role="radiogroup" style={styles.statusRow}>
          {STATUS_OPTIONS.map((option) => {
            const selected = draft.status === option.value;
            return (
              <Pressable
                key={option.value}
                onPress={() => updateDraft({ status: option.value })}
                role="radio"
                aria-checked={selected}
                style={({ pressed }) => [
                  styles.status,
                  selected && {
                    backgroundColor: option.color,
                    borderColor: option.color,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    selected && { color: option.textColor },
                  ]}
                >
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <FieldLabel>TITEL</FieldLabel>
        <TextInput
          {...fieldLayout("title")}
          onFocus={fieldFocus("title")}
          style={[styles.field, styles.input]}
          value={draft.title}
          onChangeText={(title) => updateDraft({ title })}
          placeholder="Fx Hvidt etui til høretelefoner"
          placeholderTextColor={colors.textMuted}
          returnKeyType="next"
          maxLength={80}
        />

        <FieldLabel>KATEGORI</FieldLabel>
        <Pressable
          onPress={() => setCategoryOpen((open) => !open)}
          accessibilityRole="button"
          aria-expanded={categoryOpen}
          accessibilityLabel={`Kategori: ${draft.category ?? "ikke valgt"}`}
          style={({ pressed }) => [
            styles.field,
            styles.select,
            pressed && styles.pressed,
          ]}
        >
          <Search size={18} color={colors.brown} strokeWidth={2} />
          <Text
            style={[styles.selectText, !draft.category && styles.placeholder]}
            numberOfLines={1}
          >
            {draft.category ?? "Vælg kategori"}
          </Text>
          {categoryOpen ? (
            <ChevronUp size={18} color={colors.ink} strokeWidth={2} />
          ) : (
            <ChevronDown size={18} color={colors.ink} strokeWidth={2} />
          )}
        </Pressable>

        {categoryOpen && (
          <View role="radiogroup" style={[styles.field, styles.dropdown]}>
            {categories.length === 0 && (
              <Text style={[styles.categoryRow, styles.categoryText]}>
                {categoriesError ? "Kunne ikke hente kategorier." : "Henter kategorier…"}
              </Text>
            )}
            {categories.map(({ id, name: category }, i) => {
              const selected = draft.categoryId === id;
              return (
                <Pressable
                  key={id}
                  onPress={() => {
                    updateDraft({ categoryId: id, category });
                    setCategoryOpen(false);
                  }}
                  role="radio"
                  aria-checked={selected}
                  style={({ pressed }) => [
                    styles.categoryRow,
                    i > 0 && styles.categoryDivider,
                    selected && styles.categorySelected,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.categoryText}>{category}</Text>
                  {selected && (
                    <Check size={18} color={colors.green} strokeWidth={2} />
                  )}
                </Pressable>
              );
            })}
          </View>
        )}

        <FieldLabel optional>KENDETEGN</FieldLabel>
        <View
          {...fieldLayout("description")}
          style={[styles.field, styles.textareaWrap]}
        >
          <TextInput
            onFocus={fieldFocus("description")}
            style={styles.textarea}
            value={draft.description}
            onChangeText={(description) => updateDraft({ description })}
            placeholder="Fx farve, mærke, klistermærker eller ridser"
            placeholderTextColor={colors.textMuted}
            multiline
            maxLength={DESCRIPTION_MAX}
            textAlignVertical="top"
          />
          <Text style={styles.counter}>
            {draft.description.length}/{DESCRIPTION_MAX}
          </Text>
        </View>
      </ScrollView>

      <CreateStepFooter
        onBack={() => router.back()}
        onNext={() => router.push("/opret/sted")}
        nextDisabled={!canContinue}
      />
    </KeyboardAvoidingView>
  );
}

function FieldLabel({
  children,
  optional = false,
}: {
  children: string;
  optional?: boolean;
}) {
  return (
    <Text style={styles.label}>
      {children}
      {optional && <Text style={styles.labelOptional}> VALGFRIT</Text>}
    </Text>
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
    paddingBottom: 32,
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
  label: {
    marginTop: 22,
    marginBottom: 8,
    fontFamily: fonts.sansBold,
    fontSize: 11,
    letterSpacing: 1,
    color: colors.brownLight,
  },
  labelOptional: {
    fontFamily: fonts.sansMedium,
    fontSize: 9,
    color: colors.textMuted,
  },
  statusRow: {
    flexDirection: "row",
    gap: 12,
  },
  status: {
    flex: 1,
    height: 50,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  statusText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 15,
    color: colors.ink,
  },
  field: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  input: {
    height: 50,
    paddingHorizontal: 16,
    fontFamily: fonts.sans,
    fontSize: 15,
    color: colors.ink,
  },
  select: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    height: 50,
    paddingHorizontal: 14,
  },
  selectText: {
    flex: 1,
    fontFamily: fonts.sans,
    fontSize: 15,
    color: colors.ink,
  },
  placeholder: {
    color: colors.textMuted,
  },
  textareaWrap: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  textarea: {
    minHeight: 72,
    padding: 0,
    fontFamily: fonts.sans,
    fontSize: 15,
    lineHeight: 21,
    color: colors.ink,
  },
  counter: {
    alignSelf: "flex-end",
    fontFamily: fonts.sans,
    fontSize: 10,
    color: colors.textMuted,
  },
  dropdown: {
    marginTop: 6,
    overflow: "hidden",
  },
  categoryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 46,
    paddingHorizontal: 16,
  },
  categoryDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  categorySelected: {
    backgroundColor: colors.page,
  },
  categoryText: {
    fontFamily: fonts.sans,
    fontSize: 15,
    color: colors.ink,
  },
  pressed: {
    opacity: 0.75,
  },
});
