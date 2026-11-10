import { Check, X } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { PopupSheet } from "@/components/popup-sheet";
import { colors, fonts } from "@/constants/theme";
import { useOrganization, type Organization } from "@/context/organization";

type Props = {
  visible: boolean;
  onClose: () => void;
};

export function OrganizationSwitcher({ visible, onClose }: Props) {
  const { organizations, current, setCurrentId } = useOrganization();

  const select = (org: Organization) => {
    setCurrentId(org.id);
    onClose();
  };

  return (
    <PopupSheet visible={visible} onClose={onClose}>
      <Text style={styles.eyebrow}>VISNING</Text>

      <View style={styles.titleRow}>
        <Text style={styles.title}>Skift organisation</Text>
        <Pressable
          onPress={onClose}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Luk"
          style={({ pressed }) => pressed && styles.pressed}
        >
          <X size={26} color={colors.ink} strokeWidth={1.75} />
        </Pressable>
      </View>

      <Text style={styles.description}>
        Vælg om du vil se hele netværket eller kun én organisation.
      </Text>

      <View role="radiogroup" style={styles.list}>
        {organizations.map((org) => {
          const selected = org.id === current.id;
          return (
            <Pressable
              key={org.id}
              onPress={() => select(org)}
              role="radio"
              aria-checked={selected}
              accessibilityLabel={org.name}
              style={({ pressed }) => [
                styles.row,
                selected && styles.rowSelected,
                pressed && styles.pressed,
              ]}
            >
              <View style={[styles.avatar, { backgroundColor: org.color }]}>
                <Text style={styles.avatarText}>{org.initials}</Text>
              </View>
              <Text style={styles.name} numberOfLines={1}>
                {org.name}
              </Text>
              {selected && (
                <Check size={26} color={colors.green} strokeWidth={2} />
              )}
            </Pressable>
          );
        })}
      </View>
    </PopupSheet>
  );
}

const styles = StyleSheet.create({
  eyebrow: {
    fontFamily: fonts.sansBold,
    fontSize: 12,
    letterSpacing: 1.6,
    color: colors.red,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginTop: 8,
  },
  title: {
    flexShrink: 1,
    fontFamily: fonts.serif,
    fontSize: 30,
    color: colors.ink,
  },
  description: {
    marginTop: 10,
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
  },
  list: {
    gap: 10,
    marginTop: 20,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    minHeight: 64,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  rowSelected: {
    borderWidth: 1.5,
    borderColor: colors.brown,
    backgroundColor: colors.page,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontFamily: fonts.sansBold,
    fontSize: 13,
    color: colors.white,
  },
  name: {
    flex: 1,
    fontFamily: fonts.serifBold,
    fontSize: 17,
    color: colors.ink,
  },
  pressed: {
    opacity: 0.7,
  },
});
