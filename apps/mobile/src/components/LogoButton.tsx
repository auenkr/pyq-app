import { StyleSheet, Text, View } from "react-native";
import { useAppTheme } from "../theme/colors";

export function LogoButton() {
  const { colors } = useAppTheme();

  return (
    <View accessibilityLabel="PYQ logo" style={[styles.logo, { backgroundColor: colors.surface }]}>
      <Text style={[styles.logoText, { color: colors.text }]}>PYQ</Text>
      <Text style={[styles.logoSubtext, { color: colors.mutedText }]}>Practice previous year questions</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  logo: {
    alignItems: "center",
    borderRadius: 8,
    marginBottom: 24,
    padding: 16
  },
  logoText: {
    fontSize: 32,
    fontWeight: "700"
  },
  logoSubtext: {
    fontSize: 13,
    marginTop: 4
  }
});
