import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { trpc } from "@pyq/api-client";
import { AppButton } from "../../src/components/AppButton";
import { Screen } from "../../src/components/Screen";
import { useAppTheme } from "../../src/theme/colors";

export default function DraftQuestionPapersScreen() {
  const { colors } = useAppTheme();
  const drafts = trpc.admin.listDraftQuestionPapers.useQuery();

  return (
    <Screen scroll contentStyle={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Draft question papers</Text>
        <Text style={[styles.subtitle, { color: colors.mutedText }]}>Review draft papers before publishing them for clients.</Text>
        <AppButton title="View published papers" variant="secondary" onPress={() => router.push("/admin/published")} />
      </View>

      {drafts.data?.length ? drafts.data.map((draft) => (
        <View key={draft.id} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.cardHeader}>
            <View style={styles.flex}>
              <Text style={[styles.paperTitle, { color: colors.text }]}>{draft.examName}</Text>
              <Text style={[styles.subtitle, { color: colors.mutedText }]}>Year {draft.year} - Set {draft.setCode}</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: colors.surfaceMuted }]}>
              <Text style={[styles.badgeText, { color: colors.text }]}>{Number(draft.questionCount)} Qs</Text>
            </View>
          </View>
          <Text style={[styles.meta, { color: colors.mutedText }]}>Status: {draft.status}</Text>
          <AppButton title="Edit draft" onPress={() => router.push(`/admin/drafts/${draft.id}`)} />
        </View>
      )) : (
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.paperTitle, { color: colors.text }]}>No draft papers</Text>
          <Text style={[styles.subtitle, { color: colors.mutedText }]}>Import a scanned paper to create your first draft.</Text>
          <AppButton title="Import scanned paper" onPress={() => router.push("/admin/import")} />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 16, paddingBottom: 36 },
  header: { gap: 6 },
  title: { fontSize: 28, fontWeight: "800" },
  subtitle: { fontSize: 15, lineHeight: 22 },
  card: { borderRadius: 8, borderWidth: 1, gap: 10, padding: 16 },
  cardHeader: { alignItems: "center", flexDirection: "row", gap: 12 },
  flex: { flex: 1 },
  paperTitle: { fontSize: 18, fontWeight: "800" },
  badge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  badgeText: { fontSize: 13, fontWeight: "800" },
  meta: { fontSize: 13, fontWeight: "700" }
});
