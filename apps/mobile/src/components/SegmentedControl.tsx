import { Pressable, StyleSheet, Text, View } from "react-native";
import { useAppTheme } from "../theme/colors";

type Option<T extends string | number> = {
  label: string;
  value: T;
};

type Props<T extends string | number> = {
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
};

export function SegmentedControl<T extends string | number>({ value, options, onChange }: Props<T>) {
  const { colors } = useAppTheme();

  return (
    <View style={[styles.root, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={String(option.value)}
            accessibilityRole="button"
            onPress={() => onChange(option.value)}
            style={[styles.item, active && { backgroundColor: colors.surface }]}
          >
            <Text style={[styles.text, { color: active ? colors.text : colors.mutedText }]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    padding: 3
  },
  item: {
    alignItems: "center",
    borderRadius: 6,
    flex: 1,
    minHeight: 42,
    justifyContent: "center",
    paddingHorizontal: 10
  },
  text: {
    fontSize: 14,
    fontWeight: "700"
  }
});
