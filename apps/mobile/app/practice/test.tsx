import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { trpc } from "@pyq/api-client";
import { AppButton } from "../../src/components/AppButton";
import { LoadingOverlay } from "../../src/components/LoadingOverlay";
import { QuestionCard } from "../../src/components/QuestionCard";
import { Screen } from "../../src/components/Screen";
import { TextField } from "../../src/components/TextField";
import {
  applyPracticeQuestionLayout,
  type PracticeQuestionLayout,
  type AnswerOption,
  type PracticeAttemptAnswer,
  type PracticeAttemptResult,
  resolvePracticeQuestionLayout,
  getStoredPracticeResult,
  gradeAnswer,
  nextQuestionIndex,
  savePracticeResult
} from "../../src/lib/practice";
import { createPracticeResultRoute, summarizePracticeAnswers } from "../../src/lib/practice-flow";
import { useAppTheme } from "../../src/theme/colors";

type AttemptAnswers = Record<string, PracticeAttemptAnswer>;

export default function PracticeTestScreen() {
  const params = useLocalSearchParams<{
    questionSetId?: string;
    examName?: string;
    year?: string;
    setCode?: string;
  }>();
  const questionSetId = typeof params.questionSetId === "string" ? params.questionSetId : "";
  const examName = typeof params.examName === "string" ? params.examName : "Practice test";
  const year = typeof params.year === "string" ? Number(params.year) : 0;
  const setCode = typeof params.setCode === "string" ? params.setCode : "";
  const questions = trpc.practice.getPracticeQuestions.useQuery({ questionSetId }, { enabled: Boolean(questionSetId) });
  const reportQuestion = trpc.practice.reportQuestion.useMutation();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<AttemptAnswers>({});
  const [hydrated, setHydrated] = useState(false);
  const [layout, setLayout] = useState<PracticeQuestionLayout | null>(null);
  const [storedLayout, setStoredLayout] = useState<PracticeQuestionLayout | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportComment, setReportComment] = useState("");
  const { colors } = useAppTheme();

  useEffect(() => {
    let active = true;

    async function hydrateResult() {
      if (!questionSetId) {
        setHydrated(true);
        return;
      }

      const stored = await getStoredPracticeResult(questionSetId);
      if (!active) return;

      setAnswers(stored?.answers ?? {});
      setStoredLayout(stored?.layout ?? null);
      setHydrated(true);
    }

    void hydrateResult();
    return () => {
      active = false;
    };
  }, [questionSetId]);

  useEffect(() => {
    if (!questions.data || !hydrated || layout) return;
    setLayout(resolvePracticeQuestionLayout(questions.data, storedLayout));
  }, [hydrated, layout, questions.data, storedLayout]);

  const orderedQuestions = useMemo(() => (
    questions.data && layout ? applyPracticeQuestionLayout(questions.data, layout) : []
  ), [layout, questions.data]);
  const current = orderedQuestions[index];
  const currentAnswer = current ? answers[current.id] : undefined;
  const { answeredCount, skippedCount, correctCount } = useMemo(() => summarizePracticeAnswers(answers), [answers]);
  const progress = useMemo(() => {
    const total = orderedQuestions.length;
    return total ? `${index + 1} / ${total}` : "";
  }, [index, orderedQuestions.length]);
  const totalQuestions = orderedQuestions.length;
  const isFirstQuestion = index === 0;
  const isLastQuestion = totalQuestions > 0 && index === totalQuestions - 1;

  useEffect(() => {
    setReportOpen(false);
    setReportComment("");
  }, [current?.id]);

  useEffect(() => {
    if (!questionSetId || !questions.data || !hydrated || !layout) return;

    const result: PracticeAttemptResult = {
      questionSetId,
      examName,
      year,
      setCode,
      completedAt: new Date().toISOString(),
      totalQuestions: questions.data.length,
      correctCount,
      answeredCount,
      skippedCount,
      completed: false,
      answers,
      layout
    };

    void savePracticeResult(result);
  }, [answers, answeredCount, correctCount, examName, hydrated, layout, questionSetId, questions.data, setCode, skippedCount, year]);

  function move(delta: number) {
    const total = orderedQuestions.length;
    setIndex((value) => nextQuestionIndex(value, delta, total));
  }

  function handleSelect(option: AnswerOption) {
    if (!current) return;
    const result = gradeAnswer(current, option);
    setAnswers((value) => ({
      ...value,
      [current.id]: {
        selectedOption: option,
        correct: result.correct,
        skipped: false
      }
    }));
    setReportOpen(false);
  }

  function handleSkip() {
    if (!current) return;
    setAnswers((value) => ({
      ...value,
      [current.id]: {
        correct: false,
        skipped: true
      }
    }));
    setReportOpen(false);
    move(1);
  }

  async function handleReportQuestion() {
    if (!current) return;

    const comment = reportComment.trim();
    if (comment.length < 3) {
      Alert.alert("Add more detail", "Please add a short comment so we can review the marked answer.");
      return;
    }

    try {
      await reportQuestion.mutateAsync({
        questionId: current.id,
        comment
      });
      setReportComment("");
      setReportOpen(false);
      Alert.alert("Report submitted", "Thanks. Your report has been saved for review.");
    } catch (error) {
      Alert.alert("Report failed", error instanceof Error ? error.message : "Unable to submit your report right now.");
    }
  }

  async function handleEndExam() {
    if (!questions.data) return;

    await savePracticeResult({
      questionSetId,
      examName,
      year,
      setCode,
      completedAt: new Date().toISOString(),
      totalQuestions: questions.data.length,
      correctCount,
      answeredCount,
      skippedCount,
      completed: true,
      answers,
      layout: layout ?? undefined
    });

    router.replace(createPracticeResultRoute(questionSetId, examName, year, setCode));
  }

  if (!questionSetId) {
    return (
      <Screen contentStyle={styles.center}>
        <Text style={[styles.empty, { color: colors.mutedText }]}>No question set selected.</Text>
        <AppButton title="Back to practice" onPress={() => router.replace("/practice")} />
      </Screen>
    );
  }

  if (questions.isLoading || !hydrated || !layout) {
    return <LoadingOverlay title="Loading test" message="Bringing in the selected PYQ questions." />;
  }

  if (!orderedQuestions.length || !current) {
    return (
      <Screen contentStyle={styles.center}>
        <Text style={[styles.empty, { color: colors.mutedText }]}>No questions found for this paper.</Text>
        <AppButton title="Back to practice" onPress={() => router.replace("/practice")} />
      </Screen>
    );
  }

  return (
    <Screen contentStyle={styles.screen}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable accessibilityRole="button" hitSlop={10} onPress={() => void handleEndExam()}>
              {({ pressed }) => (
                <Text style={[styles.headerAction, { color: colors.primary, opacity: pressed ? 0.72 : 1 }]}>End exam</Text>
              )}
            </Pressable>
          )
        }}
      />
      <KeyboardAvoidingView
        style={styles.keyboardArea}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={96}
      >
        <View style={styles.container}>
          <View style={[styles.panel, styles.statsPanel, { backgroundColor: colors.background, borderColor: colors.border }]}>
            <Text style={[styles.progress, { color: colors.mutedText }]}>{progress}</Text>
            <Text style={[styles.summary, { color: colors.text }]}>
              Answered {answeredCount} · Skipped {skippedCount} · Score {correctCount}
            </Text>
          </View>
          <View
            style={[
              styles.panel,
              styles.questionPanel,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border
              }
            ]}
          >
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.questionScrollContent}
              keyboardShouldPersistTaps="handled"
            >
              <QuestionCard
                question={current}
                optionOrder={current.optionOrder}
                selected={currentAnswer?.selectedOption}
                correctOption={currentAnswer ? current.correctOption : undefined}
                onSelect={handleSelect}
              />
            </ScrollView>
          </View>
          <View style={styles.actions}>
            <AppButton title="Previous" variant="secondary" disabled={isFirstQuestion} style={styles.actionButton} onPress={() => move(-1)} />
            <AppButton title="Skip" variant="ghost" style={styles.actionButton} onPress={handleSkip} />
            {isLastQuestion ? (
              <AppButton title="Submit" style={styles.actionButton} onPress={() => void handleEndExam()} />
            ) : (
              <AppButton title="Next" style={styles.actionButton} onPress={() => move(1)} />
            )}
          </View>
          <View style={styles.reportSection}>
            <AppButton
              title={reportOpen ? "Hide report form" : "Report wrong answer"}
              variant="ghost"
              onPress={() => setReportOpen((value) => !value)}
            />
            {reportOpen ? (
              <View style={[styles.panel, styles.reportForm, { backgroundColor: colors.background, borderColor: colors.border }]}>
                <Text style={[styles.reportHint, { color: colors.mutedText }]}>Add a short note about why the marked answer looks incorrect.</Text>
                <TextField
                  label="Comment"
                  multiline
                  numberOfLines={4}
                  placeholder="Example: option C is marked, but option B should be correct."
                  textAlignVertical="top"
                  value={reportComment}
                  onChangeText={setReportComment}
                  style={styles.reportInput}
                />
                <AppButton
                  title={reportQuestion.isPending ? "Submitting..." : "Submit report"}
                  variant="secondary"
                  disabled={reportQuestion.isPending}
                  onPress={() => void handleReportQuestion()}
                />
              </View>
            ) : null}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingBottom: 24 },
  keyboardArea: { flex: 1 },
  container: { flex: 1, gap: 16 },
  center: { flex: 1, gap: 16, justifyContent: "center", padding: 24 },
  panel: { borderRadius: 8, borderWidth: 1, gap: 12, padding: 16 },
  questionPanel: { flex: 1, paddingRight: 10 },
  questionScrollContent: { flexGrow: 1, paddingRight: 6 },
  statsPanel: { alignItems: "center", flexDirection: "row", gap: 12, justifyContent: "space-between" },
  reportSection: { gap: 10 },
  reportForm: { gap: 10 },
  reportHint: { fontSize: 14, lineHeight: 21 },
  reportInput: { minHeight: 104, paddingTop: 12 },
  progress: { fontSize: 14, fontWeight: "700" },
  summary: { flex: 1, fontSize: 15, fontWeight: "700", textAlign: "right" },
  headerAction: { fontSize: 15, fontWeight: "800" },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  actionButton: { flex: 1, minWidth: 92 },
  empty: { fontSize: 15, lineHeight: 22, textAlign: "center" }
});
