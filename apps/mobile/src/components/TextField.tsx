import { StyleSheet, Text, TextInput, type TextInputProps, View } from "react-native";
import { useAppTheme } from "../theme/colors";

type Props = TextInputProps & {
  label: string;
};

export function TextField({ label, style, placeholderTextColor, ...props }: Props) {
  const { colors } = useAppTheme();

  return (
    <View style={styles.wrapper}>
      <Text style={[styles.label, { color: colors.mutedText }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={placeholderTextColor ?? colors.mutedText}
        style={[
          styles.input,
          { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
          style
        ]}
        {...props}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 6
  },
  label: {
    fontSize: 13,
    fontWeight: "700"
  },
  input: {
    borderRadius: 8,
    borderWidth: 1,
    fontSize: 16,
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 12
  }
});
