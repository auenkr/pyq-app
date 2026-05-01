import { PropsWithChildren, type RefObject } from "react";
import { ScrollView, StyleSheet, View, type ViewStyle } from "react-native";
import { useAppTheme } from "../theme/colors";

type Props = PropsWithChildren<{
  scroll?: boolean;
  contentStyle?: ViewStyle;
  scrollRef?: RefObject<ScrollView | null>;
}>;

export function Screen({ children, scroll = false, contentStyle, scrollRef }: Props) {
  const { colors } = useAppTheme();
  const style = [styles.content, contentStyle];

  if (scroll) {
    return (
      <ScrollView ref={scrollRef} style={[styles.root, { backgroundColor: colors.background }]} contentContainerStyle={style}>
        {children}
      </ScrollView>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={style}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1
  },
  content: {
    gap: 16,
    padding: 16
  }
});
