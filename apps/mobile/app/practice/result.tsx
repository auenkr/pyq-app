import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { trpc } from "@pyq/api-client";
import { AppButton } from "../../src/components/AppButton";
import { LoadingOverlay } from "../../src/components/LoadingOverlay";
import { Screen } from "../../src/components/Screen";
import { clearStoredPracticeResult, type PracticeAttemptResult, getStoredPracticeResult } from "../../src/lib/practice";
import { useAppTheme } from "../../src/theme/colors";

export default function PracticeResultScreen() {
  const params = useLocalSearchParams<{
    questionSetId?: string;
    examName?: string;
    year?: string;
    setCode?: string;
  }>();
  const questionSetId = typeof params.questionSetId === "string" ? params.questionSetId : "";
  const examName = typeof params.examName === "string" ? params.examName : "Practice result";
  const year = typeof params.year === "string" ? Number(params.year) : 0;
  const setCode = typeof params.setCode === "string" ? params.setCode : "";
  const [result, setResult] = useState<PracticeAttemptResult | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const questions = trpc.practice.getPracticeQuestions.useQuery({ questionSetId }, { enabled: Boolean(questionSetId) });
  const { colors } = useAppTheme();

  useEffect(() => {
    let active = true;

    async function hydrate() {
      if (!questionSetId) {
        setHydrated(true);
        return;
      }

      const stored = await getStoredPracticeResult(questionSetId);
      if (!active) return;

      setResult(stored);
      setHydrated(true);
    }

    void hydrate();
    return () => {
      active = false;
    };
  }, [questionSetId]);

  const totalQuestions = questions.data?.length ?? result?.totalQuestions ?? 0;
  const answeredCount = result?.answeredCount ?? 0;
  const skippedCount = result?.skippedCount ?? 0;
  const correctCount = result?.correctCount ?? 0;
  const wrongCount = Math.max(answeredCount - correctCount, 0);
  const unansweredCount = Math.max(totalQuestions - answeredCount - skippedCount, 0);
  const accuracy = answeredCount ? Math.round((correctCount / answeredCount) * 100) : 0;
  const completion = totalQuestions ? Math.round(((answeredCount + skippedCount) / totalQuestions) * 100) : 0;

  const feedback = useMemo(() => {
    if (accuracy >= 80) return "Strong performance. You’re retaining this paper well.";
    if (accuracy >= 60) return "Fair attempt. Review the wrong answers and try this paper again.";
    return "This paper needs another pass. Focus on core concepts before retaking it.";
  }, [accuracy]);

  if (!questionSetId) {
    return (
      <Screen contentStyle={styles.center}>
        <Text style={[styles.empty, { color: colors.mutedText }]}>No exam result found.</Text>
        <AppButton title="Back to practice" onPress={() => router.replace("/practice")} />
      </Screen>
    );
  }

  if (questions.isLoading || !hydrated) {
    return <LoadingOverlay title="Loading result" message="Preparing your exam feedback." />;
  }

  if (!result) {
    return (
      <Screen contentStyle={styles.center}>
        <Text style={[styles.empty, { color: colors.mutedText }]}>No stored result found for this paper.</Text>
        <AppButton title="Back to practice" onPress={() => router.replace("/practice")} />
      </Screen>
    );
  }

  return (
    <Screen scroll contentStyle={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>{examName}</Text>
        <Text style={[styles.subtitle, { color: colors.mutedText }]}>Year {year} · Set {setCode}</Text>
      </View>

      <View style={[styles.hero, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.heroScore, { color: colors.text }]}>{correctCount} / {totalQuestions}</Text>
        <Text style={[styles.heroLabel, { color: colors.mutedText }]}>Correct answers</Text>
        <Text style={[styles.feedback, { color: colors.text }]}>{feedback}</Text>
      </View>

      <View style={styles.statsGrid}>
        <StatCard label="Accuracy" value={`${accuracy}%`} />
        <StatCard label="Completed" value={`${completion}%`} />
        <StatCard label="Answered" value={String(answeredCount)} />
        <StatCard label="Skipped" value={String(skippedCount)} />
        <StatCard label="Wrong" value={String(wrongCount)} />
        <StatCard label="Unanswered" value={String(unansweredCount)} />
      </View>

      <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>What this means</Text>
        <Text style={[styles.body, { color: colors.mutedText }]}>Accuracy is based on answered questions only. Skipped and unanswered questions reduce completion and show where the paper still needs work.</Text>
      </View>

      <View style={styles.actions}>
        <AppButton
          title="Retake paper"
          onPress={() => {
            void clearStoredPracticeResult(questionSetId).then(() => {
              router.replace({
                pathname: "/practice/test",
                params: {
                  questionSetId,
                  examName,
                  year: String(year),
                  setCode
                }
              });
            });
          }}
        />
        <AppButton title="Back to papers" variant="secondary" onPress={() => router.replace("/practice")} />
      </View>
    </Screen>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  const { colors } = useAppTheme();

  return (
    <View style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text style={[styles.statValue, { color: colors.text }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: colors.mutedText }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 16, paddingBottom: 36 },
  center: { flex: 1, gap: 16, justifyContent: "center", padding: 24 },
  header: { gap: 6 },
  title: { fontSize: 28, fontWeight: "800" },
  subtitle: { fontSize: 15, lineHeight: 22 },
  hero: { alignItems: "center", borderRadius: 16, borderWidth: 1, gap: 8, padding: 20 },
  heroScore: { fontSize: 36, fontWeight: "900" },
  heroLabel: { fontSize: 14, fontWeight: "700" },
  feedback: { fontSize: 15, fontWeight: "600", lineHeight: 22, textAlign: "center" },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  statCard: { borderRadius: 12, borderWidth: 1, gap: 6, minWidth: "47%", padding: 16 },
  statValue: { fontSize: 24, fontWeight: "800" },
  statLabel: { fontSize: 14, fontWeight: "600" },
  panel: { borderRadius: 8, borderWidth: 1, gap: 12, padding: 16 },
  sectionTitle: { fontSize: 18, fontWeight: "800" },
  body: { fontSize: 14, lineHeight: 21 },
  actions: { gap: 10 },
  empty: { fontSize: 15, lineHeight: 22, textAlign: "center" }
});
