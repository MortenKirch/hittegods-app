import { router } from "expo-router";
import { ChevronDown, SlidersHorizontal } from "lucide-react-native";
import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { ItemCard } from "@/components/items/item-card";
import { SearchField } from "@/components/ui/search-field";
import { colors, fonts } from "@/constants/theme";
import {
  countFilters,
  filtersToQuery,
  useItemFilters,
  type ItemFilters,
} from "@/context/item-filters";
import { NETWORK, useOrganization } from "@/context/organization";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useItemList } from "@/hooks/use-item-list";

const STATUS_FILTERS: { value: ItemFilters["status"]; label: string }[] = [
  { value: "alle", label: "Alle" },
  { value: "tabt", label: "Tabt" },
  { value: "fundet", label: "Fundet" },
];

/** How many items are fetched at a time while scrolling. */
const PAGE_SIZE = 10;

export default function GenstandeScreen() {
  const [newestFirst, setNewestFirst] = useState(true);
  // Shared with the "Filtre" screen, so the status chips here and there agree.
  // The search text is shared, so the front page's search can fill it in.
  const { filters, setFilters, search: query, setSearch: setQuery } = useItemFilters();
  const { current: organization } = useOrganization();
  const status = filters.status;
  const setStatus = (value: ItemFilters["status"]) => setFilters({ ...filters, status: value });
  const filterCount = countFilters(filters);

  // Filtering, searching and sorting happen in the backend, so they also
  // cover the items that haven't been fetched yet.
  const search = useDebouncedValue(query);
  const { items, total, loading, loadingMore, error, loadMore, reload } =
    useItemList(
      {
        ...filtersToQuery(filters),
        search,
        sort: newestFirst ? "newest" : "oldest",
        // With an organization chosen, only the items inside its area.
        organization: organization.id === NETWORK.id ? undefined : organization.id,
      },
      PAGE_SIZE,
    );

  const header = (
    <View style={styles.header}>
      <Text style={styles.eyebrow}>FIND DET DU MANGLER</Text>
      <Text style={styles.title}>Genstande</Text>

      <View style={styles.search}>
        <SearchField value={query} onChangeText={setQuery} />
      </View>

      <View style={styles.filters}>
        <View role="radiogroup" style={styles.chips}>
          {STATUS_FILTERS.map((f) => {
            const selected = f.value === status;
            return (
              <Pressable
                key={f.value}
                onPress={() => setStatus(f.value)}
                role="radio"
                aria-checked={selected}
                style={({ pressed }) => [
                  styles.chip,
                  selected && styles.chipSelected,
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[styles.chipText, selected && styles.chipTextSelected]}
                >
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          onPress={() => router.push("/filtre")}
          accessibilityRole="button"
          accessibilityLabel={
            filterCount > 0 ? `Filtre, ${filterCount} valgt` : "Filtre"
          }
          style={({ pressed }) => [
            styles.filterButton,
            filterCount > 0 && styles.filterButtonActive,
            pressed && styles.pressed,
          ]}
        >
          <SlidersHorizontal size={18} color={colors.ink} strokeWidth={1.75} />
          <Text style={styles.filterButtonText}>
            {filterCount > 0 ? `Filtre (${filterCount})` : "Filtre"}
          </Text>
        </Pressable>
      </View>

      <View style={styles.resultsRow}>
        <Text style={styles.count}>
          {loading ? " " : `${total} ${total === 1 ? "genstand" : "genstande"}`}
        </Text>
        <Pressable
          onPress={() => setNewestFirst((v) => !v)}
          hitSlop={8}
          accessibilityRole="button"
          style={({ pressed }) => [styles.sort, pressed && styles.pressed]}
        >
          <Text style={styles.sortText}>
            {newestFirst ? "Nyeste først" : "Ældste først"}
          </Text>
          <ChevronDown size={14} color={colors.ink} strokeWidth={2} />
        </Pressable>
      </View>
    </View>
  );

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      data={items}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <ItemCard
          item={item}
          variant="detailed"
          onPress={() => router.push(`/genstand/${item.id}`)}
        />
      )}
      ItemSeparatorComponent={Separator}
      ListHeaderComponent={header}
      // Fetch the next 10 when the user is half a screen from the bottom.
      onEndReached={loadMore}
      onEndReachedThreshold={0.5}
      ListFooterComponent={
        loadingMore ? (
          <ActivityIndicator style={styles.footer} color={colors.brownLight} />
        ) : undefined
      }
      ListEmptyComponent={
        loading ? (
          <ActivityIndicator style={styles.footer} color={colors.brownLight} />
        ) : error ? (
          <View style={styles.footer}>
            <Text style={styles.empty}>Kunne ikke hente genstande.</Text>
            <Pressable onPress={reload} accessibilityRole="button" hitSlop={8}>
              <Text style={styles.retryText}>Prøv igen</Text>
            </Pressable>
          </View>
        ) : (
          <Text style={styles.empty}>Ingen genstande matcher din søgning.</Text>
        )
      }
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    />
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.page,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 28,
    // Leave room for the raised camera button in the tab bar.
    paddingBottom: 56,
  },
  header: {
    marginBottom: 14,
  },
  eyebrow: {
    fontFamily: fonts.sansBold,
    fontSize: 12,
    letterSpacing: 1.6,
    color: colors.red,
  },
  title: {
    marginTop: 10,
    fontFamily: fonts.serif,
    fontSize: 40,
    color: colors.ink,
  },
  search: {
    marginTop: 18,
  },
  filters: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginTop: 14,
  },
  chips: {
    flexDirection: "row",
    gap: 6,
  },
  chip: {
    height: 32,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  chipSelected: {
    borderColor: colors.brownLight,
    backgroundColor: colors.brownLight,
  },
  chipText: {
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    color: colors.ink,
  },
  chipTextSelected: {
    fontFamily: fonts.sansSemiBold,
    color: colors.white,
  },
  filterButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  filterButtonActive: {
    borderColor: colors.brownLight,
  },
  filterButtonText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 14,
    color: colors.ink,
  },
  resultsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 18,
  },
  count: {
    fontFamily: fonts.sans,
    fontSize: 12,
    color: colors.textMuted,
  },
  sort: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  sortText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 12,
    color: colors.ink,
  },
  pressed: {
    opacity: 0.7,
  },
  separator: {
    height: 12,
  },
  empty: {
    marginTop: 24,
    textAlign: "center",
    fontFamily: fonts.sans,
    fontSize: 14,
    color: colors.textMuted,
  },
  footer: {
    marginTop: 24,
    alignItems: "center",
    gap: 8,
  },
  retryText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 14,
    color: colors.brownLight,
  },
});
