import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { trpc } from "@pyq/api-client";
import { AppButton } from "../../src/components/AppButton";
import { LoadingOverlay } from "../../src/components/LoadingOverlay";
import { Screen } from "../../src/components/Screen";
import { useAppTheme } from "../../src/theme/colors";

export default function PublishedQuestionPapersScreen() {
  const { colors } = useAppTheme();
  const utils = trpc.useUtils();
  const [actionState, setActionState] = useState<{ title: string; message: string } | null>(null);
  const published = trpc.admin.listPublishedQuestionPapers.useQuery();
  const moveToDraft = trpc.admin.movePublishedQuestionSetToDraft.useMutation();

  async function handleMoveToDraft(questionSetId: string) {
    setActionState({
      title: "Moving to drafts",
      message: "Changing this published paper back into a draft so you can edit it."
    });
    try {
      await moveToDraft.mutateAsync({ questionSetId });
      await utils.admin.listPublishedQuestionPapers.invalidate();
      await utils.admin.listDraftQuestionPapers.invalidate();
      router.push(`/admin/drafts/${questionSetId}`);
    } finally {
      setActionState(null);
    }
  }

  return (
    <View style={styles.root}>
      <Screen scroll contentStyle={styles.container}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>Published question papers</Text>
          <Text style={[styles.subtitle, { color: colors.mutedText }]}>Review published papers and move any paper back to drafts when it needs edits.</Text>
        </View>

        {published.data?.length ? published.data.map((paper) => (
          <View key={paper.id} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.cardHeader}>
              <View style={styles.flex}>
                <Text style={[styles.paperTitle, { color: colors.text }]}>{paper.examName}</Text>
                <Text style={[styles.subtitle, { color: colors.mutedText }]}>Year {paper.year} - Set {paper.setCode}</Text>
              </View>
              <View style={[styles.badge, { backgroundColor: colors.surfaceMuted }]}>
                <Text style={[styles.badgeText, { color: colors.text }]}>{Number(paper.questionCount)} Qs</Text>
              </View>
            </View>
            <Text style={[styles.meta, { color: colors.mutedText }]}>Status: {paper.status}</Text>
            <AppButton title="View questions" variant="secondary" onPress={() => router.push(`/admin/published/${paper.id}`)} />
            <AppButton title="Move to drafts" onPress={() => handleMoveToDraft(paper.id)} />
          </View>
        )) : (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.paperTitle, { color: colors.text }]}>No published papers</Text>
            <Text style={[styles.subtitle, { color: colors.mutedText }]}>Publish a paper first, or move back to draft from here when you need edits later.</Text>
            <AppButton title="Go to drafts" variant="secondary" onPress={() => router.push("/admin/drafts")} />
          </View>
        )}

        {moveToDraft.error ? <Text style={[styles.error, { color: colors.danger }]}>{moveToDraft.error.message}</Text> : null}
      </Screen>
      {actionState ? <LoadingOverlay title={actionState.title} message={actionState.message} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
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
  meta: { fontSize: 13, fontWeight: "700" },
  error: { fontSize: 14, fontWeight: "700" }
});
