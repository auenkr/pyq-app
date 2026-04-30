import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { trpc } from "@pyq/api-client";
import { AppButton } from "../../src/components/AppButton";
import { Screen } from "../../src/components/Screen";
import { SegmentedControl } from "../../src/components/SegmentedControl";
import { TextField } from "../../src/components/TextField";
import { useAppTheme } from "../../src/theme/colors";

type DraftQuestion = {
  id?: string;
  questionSetId: string;
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: "A" | "B" | "C" | "D";
  answerMarked?: boolean;
  explanation?: string | null;
  order: number;
};

export default function AdminScreen() {
  const [examName, setExamName] = useState("");
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [setCode, setSetCode] = useState("A");
  const [language, setLanguage] = useState<"english" | "hindi">("english");
  const [questionSetId, setQuestionSetId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<DraftQuestion[]>([]);
  const { colors } = useAppTheme();

  const createExam = trpc.admin.createExam.useMutation();
  const createSet = trpc.admin.createQuestionSet.useMutation();
  const uploadImages = trpc.admin.uploadQuestionImages.useMutation();
  const runExtraction = trpc.admin.runOcrImport.useMutation();
  const updateQuestion = trpc.admin.updateReviewedQuestion.useMutation();
  const publishSet = trpc.admin.publishQuestionSet.useMutation();

  async function createQuestionSet() {
    try {
      const exam = await createExam.mutateAsync({ name: examName });
      const set = await createSet.mutateAsync({
        examId: exam.id,
        year: Number(year),
        setCode
      });
      setQuestionSetId(set.id);
    } catch {
      // Mutation errors are rendered from tRPC state below.
    }
  }

  async function pickAndScan() {
    if (!questionSetId) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      base64: true,
      quality: 0.8,
      allowsMultipleSelection: true
    });
    if (result.canceled) return;

    try {
      const upload = await uploadImages.mutateAsync({
        questionSetId,
        language,
        images: result.assets.map((asset, index) => ({
          filename: asset.fileName ?? `scan-${index}.jpg`,
          contentType: asset.mimeType ?? "image/jpeg",
          base64: asset.base64 ?? ""
        }))
      });
      const extraction = await runExtraction.mutateAsync({ importId: upload.id });
      setDrafts(extraction.questions.map((question) => ({ ...question, explanation: question.explanation ?? "" })));
    } catch {
      // Mutation errors are rendered from tRPC state below.
    }
  }

  function updateDraft(index: number, patch: Partial<DraftQuestion>) {
    setDrafts((current) => current.map((question, questionIndex) => questionIndex === index ? { ...question, ...patch } : question));
  }

  async function saveDrafts() {
    const saved = [];
    for (const draft of drafts) {
      saved.push(await updateQuestion.mutateAsync({ ...draft, explanation: draft.explanation ?? undefined }));
    }
    setDrafts(saved.map((question) => ({ ...question, explanation: question.explanation ?? "" })));
  }

  const canPublish = Boolean(questionSetId) && drafts.length > 0 && drafts.every((question) => question.questionText.trim()
    && question.optionA.trim()
    && question.optionB.trim()
    && question.optionC.trim()
    && question.optionD.trim()
    && question.answerMarked);

  async function publishDraft() {
    if (!questionSetId || !canPublish) return;
    await saveDrafts();
    await publishSet.mutateAsync({ questionSetId });
  }

  return (
    <Screen scroll contentStyle={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Question import</Text>
        <Text style={[styles.subtitle, { color: colors.mutedText }]}>Create a paper set, upload scanned images, then review every MCQ before publishing.</Text>
      </View>

      <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.panelTitle, { color: colors.text }]}>Paper details</Text>
        <TextField label="Exam name" placeholder="Exam name" value={examName} onChangeText={setExamName} />
        <View style={styles.twoColumns}>
          <View style={styles.flex}>
            <TextField label="Year" placeholder="Year" value={year} onChangeText={setYear} keyboardType="number-pad" />
          </View>
          <View style={styles.flex}>
            <TextField label="Set" placeholder="Set" value={setCode} onChangeText={setSetCode} />
          </View>
        </View>
        <Text style={[styles.label, { color: colors.mutedText }]}>Scan language</Text>
        <SegmentedControl
          value={language}
          onChange={setLanguage}
          options={[
            { label: "English", value: "english" },
            { label: "Hindi", value: "hindi" }
          ]}
        />
        <AppButton title="Create paper set" onPress={createQuestionSet} />
        {questionSetId ? <Text style={[styles.ready, { color: colors.success }]}>Paper set ready for upload</Text> : null}
        {createExam.error || createSet.error ? (
          <Text style={[styles.subtitle, { color: colors.danger }]}>{createExam.error?.message ?? createSet.error?.message}</Text>
        ) : null}
      </View>

      <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.panelTitle, { color: colors.text }]}>Scans</Text>
        <Text style={[styles.subtitle, { color: colors.mutedText }]}>Upload clear images. Gemma will extract MCQs from this {language === "hindi" ? "Hindi" : "English"} paper.</Text>
        <AppButton title="Upload images and extract questions" onPress={pickAndScan} disabled={!questionSetId} />
        {uploadImages.error || runExtraction.error ? (
          <Text style={[styles.subtitle, { color: colors.danger }]}>{uploadImages.error?.message ?? runExtraction.error?.message}</Text>
        ) : null}
      </View>

      {drafts.map((draft, index) => (
        <View key={draft.id ?? index} style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.panelTitle, { color: colors.text }]}>Question {index + 1}</Text>
          <TextField label="Question" multiline value={draft.questionText} onChangeText={(questionText) => updateDraft(index, { questionText })} />
          <TextField label="Option A" value={draft.optionA} onChangeText={(optionA) => updateDraft(index, { optionA })} />
          <TextField label="Option B" value={draft.optionB} onChangeText={(optionB) => updateDraft(index, { optionB })} />
          <TextField label="Option C" value={draft.optionC} onChangeText={(optionC) => updateDraft(index, { optionC })} />
          <TextField label="Option D" value={draft.optionD} onChangeText={(optionD) => updateDraft(index, { optionD })} />
          <Text style={[styles.label, { color: colors.mutedText }]}>Correct option</Text>
          <View style={styles.optionGrid}>
            {(["A", "B", "C", "D"] as const).map((option) => (
              <Pressable
                key={option}
                accessibilityRole="button"
                onPress={() => updateDraft(index, { correctOption: option, answerMarked: true })}
                style={[
                  styles.answerChip,
                  {
                    backgroundColor: draft.answerMarked && draft.correctOption === option ? colors.primary : colors.surfaceMuted,
                    borderColor: draft.answerMarked && draft.correctOption === option ? colors.primary : colors.border
                  }
                ]}
              >
                <Text style={[styles.answerChipText, { color: draft.answerMarked && draft.correctOption === option ? colors.primaryText : colors.text }]}>{option}</Text>
              </Pressable>
            ))}
          </View>
          <TextField label="Explanation" placeholder="Optional explanation" multiline value={draft.explanation ?? ""} onChangeText={(explanation) => updateDraft(index, { explanation })} />
        </View>
      ))}

      {drafts.length ? (
        <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.subtitle, { color: canPublish ? colors.success : colors.danger }]}>
            {canPublish ? "Ready to publish" : "Mark the correct answer for every question before publishing."}
          </Text>
          <AppButton title="Save reviewed questions" onPress={saveDrafts} />
          <AppButton title="Publish question set" variant="secondary" onPress={publishDraft} disabled={!canPublish} />
          {publishSet.error ? <Text style={[styles.subtitle, { color: colors.danger }]}>{publishSet.error.message}</Text> : null}
        </View>
      ) : null}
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
  label: { fontSize: 13, fontWeight: "700" },
  ready: { fontSize: 14, fontWeight: "700" },
  twoColumns: { flexDirection: "row", gap: 12 },
  flex: { flex: 1 },
  optionGrid: { flexDirection: "row", gap: 8 },
  answerChip: { alignItems: "center", borderRadius: 8, borderWidth: 1, flex: 1, minHeight: 44, justifyContent: "center" },
  answerChipText: { fontSize: 16, fontWeight: "800" }
});
