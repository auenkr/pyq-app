import { useLocalSearchParams } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { trpc } from "@pyq/api-client";
import { Screen } from "../../../src/components/Screen";
import { useAppTheme } from "../../../src/theme/colors";

export default function PublishedQuestionPaperDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const questionSetId = String(id);
  const { colors } = useAppTheme();
  const paper = trpc.admin.getPublishedQuestionPaper.useQuery({ questionSetId }, { enabled: Boolean(questionSetId) });

  return (
    <Screen scroll contentStyle={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>{paper.data?.paper.examName ?? "Published paper"}</Text>
        <Text style={[styles.subtitle, { color: colors.mutedText }]}>Year {paper.data?.paper.year ?? "-"} - Set {paper.data?.paper.setCode ?? "-"}</Text>
      </View>

      {paper.data?.questions.length ? paper.data.questions.map((question, index) => (
        <View key={question.id} style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.panelTitle, { color: colors.text }]}>Question {index + 1}</Text>
          <Text style={[styles.questionText, { color: colors.text }]}>{question.questionText}</Text>
          <View style={styles.options}>
            <Text style={[styles.optionText, { color: colors.text }]}>A. {question.optionA}</Text>
            <Text style={[styles.optionText, { color: colors.text }]}>B. {question.optionB}</Text>
            <Text style={[styles.optionText, { color: colors.text }]}>C. {question.optionC}</Text>
            <Text style={[styles.optionText, { color: colors.text }]}>D. {question.optionD}</Text>
          </View>
          <Text style={[styles.answer, { color: colors.success }]}>Correct answer: {question.correctOption}</Text>
          {question.explanation ? <Text style={[styles.explanation, { color: colors.mutedText }]}>{question.explanation}</Text> : null}
        </View>
      )) : (
        <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.questionText, { color: colors.mutedText }]}>No questions found for this published paper.</Text>
        </View>
      )}

      {paper.error ? <Text style={[styles.error, { color: colors.danger }]}>{paper.error.message}</Text> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 16, paddingBottom: 36 },
  header: { gap: 6 },
  title: { fontSize: 28, fontWeight: "800" },
  subtitle: { fontSize: 15, lineHeight: 22 },
  panel: { borderRadius: 8, borderWidth: 1, gap: 12, padding: 16 },
  panelTitle: { fontSize: 18, fontWeight: "800" },
  questionText: { fontSize: 16, lineHeight: 24 },
  options: { gap: 8 },
  optionText: { fontSize: 15, lineHeight: 22 },
  answer: { fontSize: 14, fontWeight: "800" },
  explanation: { fontSize: 14, lineHeight: 21 },
  error: { fontSize: 14, fontWeight: "700" }
});
