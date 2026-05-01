import { router } from "expo-router";
import { Pressable, StyleSheet, Text } from "react-native";
import { useAppTheme } from "../theme/colors";

export function SettingsButton() {
  const { colors } = useAppTheme();

  return (
    <Pressable accessibilityLabel="Open profile settings" accessibilityRole="button" hitSlop={10} onPress={() => router.push("/profile")} style={styles.button}>
      {({ pressed }) => (
        <Text style={[styles.icon, { color: colors.text, opacity: pressed ? 0.72 : 1 }]}>⚙</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 36,
    minWidth: 36
  },
  icon: {
    fontSize: 22,
    fontWeight: "700"
  }
});
