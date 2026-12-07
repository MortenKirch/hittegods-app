import DateTimePicker, {
  DateTimePickerAndroid,
} from "@react-native-community/datetimepicker";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Search,
} from "lucide-react-native";
import { useState, type ReactNode } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PopupSheet } from "@/components/ui/popup-sheet";
import { colors, fonts } from "@/constants/theme";
import {
  filtersToQuery,
  NO_FILTERS,
  useItemFilters,
  type DateFilter,
  type ItemFilters,
} from "@/context/item-filters";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useFilterOptions, useMatchCount } from "@/hooks/use-filter-options";

const STATUSES: { value: ItemFilters["status"]; label: string }[] = [
  { value: "alle", label: "Alle" },
  { value: "tabt", label: "Tabt" },
  { value: "fundet", label: "Fundet" },
];

const DATES: { value: Exclude<DateFilter, "period">; label: string }[] = [
  { value: "all", label: "Alle datoer" },
  { value: "today", label: "I dag" },
  { value: "7d", label: "Seneste 7 dage" },
  { value: "30d", label: "Seneste 30 dage" },
];

const dayFormat = new Intl.DateTimeFormat("da-DK", {
  day: "numeric",
  month: "short",
  year: "numeric",
});
function toggle(list: string[], value: string) {
  return list.includes(value)
    ? list.filter((v) => v !== value)
    : [...list, value];
}

