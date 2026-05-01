import { Pressable, StyleSheet, Text, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import { useAppTheme } from "../theme/colors";

type Props = Omit<PressableProps, "style"> & {
  title: string;
  variant?: "primary" | "secondary" | "ghost";
  style?: StyleProp<ViewStyle>;
};

export function AppButton({ title, variant = "primary", disabled, style, ...props }: Props) {
  const { colors } = useAppTheme();
  const isPrimary = variant === "primary";
  const isGhost = variant === "ghost";
  const isSecondary = variant === "secondary";

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: isPrimary ? colors.primary : isGhost ? "transparent" : colors.surfaceMuted,
          borderColor: isPrimary ? colors.primary : colors.border,
          opacity: disabled ? 0.45 : pressed ? 0.78 : 1
        },
        style
      ]}
      {...props}
    >
      <Text
        style={[
          styles.text,
          { color: isPrimary ? colors.primaryText : isGhost ? colors.mutedText : isSecondary ? colors.text : colors.text }
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    borderRadius: 8,
    borderWidth: 1,
    minHeight: 48,
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingVertical: 12
  },
  text: {
    fontSize: 16,
    fontWeight: "700"
  }
});
