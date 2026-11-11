import DateTimePicker, {
  DateTimePickerAndroid,
} from "@react-native-community/datetimepicker";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { CalendarDays, LocateFixed } from "lucide-react-native";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";

import { CreateStepFooter } from "@/components/create-item/create-step-footer";
import { CreateStepHeader } from "@/components/create-item/create-step-header";
import { PopupSheet } from "@/components/ui/popup-sheet";
import { colors, fonts } from "@/constants/theme";
import {
  useCreateItemDraft,
  type CreateItemDraft,
} from "@/context/create-item-draft";
import { useScrollToFocusedField } from "@/hooks/use-keyboard";
import { usePrefillLocation } from "@/hooks/use-prefill-location";

const dateFormat = new Intl.DateTimeFormat("da-DK", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

type TextField = "address" | "region" | "postalCode" | "city";

/** Where and when the item was found or lost. */
export default function PlaceAndDateScreen() {
  const { draft, updateDraft } = useCreateItemDraft();
  const { locating, locate } = usePrefillLocation();
  const { scrollRef, fieldLayout, fieldFocus } = useScrollToFocusedField();
  const [datePickerOpen, setDatePickerOpen] = useState(false);

  const date = new Date(draft.date);
  const setDate = (d: Date) => updateDraft({ date: d.toISOString() });

  const openDatePicker = () => {
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: date,
        mode: "date",
        maximumDate: new Date(),
        onValueChange: (_, d) => setDate(d),
      });
    } else {
      setDatePickerOpen(true);
    }
  };

  const canContinue = draft.address.trim() !== "" && draft.city.trim() !== "";

  const field = (
    name: TextField,
    label: string,
    props: TextInputProps = {},
  ) => (
    <View {...fieldLayout(name)}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        value={draft[name]}
        onChangeText={(value) =>
          updateDraft({ [name]: value } as Partial<CreateItemDraft>)
        }
        onFocus={fieldFocus(name)}
        placeholderTextColor={colors.textMuted}
        {...props}
      />
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <StatusBar style="dark" />
      <CreateStepHeader step={4} />

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <Text style={styles.eyebrow}>STED & DATO</Text>
        <Text style={styles.title}>Hvor og hvornår?</Text>
        <Text style={styles.description}>
          Angiv hvor og hvornår genstanden blev fundet eller mistet.
        </Text>

        <Pressable
          onPress={locate}
          disabled={locating}
          hitSlop={8}
          accessibilityRole="button"
          style={({ pressed }) => [styles.locate, pressed && styles.pressed]}
        >
          {locating ? (
            <ActivityIndicator size="small" color={colors.brown} />
          ) : (
            <LocateFixed size={16} color={colors.brown} strokeWidth={2} />
          )}
          <Text style={styles.locateText}>
            {locating ? "Henter din lokation…" : "Brug min lokation"}
          </Text>
        </Pressable>

        <View style={styles.fields}>
          {field("address", "ADRESSE", {
            placeholder: "Fx Hack Kampmanns Plads 2",
            autoComplete: "street-address",
            textContentType: "fullStreetAddress",
          })}
          {field("region", "REGION", { placeholder: "Fx Midtjylland" })}
          {field("postalCode", "POSTNUMMER", {
            placeholder: "Fx 8000",
            keyboardType: "number-pad",
            maxLength: 4,
            autoComplete: "postal-code",
            textContentType: "postalCode",
          })}
          {field("city", "BY", {
            placeholder: "Fx Aarhus",
            autoComplete: "address-line2",
            textContentType: "addressCity",
          })}

          <View>
            <Text style={styles.label}>DATO</Text>
            <Pressable
              onPress={openDatePicker}
              accessibilityRole="button"
              accessibilityLabel={`Dato: ${dateFormat.format(date)}`}
              style={({ pressed }) => [
                styles.input,
                styles.dateField,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.dateText}>{dateFormat.format(date)}</Text>
              <CalendarDays size={18} color={colors.brown} strokeWidth={1.75} />
            </Pressable>
          </View>
        </View>
      </ScrollView>

      <CreateStepFooter
        onBack={() => router.back()}
        onNext={() => router.push("/opret/oversigt")}
        nextDisabled={!canContinue}
      />

      {Platform.OS === "ios" && (
        <PopupSheet
          visible={datePickerOpen}
          onClose={() => setDatePickerOpen(false)}
        >
          <DateTimePicker
            value={date}
            mode="date"
            display="inline"
            locale="da-DK"
            maximumDate={new Date()}
            accentColor={colors.brownLight}
            themeVariant="light"
            onValueChange={(_, d) => {
              setDate(d);
              setDatePickerOpen(false);
            }}
          />
        </PopupSheet>
      )}
    </KeyboardAvoidingView>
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
  locate: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    marginTop: 14,
  },
  locateText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 13,
    color: colors.brown,
  },
  fields: {
    gap: 14,
    marginTop: 10,
  },
  label: {
    marginBottom: 8,
    fontFamily: fonts.sansBold,
    fontSize: 11,
    letterSpacing: 1,
    color: colors.brownLight,
  },
  input: {
    height: 50,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    fontFamily: fonts.sans,
    fontSize: 15,
    color: colors.ink,
  },
  dateField: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dateText: {
    fontFamily: fonts.sans,
    fontSize: 15,
    color: colors.ink,
  },
  map: {
    height: 140,
    marginTop: 4,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#E9E1D6",
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  road: {
    position: "absolute",
    height: 6,
    backgroundColor: "rgba(255, 255, 255, 0.75)",
  },
  roadA: {
    width: "140%",
    top: "38%",
    transform: [{ rotate: "-12deg" }],
  },
  roadB: {
    width: "140%",
    top: "70%",
    transform: [{ rotate: "18deg" }],
  },
  roadC: {
    width: "90%",
    left: "40%",
    transform: [{ rotate: "75deg" }],
  },
  pinWrap: {
    alignItems: "center",
  },
  pin: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.copper,
    boxShadow: "0 3px 8px rgba(54, 35, 27, 0.3)",
  },
  pinTip: {
    width: 10,
    height: 10,
    marginTop: -6,
    backgroundColor: colors.copper,
    transform: [{ rotate: "45deg" }],
  },
  pinLabel: {
    maxWidth: 200,
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: colors.white,
  },
  pinLabelText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 11,
    color: colors.ink,
  },
  pressed: {
    opacity: 0.75,
  },
});
