import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { trpc } from "@pyq/api-client";
import { AppButton } from "../../../src/components/AppButton";
import { LoadingOverlay } from "../../../src/components/LoadingOverlay";
import { Screen } from "../../../src/components/Screen";
import { shareQuestionPaperPdf } from "../../../src/lib/question-paper-pdf";
import { useAppTheme } from "../../../src/theme/colors";

const QUESTIONS_PER_PAGE = 25;

export default function PublishedQuestionPaperDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const questionSetId = String(id);
  const { colors } = useAppTheme();
  const paper = trpc.admin.getPublishedQuestionPaper.useQuery({ questionSetId }, { enabled: Boolean(questionSetId) });
  const [actionState, setActionState] = useState<{ title: string; message: string } | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const totalQuestions = paper.data?.questions.length ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalQuestions / QUESTIONS_PER_PAGE));
  const pageStartIndex = (currentPage - 1) * QUESTIONS_PER_PAGE;
  const paginatedQuestions = paper.data?.questions.slice(pageStartIndex, pageStartIndex + QUESTIONS_PER_PAGE) ?? [];

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [totalPages]);

  async function exportPdf() {
    if (!paper.data) return;

    setActionState({
      title: "Exporting PDF",
      message: "Generating a question paper with the answer key page."
    });
    try {
      await shareQuestionPaperPdf({
        examName: paper.data.paper.examName,
        year: paper.data.paper.year,
        setCode: paper.data.paper.setCode,
        questions: paper.data.questions
      });
    } finally {
      setActionState(null);
    }
  }

  return (
    <View style={styles.root}>
      <Screen scroll contentStyle={styles.container}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>{paper.data?.paper.examName ?? "Published paper"}</Text>
          <Text style={[styles.subtitle, { color: colors.mutedText }]}>Year {paper.data?.paper.year ?? "-"} - Set {paper.data?.paper.setCode ?? "-"}</Text>
          <AppButton title="Export PDF" variant="secondary" disabled={!paper.data?.questions.length || Boolean(actionState)} onPress={() => void exportPdf()} />
        </View>

        {paper.data?.questions.length ? (
          <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.paginationRow}>
              <Text style={[styles.paginationText, { color: colors.text }]}>
                Questions {pageStartIndex + 1}-{Math.min(pageStartIndex + paginatedQuestions.length, totalQuestions)} of {totalQuestions}
              </Text>
              <Text style={[styles.paginationText, { color: colors.mutedText }]}>Page {currentPage}/{totalPages}</Text>
            </View>
            <View style={styles.paginationActions}>
              <AppButton title="Previous 25" variant="secondary" disabled={currentPage === 1} onPress={() => setCurrentPage((page) => Math.max(1, page - 1))} style={styles.paginationButton} />
              <AppButton title="Next 25" variant="secondary" disabled={currentPage === totalPages} onPress={() => setCurrentPage((page) => Math.min(totalPages, page + 1))} style={styles.paginationButton} />
            </View>
          </View>
        ) : null}

        {paper.data?.questions.length ? paginatedQuestions.map((question, index) => (
          <View key={question.id} style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.panelTitle, { color: colors.text }]}>Question {pageStartIndex + index + 1}</Text>
            <Text style={[styles.questionText, { color: colors.text }]}>{question.questionText}</Text>
            <View style={styles.options}>
              <Text style={[styles.optionText, { color: colors.text }]}>A. {question.optionA}</Text>
              <Text style={[styles.optionText, { color: colors.text }]}>B. {question.optionB}</Text>
              <Text style={[styles.optionText, { color: colors.text }]}>C. {question.optionC}</Text>
              <Text style={[styles.optionText, { color: colors.text }]}>D. {question.optionD}</Text>
            </View>
            <Text style={[styles.answer, { color: colors.success }]}>Correct answer: {question.correctOption}</Text>
          </View>
        )) : (
          <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.questionText, { color: colors.mutedText }]}>No questions found for this published paper.</Text>
          </View>
        )}

        {paper.error ? <Text style={[styles.error, { color: colors.danger }]}>{paper.error.message}</Text> : null}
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
  panelTitle: { fontSize: 18, fontWeight: "800" },
  paginationRow: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", gap: 12 },
  paginationText: { fontSize: 14, fontWeight: "700" },
  paginationActions: { flexDirection: "row", gap: 10 },
  paginationButton: { flex: 1 },
  questionText: { fontSize: 16, lineHeight: 24 },
  options: { gap: 8 },
  optionText: { fontSize: 15, lineHeight: 22 },
  answer: { fontSize: 14, fontWeight: "800" },
  error: { fontSize: 14, fontWeight: "700" }
});
