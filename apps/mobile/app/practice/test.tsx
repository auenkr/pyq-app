import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { trpc } from "@pyq/api-client";
import { AppButton } from "../../src/components/AppButton";
import { LoadingOverlay } from "../../src/components/LoadingOverlay";
import { QuestionCard } from "../../src/components/QuestionCard";
import { Screen } from "../../src/components/Screen";
import {
  type AnswerOption,
  type PracticeAttemptAnswer,
  type PracticeAttemptResult,
  getStoredPracticeResult,
  gradeAnswer,
  nextQuestionIndex,
  savePracticeResult
} from "../../src/lib/practice";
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
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<AttemptAnswers>({});
  const [hydrated, setHydrated] = useState(false);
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
      setHydrated(true);
    }

    void hydrateResult();
    return () => {
      active = false;
    };
  }, [questionSetId]);

  const current = questions.data?.[index];
  const currentAnswer = current ? answers[current.id] : undefined;
  const answeredCount = useMemo(
    () => Object.values(answers).filter((answer) => !answer.skipped).length,
    [answers]
  );
  const skippedCount = useMemo(
    () => Object.values(answers).filter((answer) => answer.skipped).length,
    [answers]
  );
  const correctCount = useMemo(
    () => Object.values(answers).filter((answer) => answer.correct).length,
    [answers]
  );
  const progress = useMemo(() => {
    const total = questions.data?.length ?? 0;
    return total ? `${index + 1} / ${total}` : "";
  }, [index, questions.data?.length]);
  const totalQuestions = questions.data?.length ?? 0;
  const isFirstQuestion = index === 0;
  const isLastQuestion = totalQuestions > 0 && index === totalQuestions - 1;

  useEffect(() => {
    if (!questionSetId || !questions.data || !hydrated) return;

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
      answers
    };

    void savePracticeResult(result);
  }, [answers, answeredCount, correctCount, examName, hydrated, questionSetId, questions.data, setCode, skippedCount, year]);

  function move(delta: number) {
    const total = questions.data?.length ?? 0;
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
    move(1);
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
      answers
    });

    router.replace({
      pathname: "/practice/result",
      params: {
        questionSetId,
        examName,
        year: String(year),
        setCode
      }
    });
  }

  if (!questionSetId) {
    return (
      <Screen contentStyle={styles.center}>
        <Text style={[styles.empty, { color: colors.mutedText }]}>No question set selected.</Text>
        <AppButton title="Back to practice" onPress={() => router.replace("/practice")} />
      </Screen>
    );
  }

  if (questions.isLoading || !hydrated) {
    return <LoadingOverlay title="Loading test" message="Bringing in the selected PYQ questions." />;
  }

  if (!questions.data?.length || !current) {
    return (
      <Screen contentStyle={styles.center}>
        <Text style={[styles.empty, { color: colors.mutedText }]}>No questions found for this paper.</Text>
        <AppButton title="Back to practice" onPress={() => router.replace("/practice")} />
      </Screen>
    );
  }

  return (
    <Screen scroll contentStyle={styles.container}>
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
      <View style={[styles.panel, styles.practice, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <QuestionCard
          question={current}
          selected={currentAnswer?.selectedOption}
          correctOption={currentAnswer ? current.correctOption : undefined}
          onSelect={handleSelect}
        />
        <View style={[styles.panel, styles.statsPanel, { backgroundColor: colors.background, borderColor: colors.border }]}>
          <Text style={[styles.progress, { color: colors.mutedText }]}>{progress}</Text>
          <Text style={[styles.summary, { color: colors.text }]}>
            Answered {answeredCount} · Skipped {skippedCount} · Score {correctCount}
          </Text>
        </View>
        <View style={styles.metadata}>
          <Text style={[styles.title, { color: colors.text }]}>{examName}</Text>
          <Text style={[styles.subtitle, { color: colors.mutedText }]}>Year {year} · Set {setCode}</Text>
        </View>
        <View style={styles.actions}>
          <AppButton title="Previous" variant="secondary" disabled={isFirstQuestion} style={styles.actionButton} onPress={() => move(-1)} />
          <AppButton title="Skip" variant="ghost" style={styles.actionButton} onPress={handleSkip} />
          <AppButton title="Next" disabled={isLastQuestion} style={styles.actionButton} onPress={() => move(1)} />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 16, paddingBottom: 36 },
  center: { flex: 1, gap: 16, justifyContent: "center", padding: 24 },
  metadata: { gap: 6 },
  title: { fontSize: 28, fontWeight: "800" },
  subtitle: { fontSize: 15, lineHeight: 22 },
  panel: { borderRadius: 8, borderWidth: 1, gap: 12, padding: 16 },
  practice: { gap: 16 },
  statsPanel: { gap: 8 },
  progress: { fontSize: 14, fontWeight: "700" },
  summary: { fontSize: 15, fontWeight: "700" },
  headerAction: { fontSize: 15, fontWeight: "800" },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  actionButton: { flex: 1, minWidth: 92 },
  empty: { fontSize: 15, lineHeight: 22, textAlign: "center" }
});
