import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { trpc } from "@pyq/api-client";
import { AppButton } from "../../src/components/AppButton";
import { Screen } from "../../src/components/Screen";
import { useAppTheme } from "../../src/theme/colors";

export default function AdminHomeScreen() {
  const { colors } = useAppTheme();
  const drafts = trpc.admin.listDraftQuestionPapers.useQuery();
  const published = trpc.admin.listPublishedQuestionPapers.useQuery();
  const totalDrafts = drafts.data?.length ?? 0;
  const totalPublished = published.data?.length ?? 0;
  const totalQuestions = drafts.data?.reduce((sum, draft) => sum + Number(draft.questionCount), 0) ?? 0;

  return (
    <Screen contentStyle={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Admin workspace</Text>
        <Text style={[styles.subtitle, { color: colors.mutedText }]}>Import scanned papers, review extracted MCQs, and publish sets for practice.</Text>
      </View>

      <View style={[styles.stats, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.text }]}>{totalDrafts}</Text>
          <Text style={[styles.statLabel, { color: colors.mutedText }]}>Draft papers</Text>
        </View>
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.text }]}>{totalQuestions}</Text>
          <Text style={[styles.statLabel, { color: colors.mutedText }]}>Draft questions</Text>
        </View>
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.text }]}>{totalPublished}</Text>
          <Text style={[styles.statLabel, { color: colors.mutedText }]}>Published papers</Text>
        </View>
      </View>

      <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.panelTitle, { color: colors.text }]}>Question papers</Text>
        <Text style={[styles.subtitle, { color: colors.mutedText }]}>Create a new paper from scanned images, continue reviewing drafts, or move published papers back into drafts.</Text>
        <AppButton title="Import scanned paper" onPress={() => router.push("/admin/import")} />
        <AppButton title="Draft question papers" variant="secondary" onPress={() => router.push("/admin/drafts")} />
        <AppButton title="Published question papers" variant="secondary" onPress={() => router.push("/admin/published")} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center" },
  header: { gap: 6 },
  title: { fontSize: 28, fontWeight: "800" },
  subtitle: { fontSize: 15, lineHeight: 22 },
  stats: { borderRadius: 8, borderWidth: 1, flexDirection: "row", padding: 16 },
  statItem: { alignItems: "center", flex: 1, gap: 4 },
  statValue: { fontSize: 28, fontWeight: "800" },
  statLabel: { fontSize: 13, fontWeight: "700" },
  divider: { width: 1 },
  panel: { borderRadius: 8, borderWidth: 1, gap: 12, padding: 16 },
  panelTitle: { fontSize: 18, fontWeight: "800" }
});
