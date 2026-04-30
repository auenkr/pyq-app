import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { trpc } from "@pyq/api-client";
import { AppButton } from "../../src/components/AppButton";
import { QuestionCard } from "../../src/components/QuestionCard";
import { Screen } from "../../src/components/Screen";
import { useAppTheme } from "../../src/theme/colors";

export default function PracticeScreen() {
  const exams = trpc.practice.listExams.useQuery();
  const [examId, setExamId] = useState<string | null>(null);
  const years = trpc.practice.listYears.useQuery({ examId: examId ?? "" }, { enabled: Boolean(examId) });
  const [year, setYear] = useState<number | null>(null);
  const sets = trpc.practice.listSets.useQuery({ examId: examId ?? "", year: year ?? 0 }, { enabled: Boolean(examId && year) });
  const [questionSetId, setQuestionSetId] = useState<string | null>(null);
  const questions = trpc.practice.getPracticeQuestions.useQuery({ questionSetId: questionSetId ?? "" }, { enabled: Boolean(questionSetId) });
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<"A" | "B" | "C" | "D" | undefined>();
  const [correctOption, setCorrectOption] = useState<"A" | "B" | "C" | "D" | undefined>();
  const submitAnswer = trpc.practice.submitAnswer.useMutation({
    onSuccess(data) {
      setCorrectOption(data.correctOption);
    }
  });
  const skipQuestion = trpc.practice.recordSkip.useMutation();
  const current = questions.data?.[index];
  const { colors } = useAppTheme();

  const progress = useMemo(() => {
    const total = questions.data?.length ?? 0;
    return total ? `${index + 1} / ${total}` : "";
  }, [index, questions.data?.length]);

  function move(delta: number) {
    const total = questions.data?.length ?? 0;
    setIndex((value) => Math.min(Math.max(value + delta, 0), Math.max(total - 1, 0)));
    setSelected(undefined);
    setCorrectOption(undefined);
  }

  return (
    <Screen scroll contentStyle={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Practice PYQs</Text>
        <Text style={[styles.subtitle, { color: colors.mutedText }]}>Choose a paper set and answer one question at a time.</Text>
      </View>
      <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.label, { color: colors.mutedText }]}>Exam</Text>
        <View style={styles.row}>
          {exams.data?.map((exam) => (
            <Choice key={exam.id} label={exam.name} active={examId === exam.id} onPress={() => setExamId(exam.id)} />
          ))}
        </View>
        <Text style={[styles.label, { color: colors.mutedText }]}>Year</Text>
        <View style={styles.row}>
          {years.data?.map((item) => (
            <Choice key={item} label={String(item)} active={year === item} onPress={() => setYear(item)} />
          ))}
        </View>
        <Text style={[styles.label, { color: colors.mutedText }]}>Set</Text>
        <View style={styles.row}>
          {sets.data?.map((set) => (
            <Choice key={set.id} label={`Set ${set.setCode}`} active={questionSetId === set.id} onPress={() => setQuestionSetId(set.id)} />
          ))}
        </View>
      </View>

      {current ? (
        <View style={[styles.panel, styles.practice, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.progress, { color: colors.mutedText }]}>{progress}</Text>
          <QuestionCard
            question={current}
            selected={selected}
            correctOption={correctOption}
            onSelect={(option) => {
              setSelected(option);
              submitAnswer.mutate({ questionId: current.id, selectedOption: option });
            }}
          />
          <View style={styles.row}>
            <AppButton title="Previous" variant="secondary" onPress={() => move(-1)} />
            <AppButton title="Skip" variant="ghost" onPress={() => {
              skipQuestion.mutate({ questionId: current.id });
              move(1);
            }} />
            <AppButton title="Next" onPress={() => move(1)} />
          </View>
        </View>
      ) : (
        <Text style={[styles.empty, { color: colors.mutedText }]}>Select an exam, year, and set to begin.</Text>
      )}
    </Screen>
  );
}

function Choice({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const { colors } = useAppTheme();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[
        styles.choice,
        {
          backgroundColor: active ? colors.primary : colors.surfaceMuted,
          borderColor: active ? colors.primary : colors.border
        }
      ]}
    >
      <Text style={[styles.choiceText, { color: active ? colors.primaryText : colors.text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { gap: 16, paddingBottom: 36 },
  header: { gap: 6 },
  title: { fontSize: 28, fontWeight: "800" },
  subtitle: { fontSize: 15, lineHeight: 22 },
  panel: { borderRadius: 8, borderWidth: 1, gap: 12, padding: 16 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  label: { fontSize: 13, fontWeight: "800" },
  choice: { borderRadius: 8, borderWidth: 1, minHeight: 42, justifyContent: "center", paddingHorizontal: 14, paddingVertical: 10 },
  choiceText: { fontSize: 15, fontWeight: "700" },
  practice: { gap: 16 },
  progress: { fontSize: 14, fontWeight: "700" },
  empty: { fontSize: 15, lineHeight: 22 }
});
