import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { trpc } from "@pyq/api-client";
import { AppButton } from "../../src/components/AppButton";
import { LoadingOverlay } from "../../src/components/LoadingOverlay";
import { Screen } from "../../src/components/Screen";
import { authClient } from "../../src/lib/auth";
import { clearStoredPracticeResult } from "../../src/lib/practice";
import { TextField } from "../../src/components/TextField";
import { useAppTheme } from "../../src/theme/colors";

export default function PracticeScreen() {
  const { data: sessionData } = authClient.useSession();
  const exams = trpc.practice.listExams.useQuery(undefined, {
    enabled: Boolean(sessionData),
    retry: false
  });
  const utils = trpc.useUtils();
  const [searchTerm, setSearchTerm] = useState("");
  const [examId, setExamId] = useState<string | null>(null);
  const years = trpc.practice.listYears.useQuery({ examId: examId ?? "" }, { enabled: Boolean(sessionData && examId), retry: false });
  const [year, setYear] = useState<number | null>(null);
  const sets = trpc.practice.listSets.useQuery({ examId: examId ?? "", year: year ?? 0 }, { enabled: Boolean(sessionData && examId && year), retry: false });
  const [questionSetId, setQuestionSetId] = useState<string | null>(null);
  const [loadingSetId, setLoadingSetId] = useState<string | null>(null);
  const { colors } = useAppTheme();

  useEffect(() => {
    if (!sessionData) {
      router.replace("/");
    }
  }, [sessionData]);

  const filteredExams = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return exams.data ?? [];
    return (exams.data ?? []).filter((exam) => exam.name.toLowerCase().includes(query));
  }, [exams.data, searchTerm]);

  useEffect(() => {
    if (exams.error?.data?.httpStatus === 401) {
      router.replace("/");
    }
  }, [exams.error]);

  useEffect(() => {
    if (years.error?.data?.httpStatus === 401 || sets.error?.data?.httpStatus === 401) {
      router.replace("/");
    }
  }, [sets.error, years.error]);

  const selectedExam = useMemo(
    () => exams.data?.find((exam) => exam.id === examId) ?? null,
    [examId, exams.data]
  );
  const selectedSet = useMemo(
    () => sets.data?.find((set) => set.id === questionSetId) ?? null,
    [questionSetId, sets.data]
  );
  const canStart = Boolean(selectedExam && year && selectedSet);

  async function handleStart() {
    if (!selectedExam || !year || !selectedSet) return;

    setLoadingSetId(selectedSet.id);
    try {
      await clearStoredPracticeResult(selectedSet.id);
      await utils.practice.getPracticeQuestions.fetch({ questionSetId: selectedSet.id });
      router.push({
        pathname: "/practice/test",
        params: {
          questionSetId: selectedSet.id,
          examName: selectedExam.name,
          year: String(year),
          setCode: selectedSet.setCode
        }
      });
    } finally {
      setLoadingSetId(null);
    }
  }

  return (
    <Screen scroll contentStyle={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Practice PYQs</Text>
        <Text style={[styles.subtitle, { color: colors.mutedText }]}>Choose a paper set and answer one question at a time.</Text>
      </View>
      <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <TextField
          label="Search exams"
          placeholder="Type exam name"
          value={searchTerm}
          onChangeText={setSearchTerm}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Text style={[styles.label, { color: colors.mutedText }]}>Exam</Text>
        <View style={styles.row}>
          {filteredExams.map((exam) => (
            <Choice
              key={exam.id}
              label={exam.name}
              active={examId === exam.id}
              onPress={() => {
                setExamId(exam.id);
                setYear(null);
                setQuestionSetId(null);
              }}
            />
          ))}
        </View>
        {!filteredExams.length ? <Text style={[styles.helper, { color: colors.mutedText }]}>No exams match that search.</Text> : null}
        <Text style={[styles.label, { color: colors.mutedText }]}>Year</Text>
        <View style={styles.row}>
          {years.data?.map((item) => (
            <Choice
              key={item}
              label={String(item)}
              active={year === item}
              onPress={() => {
                setYear(item);
                setQuestionSetId(null);
              }}
            />
          ))}
        </View>
        <Text style={[styles.label, { color: colors.mutedText }]}>Set</Text>
        <View style={styles.row}>
          {sets.data?.map((set) => (
            <Choice key={set.id} label={`Set ${set.setCode}`} active={questionSetId === set.id} onPress={() => setQuestionSetId(set.id)} />
          ))}
        </View>
        <AppButton title="Start test" disabled={!canStart || Boolean(loadingSetId)} onPress={() => void handleStart()} />
      </View>

      <Text style={[styles.empty, { color: colors.mutedText }]}>Select an exam, year, and set to begin.</Text>
      {loadingSetId ? <LoadingOverlay title="Preparing test" message="Fetching all questions for the selected paper." /> : null}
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
  helper: { fontSize: 14, lineHeight: 20 },
  empty: { fontSize: 15, lineHeight: 22 }
});
