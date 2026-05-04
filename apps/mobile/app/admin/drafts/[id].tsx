import { Stack, useLocalSearchParams, router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { trpc } from "@pyq/api-client";
import { AppButton } from "../../../src/components/AppButton";
import { LoadingOverlay } from "../../../src/components/LoadingOverlay";
import { Screen } from "../../../src/components/Screen";
import { TextField } from "../../../src/components/TextField";
import { useAppTheme } from "../../../src/theme/colors";

export default function EditDraftQuestionPaperScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const questionSetId = String(id);
  const { colors } = useAppTheme();
  const utils = trpc.useUtils();
  const [examName, setExamName] = useState("");
  const [year, setYear] = useState("");
  const [setCode, setSetCode] = useState("");
  const [actionState, setActionState] = useState<{ title: string; message: string } | null>(null);
  const paper = trpc.admin.getDraftQuestionPaper.useQuery({ questionSetId }, { enabled: Boolean(questionSetId) });
  const saveDraftSet = trpc.admin.saveDraftQuestionSet.useMutation();
  const deleteDraft = trpc.admin.deleteDraftQuestionSet.useMutation({
    onSuccess: () => router.replace("/admin/drafts")
  });

  useEffect(() => {
    if (!paper.data) return;
    setExamName(paper.data.paper.examName);
    setYear(String(paper.data.paper.year));
    setSetCode(paper.data.paper.setCode);
  }, [paper.data]);

  const questionCount = paper.data?.questions.length ?? 0;
  const canSavePaper = questionCount > 0;

  async function savePaperDetails() {
    if (!paper.data || questionCount === 0) return;

    setActionState({
      title: "Saving draft",
      message: "Updating the paper details."
    });
    try {
      await saveDraftSet.mutateAsync({
        questionSetId,
        examName,
        year: Number(year),
        setCode,
        questions: paper.data.questions
      });
      await utils.admin.getDraftQuestionPaper.invalidate({ questionSetId });
      await utils.admin.listDraftQuestionPapers.invalidate();
    } finally {
      setActionState(null);
    }
  }

  async function deleteDraftPaper() {
    setActionState({
      title: "Deleting draft",
      message: "Removing this draft paper and all of its questions."
    });
    try {
      await deleteDraft.mutateAsync({ questionSetId });
      await utils.admin.listDraftQuestionPapers.invalidate();
    } finally {
      setActionState(null);
    }
  }

  return (
    <View style={styles.root}>
      <Screen scroll contentStyle={styles.container}>
        <Stack.Screen options={{ headerRight: () => null }} />
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>{paper.data?.paper.examName ?? "Draft paper"}</Text>
          <Text style={[styles.subtitle, { color: colors.mutedText }]}>Manage paper details here. Review and edit extracted questions in the dedicated workspace.</Text>
        </View>

        <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.panelHeader}>
            <Text style={[styles.panelTitle, { color: colors.text }]}>Paper details</Text>
            <Pressable
              accessibilityRole="button"
              disabled={Boolean(actionState)}
              onPress={() => void deleteDraftPaper()}
              style={({ pressed }) => [
                styles.iconAction,
                {
                  borderColor: colors.danger,
                  opacity: actionState ? 0.45 : pressed ? 0.72 : 1
                }
              ]}
            >
              <Text style={styles.iconActionEmoji}>🗑</Text>
              <Text style={[styles.iconActionText, { color: colors.danger }]}>Delete</Text>
            </Pressable>
          </View>
          <TextField label="Paper name" value={examName} onChangeText={setExamName} />
          <View style={styles.twoColumns}>
            <View style={styles.flex}>
              <TextField label="Year" value={year} onChangeText={setYear} keyboardType="number-pad" />
            </View>
            <View style={styles.flex}>
              <TextField label="Set" value={setCode} onChangeText={setSetCode} />
            </View>
          </View>
          <Text style={[styles.meta, { color: colors.mutedText }]}>{questionCount} question{questionCount === 1 ? "" : "s"} in this draft</Text>
          <AppButton title="Save paper details" disabled={!canSavePaper || Boolean(actionState)} onPress={() => void savePaperDetails()} />
          {!canSavePaper ? <Text style={[styles.warning, { color: colors.mutedText }]}>Save becomes available after the draft has at least one question.</Text> : null}
          {saveDraftSet.error ? <Text style={[styles.warning, { color: colors.danger }]}>{saveDraftSet.error.message}</Text> : null}
          {deleteDraft.error ? <Text style={[styles.warning, { color: colors.danger }]}>{deleteDraft.error.message}</Text> : null}
        </View>

        <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.panelTitle, { color: colors.text }]}>Question workspace</Text>
          <Text style={[styles.subtitle, { color: colors.mutedText }]}>Open the dedicated question page to review, paginate, extract more pages, save, export, and publish.</Text>
          <AppButton title="Open question workspace" onPress={() => router.push(`/admin/draft-questions/${questionSetId}`)} />
        </View>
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
  panel: { borderRadius: 8, borderWidth: 1, gap: 12, padding: 16 },
  panelHeader: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", gap: 12 },
  panelTitle: { fontSize: 18, fontWeight: "800" },
  iconAction: {
    alignItems: "center",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 10
  },
  iconActionEmoji: { fontSize: 14 },
  iconActionText: { fontSize: 14, fontWeight: "700" },
  twoColumns: { flexDirection: "row", gap: 12 },
  flex: { flex: 1 },
  meta: { fontSize: 14, fontWeight: "700" },
  warning: { fontSize: 14, fontWeight: "700" }
});
