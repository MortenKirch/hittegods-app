import { Image } from "expo-image";
import { StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "@/constants/theme";
import type { Organization } from "@/context/organization";

type Props = {
  organization: Organization;
  size?: number;
};

/** The organization's logo in a circle, or its initials when it has no logo. */
export function OrganizationAvatar({ organization, size = 42 }: Props) {
  return (
    <View
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: organization.logoUrl ? colors.white : organization.color,
        },
      ]}
    >
      {organization.logoUrl ? (
        <Image
          source={{ uri: organization.logoUrl }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          accessibilityLabel={`${organization.name} logo`}
        />
      ) : (
        <Text style={[styles.initials, { fontSize: size * 0.32 }]}>{organization.initials}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  initials: {
    fontFamily: fonts.sansBold,
    color: colors.white,
  },
});
