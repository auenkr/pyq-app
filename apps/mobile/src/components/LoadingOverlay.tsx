import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useAppTheme } from "../theme/colors";

type Props = {
  title: string;
  message: string;
};

export function LoadingOverlay({ title, message }: Props) {
  const { colors } = useAppTheme();

  return (
    <View style={[styles.overlay, { backgroundColor: colors.background + "E8" }]}>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
        <Text style={[styles.message, { color: colors.mutedText }]}>{message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    padding: 24
  },
  card: {
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
    maxWidth: 360,
    paddingHorizontal: 24,
    paddingVertical: 28,
    width: "100%"
  },
  title: {
    fontSize: 20,
    fontWeight: "800",
    textAlign: "center"
  },
  message: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center"
  }
});
