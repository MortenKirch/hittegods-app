import { router } from "expo-router";
import { Check, Paintbrush } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { OrganizationAvatar } from "@/components/layout/organization-avatar";
import { PopupSheet } from "@/components/ui/popup-sheet";
import { colors, fonts } from "@/constants/theme";
import {
  canCustomize,
  useOrganization,
  type Organization,
} from "@/context/organization";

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

      <Text style={styles.title}>Skift organisation</Text>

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
              <OrganizationAvatar organization={org} size={42} />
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

      {canCustomize(current) && (
        <Pressable
          onPress={() => {
            onClose();
            router.push({
              pathname: "/organisation/[id]",
              params: { id: current.id, tab: "udseende" },
            });
          }}
          accessibilityRole="button"
          style={({ pressed }) => [styles.customize, pressed && styles.pressed]}
        >
          <Paintbrush size={18} color={colors.brown} strokeWidth={2} />
          <Text style={styles.customizeText}>Tilpas {current.name}</Text>
        </Pressable>
      )}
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
  title: {
    marginTop: 8,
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
  customize: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 48,
    marginTop: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  customizeText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 14,
    color: colors.brown,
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
