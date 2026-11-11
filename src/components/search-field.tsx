import { Search } from "lucide-react-native";
import { StyleSheet, TextInput, View, type TextInputProps } from "react-native";

import { colors, fonts } from "@/constants/theme";

type Props = Omit<TextInputProps, "style">;

export function SearchField({
  placeholder = "Søg efter genstand, sted eller by",
  ...props
}: Props) {
  return (
    <View style={styles.container}>
      <Search size={20} color={colors.brown} strokeWidth={2} />
      <TextInput
        style={styles.input}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        returnKeyType="search"
        clearButtonMode="while-editing"
        {...props}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    height: 46,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cream,
  },
  input: {
    flex: 1,
    height: "100%",
    fontFamily: fonts.sans,
    fontSize: 15,
    color: colors.ink,
  },
});