export default function FiltersScreen() {
  const insets = useSafeAreaInsets();
  const { filters, setFilters } = useItemFilters();
  const { regions, cities } = useFilterOptions();

  const [draft, setDraft] = useState(filters);
  const update = (patch: Partial<ItemFilters>) =>
    setDraft((d) => ({ ...d, ...patch }));

  const [citySearch, setCitySearch] = useState("");
  const [pickingDate, setPickingDate] = useState<"from" | "to" | null>(null);

  const count = useMatchCount(
    useDebouncedValue(JSON.stringify(filtersToQuery(draft)), 250),
  );

  const apply = () => {
    setFilters(draft);
    router.back();
  };

  const choosePeriod = () =>
    update({
      date: "period",

      periodFrom:
        draft.periodFrom ??
        new Date(Date.now() - 30 * 86_400_000).toISOString(),
      periodTo: draft.periodTo ?? new Date().toISOString(),
    });

  const setPeriodDate = (which: "from" | "to", date: Date) =>
    update(
      which === "from"
        ? { periodFrom: date.toISOString() }
        : { periodTo: date.toISOString() },
    );

  const periodDate = (which: "from" | "to") =>
    new Date((which === "from" ? draft.periodFrom : draft.periodTo)!);

  const openDatePicker = (which: "from" | "to") => {
    const value = periodDate(which);
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value,
        mode: "date",
        maximumDate: new Date(),
        onValueChange: (_, date) => setPeriodDate(which, date),
      });
    } else {
      setPickingDate(which);
    }
  };

  // --- Cities ---------------------------------------------------------------

  const q = citySearch.trim().toLowerCase();
  const matchingCities = cities.filter(
    (city) =>
      !q ||
      city.name.toLowerCase().includes(q) ||
      city.postalCodes?.some((code) => code.startsWith(q)),
  );
  // Chosen cities are always shown first, even when they don't match the search.
  const shownCities = [
    ...draft.cities.map((name) => ({ name })),
    ...matchingCities.filter((city) => !draft.cities.includes(city.name)),
  ];

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />

      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Tilbage"
          hitSlop={8}
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}
        >
          <ArrowLeft size={22} color={colors.brownLight} strokeWidth={2} />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.title}>Filtre</Text>
          <Text style={styles.subtitle}>Tilpas din søgning</Text>
        </View>
        <Pressable
          onPress={() => setDraft(NO_FILTERS)}
          accessibilityRole="button"
          hitSlop={10}
        >
          <Text style={styles.reset}>Nulstil</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <Section title="STATUS">
          <View role="radiogroup" style={styles.segments}>
            {STATUSES.map(({ value, label }) => {
              const selected = draft.status === value;
              return (
                <Pressable
                  key={value}
                  onPress={() => update({ status: value })}
                  role="radio"
                  aria-checked={selected}
                  style={[styles.segment, selected && styles.segmentSelected]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      selected && styles.segmentTextSelected,
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Section>

        <Section title="DATO">
          <View role="radiogroup" style={styles.dateGrid}>
            {DATES.map(({ value, label }) => {
              const selected = draft.date === value;
              return (
                <Pressable
                  key={value}
                  onPress={() => update({ date: value })}
                  role="radio"
                  aria-checked={selected}
                  style={[
                    styles.card,
                    styles.dateOption,
                    selected && styles.cardSelected,
                  ]}
                >
                  <View
                    style={[styles.radio, selected && styles.radioSelected]}
                  >
                    {selected && (
                      <Check size={12} color={colors.white} strokeWidth={3} />
                    )}
                  </View>
                  <Text
                    style={[
                      styles.optionText,
                      selected && styles.optionTextSelected,
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            onPress={() =>
              draft.date === "period" ? update({ date: "all" }) : choosePeriod()
            }
            role="radio"
            aria-checked={draft.date === "period"}
            style={[
              styles.card,
              styles.periodToggle,
              draft.date === "period" && styles.cardSelected,
            ]}
          >
            <Text
              style={[
                styles.optionText,
                draft.date === "period" && styles.optionTextSelected,
              ]}
            >
              Vælg en periode
            </Text>
            {draft.date === "period" ? (
              <ChevronUp size={16} color={colors.ink} strokeWidth={2} />
            ) : (
              <ChevronDown size={16} color={colors.ink} strokeWidth={2} />
            )}
          </Pressable>

          {draft.date === "period" && (
            <View style={styles.periodRow}>
              {(["from", "to"] as const).map((which) => {
                const iso =
                  which === "from" ? draft.periodFrom : draft.periodTo;
                return (
                  <Pressable
                    key={which}
                    onPress={() => openDatePicker(which)}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.card,
                      styles.periodDate,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.periodLabel}>
                      {which === "from" ? "FRA" : "TIL"}
                    </Text>
                    <Text style={styles.periodValue}>
                      {iso ? dayFormat.format(new Date(iso)) : "Vælg dato"}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        </Section>

        <Section title="REGION">
          {regions.map((region, i) => {
            const checked = draft.regions.includes(region.name);
            return (
              <Pressable
                key={region.name}
                onPress={() =>
                  update({ regions: toggle(draft.regions, region.name) })
                }
                role="checkbox"
                aria-checked={checked}
                style={[styles.regionRow, i > 0 && styles.regionDivider]}
              >
                <View
                  style={[styles.checkbox, checked && styles.checkboxChecked]}
                >
                  {checked && (
                    <Check size={14} color={colors.white} strokeWidth={3} />
                  )}
                </View>
                <Text style={styles.regionName}>{region.name}</Text>
                <Text style={styles.regionCount}>{region.count}</Text>
              </Pressable>
            );
          })}
        </Section>

        <Section title="BY ELLER POSTNUMMER" last>
          <View style={[styles.card, styles.citySearch]}>
            <Search size={18} color={colors.textMuted} strokeWidth={2} />
            <TextInput
              style={styles.citySearchInput}
              value={citySearch}
              onChangeText={setCitySearch}
              placeholder="Søg efter by eller postnummer"
              placeholderTextColor={colors.textMuted}
              autoCorrect={false}
              returnKeyType="search"
            />
          </View>
          <View style={styles.chips}>
            {shownCities.map(({ name }) => {
              const selected = draft.cities.includes(name);
              return (
                <Pressable
                  key={name}
                  onPress={() => update({ cities: toggle(draft.cities, name) })}
                  role="checkbox"
                  aria-checked={selected}
                  style={[styles.chip, selected && styles.chipSelected]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      selected && styles.chipTextSelected,
                    ]}
                  >
                    {name}
                  </Text>
                </Pressable>
              );
            })}
            {shownCities.length === 0 && q !== "" && (
              <Text style={styles.noCities}>
                Ingen genstande i en by, der matcher.
              </Text>
            )}
          </View>
        </Section>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        <Pressable
          onPress={() => setDraft(NO_FILTERS)}
          accessibilityRole="button"
          style={({ pressed }) => [styles.clear, pressed && styles.pressed]}
        >
          <Text style={styles.clearText}>Ryd alle</Text>
        </Pressable>
        <Pressable
          onPress={apply}
          accessibilityRole="button"
          style={({ pressed }) => [styles.show, pressed && styles.pressed]}
        >
          <Text style={styles.showText}>
            {count === null
              ? "Vis genstande"
              : `Vis ${count} ${count === 1 ? "genstand" : "genstande"}`}
          </Text>
        </Pressable>
      </View>

      {Platform.OS === "ios" && (
        <PopupSheet
          visible={pickingDate !== null}
          onClose={() => setPickingDate(null)}
        >
          {pickingDate && (
            <DateTimePicker
              value={periodDate(pickingDate)}
              mode="date"
              display="inline"
              locale="da-DK"
              maximumDate={new Date()}
              accentColor={colors.brownLight}
              themeVariant="light"
              onValueChange={(_, date) => {
                setPeriodDate(pickingDate, date);
                setPickingDate(null);
              }}
            />
          )}
        </PopupSheet>
      )}
    </View>
  );
}

function Section({
  title,
  last = false,
  children,
}: {
  title: string;
  last?: boolean;
  children: ReactNode;
}) {
  return (
    <View style={[styles.section, !last && styles.sectionDivider]}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.page,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.cream,
  },
  back: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.chip,
  },
  headerText: {
    flex: 1,
    alignItems: "center",
  },
  title: {
    fontFamily: fonts.serifBold,
    fontSize: 22,
    color: colors.ink,
  },
  subtitle: {
    marginTop: 2,
    fontFamily: fonts.sans,
    fontSize: 11,
    color: colors.textMuted,
  },
  reset: {
    fontFamily: fonts.sansBold,
    fontSize: 13,
    color: colors.copper,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  section: {
    paddingVertical: 24,
  },
  sectionDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sectionTitle: {
    marginBottom: 14,
    fontFamily: fonts.sansBold,
    fontSize: 12,
    letterSpacing: 1.4,
    color: colors.brownDark,
  },
  segments: {
    flexDirection: "row",
    padding: 4,
    borderRadius: 14,
    backgroundColor: colors.chip,
  },
  segment: {
    flex: 1,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
  },
  segmentSelected: {
    backgroundColor: colors.brownLight,
    boxShadow: "0 2px 6px rgba(54, 35, 27, 0.25)",
  },
  segmentText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 14,
    color: colors.textMuted,
  },
  segmentTextSelected: {
    color: colors.white,
  },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  cardSelected: {
    borderColor: colors.brown,
    backgroundColor: "#FBF6EF",
  },
  dateGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  dateOption: {
    flexBasis: "47%",
    flexGrow: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    height: 52,
    paddingHorizontal: 14,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: colors.handle,
    alignItems: "center",
    justifyContent: "center",
  },
  radioSelected: {
    borderColor: colors.brown,
    backgroundColor: colors.brown,
  },
  optionText: {
    fontFamily: fonts.sans,
    fontSize: 13,
    color: colors.textMuted,
  },
  optionTextSelected: {
    fontFamily: fonts.sansBold,
    color: colors.ink,
  },
  periodToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    height: 48,
    marginTop: 10,
    paddingHorizontal: 16,
  },
  periodRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 10,
  },
  periodDate: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  periodLabel: {
    fontFamily: fonts.sansBold,
    fontSize: 10,
    letterSpacing: 1.2,
    color: colors.textMuted,
  },
  periodValue: {
    marginTop: 4,
    fontFamily: fonts.sansSemiBold,
    fontSize: 14,
    color: colors.ink,
  },
  regionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 14,
  },
  regionDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.handle,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white,
  },
  checkboxChecked: {
    borderColor: colors.brownLight,
    backgroundColor: colors.brownLight,
  },
  regionName: {
    flex: 1,
    fontFamily: fonts.sans,
    fontSize: 15,
    color: colors.ink,
  },
  regionCount: {
    fontFamily: fonts.sans,
    fontSize: 11,
    color: colors.textMuted,
  },
  citySearch: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    height: 52,
    paddingHorizontal: 16,
  },
  citySearchInput: {
    flex: 1,
    height: "100%",
    fontFamily: fonts.sans,
    fontSize: 14,
    color: colors.ink,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 14,
  },
  chip: {
    height: 36,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  chipSelected: {
    borderColor: colors.brownLight,
    backgroundColor: colors.brownLight,
  },
  chipText: {
    fontFamily: fonts.sans,
    fontSize: 12,
    color: colors.ink,
  },
  chipTextSelected: {
    fontFamily: fonts.sansSemiBold,
    color: colors.white,
  },
  noCities: {
    fontFamily: fonts.sans,
    fontSize: 13,
    color: colors.textMuted,
  },
  footer: {
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.cream,
  },
  clear: {
    height: 58,
    paddingHorizontal: 30,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  clearText: {
    fontFamily: fonts.sansBold,
    fontSize: 15,
    color: colors.ink,
  },
  show: {
    flex: 1,
    height: 58,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: colors.brownLight,
    boxShadow: "0 6px 14px rgba(54, 35, 27, 0.25)",
  },
  showText: {
    fontFamily: fonts.sansBold,
    fontSize: 15,
    color: colors.white,
  },
  pressed: {
    opacity: 0.8,
  },
});
