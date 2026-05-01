import * as ImagePicker from "expo-image-picker";
import { Stack, useLocalSearchParams, router } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { trpc } from "@pyq/api-client";
import { AppButton } from "../../../src/components/AppButton";
import { LoadingOverlay } from "../../../src/components/LoadingOverlay";
import { Screen } from "../../../src/components/Screen";
import { TextField } from "../../../src/components/TextField";
import { useAppTheme } from "../../../src/theme/colors";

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

function normalizeQuestion(text: string) {
  return text.trim().toLowerCase().replace(/\s+/g, " ");
}

export default function EditDraftQuestionPaperScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const questionSetId = String(id);
  const { colors } = useAppTheme();
  const utils = trpc.useUtils();
  const [drafts, setDrafts] = useState<DraftQuestion[]>([]);
  const [examName, setExamName] = useState("");
  const [year, setYear] = useState("");
  const [setCode, setSetCode] = useState("");
  const [actionState, setActionState] = useState<{ title: string; message: string } | null>(null);
  const scrollRef = useRef<ScrollView | null>(null);
  const paper = trpc.admin.getDraftQuestionPaper.useQuery({ questionSetId }, { enabled: Boolean(questionSetId) });
  const extractQuestions = trpc.admin.extractQuestionsFromImages.useMutation();
  const saveDraftSet = trpc.admin.saveDraftQuestionSet.useMutation();
  const deleteQuestion = trpc.admin.deleteQuestion.useMutation();
  const deleteDraft = trpc.admin.deleteDraftQuestionSet.useMutation({
    onSuccess: () => router.replace("/admin/drafts")
  });
  const publishSet = trpc.admin.publishQuestionSet.useMutation({
    onSuccess: () => router.replace("/admin/drafts")
  });
  const loadingState = actionState ?? (extractQuestions.isPending
    ? {
        title: "Generating questions",
        message: "Scanning the new pages and merging the extracted MCQs into this draft."
      }
    : null);

  useEffect(() => {
    if (!paper.data) return;
    setExamName(paper.data.paper.examName);
    setYear(String(paper.data.paper.year));
    setSetCode(paper.data.paper.setCode);
    setDrafts(paper.data.questions.map((question) => ({
      ...question,
      explanation: question.explanation ?? ""
    })));
  }, [paper.data]);

  const duplicateIds = useMemo(() => {
    const seen = new Map<string, string>();
    const duplicates = new Set<string>();
    for (const question of drafts) {
      const key = normalizeQuestion(question.questionText);
      if (!key) continue;
      if (seen.has(key) && question.id) {
        duplicates.add(question.id);
      } else if (question.id) {
        seen.set(key, question.id);
      }
    }
    return duplicates;
  }, [drafts]);

  function updateDraft(index: number, patch: Partial<DraftQuestion>) {
    setDrafts((current) => current.map((question, questionIndex) => questionIndex === index ? { ...question, ...patch } : question));
  }

  function isDraftComplete(question: DraftQuestion) {
    return Boolean(
      question.questionText.trim()
      && question.optionA.trim()
      && question.optionB.trim()
      && question.optionC.trim()
      && question.optionD.trim()
      && question.answerMarked
    );
  }

  const canPublish = drafts.length > 0 && drafts.every(isDraftComplete);

  async function saveDrafts(showLoading = true) {
    if (showLoading) {
      setActionState({
        title: "Saving draft",
        message: "Updating the paper details and saving all reviewed questions."
      });
    }
    try {
      const result = await saveDraftSet.mutateAsync({
        questionSetId,
        examName,
        year: Number(year),
        setCode,
        questions: drafts.map((draft) => ({
          ...draft,
          explanation: draft.explanation ?? ""
        }))
      });
      const saved = result.questions;
      setDrafts(saved.map((question) => ({ ...question, explanation: question.explanation ?? "" })));
      scrollRef.current?.scrollTo({ y: 0, animated: true });
      await utils.admin.getDraftQuestionPaper.invalidate({ questionSetId });
      await utils.admin.listDraftQuestionPapers.invalidate();
      await utils.admin.listPublishedQuestionPapers.invalidate();
    } finally {
      if (showLoading) {
        setActionState(null);
      }
    }
  }

  async function removeQuestion(question: DraftQuestion, index: number) {
    setActionState({
      title: "Deleting question",
      message: "Removing this question from the draft paper."
    });
    try {
      if (question.id) {
        await deleteQuestion.mutateAsync({ questionId: question.id });
        await utils.admin.listDraftQuestionPapers.invalidate();
      }
      setDrafts((current) => current.filter((_, questionIndex) => questionIndex !== index));
    } finally {
      setActionState(null);
    }
  }

  async function scanMore() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      base64: true,
      quality: 0.8,
      allowsMultipleSelection: true
    });
    if (result.canceled) return;

    try {
      const extraction = await extractQuestions.mutateAsync({
        questionSetId,
        images: result.assets.map((asset, index) => ({
          filename: asset.fileName ?? `scan-${index}.jpg`,
          contentType: asset.mimeType ?? "image/jpeg",
          base64: asset.base64 ?? ""
        }))
      });
      setDrafts((current) => [
        ...current,
        ...extraction.questions.map((question) => ({ ...question, explanation: question.explanation ?? "" }))
      ]);
      await utils.admin.listDraftQuestionPapers.invalidate();
    } catch {
      // Mutation errors are rendered from tRPC state below.
    }
  }

  async function publish() {
    if (!canPublish) return;
    setActionState({
      title: "Publishing paper",
      message: "Saving the latest draft changes and publishing the paper."
    });
    try {
      await saveDrafts(false);
      await publishSet.mutateAsync({ questionSetId });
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
      <Screen scroll scrollRef={scrollRef} contentStyle={styles.container}>
        <Stack.Screen
          options={{
            headerRight: () => (
              <Pressable
                accessibilityRole="button"
                disabled={!canPublish || Boolean(loadingState)}
                hitSlop={10}
                onPress={() => void publish()}
                style={({ pressed }) => ({
                  opacity: !canPublish || loadingState ? 0.45 : pressed ? 0.72 : 1
                })}
              >
                <Text style={[styles.headerAction, { color: colors.primary }]}>Publish</Text>
              </Pressable>
            )
          }}
        />
        <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>{paper.data?.paper.examName ?? "Draft paper"}</Text>
        <Text style={[styles.subtitle, { color: colors.mutedText }]}>Edit paper details, review questions, and publish when ready.</Text>
        </View>

        <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.panelHeader}>
          <Text style={[styles.panelTitle, { color: colors.text }]}>Paper details</Text>
          <Pressable
            accessibilityRole="button"
            disabled={Boolean(loadingState)}
            onPress={() => void deleteDraftPaper()}
            style={({ pressed }) => [
              styles.iconAction,
              {
                borderColor: colors.danger,
                opacity: loadingState ? 0.45 : pressed ? 0.72 : 1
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
        {saveDraftSet.error ? <Text style={[styles.warning, { color: colors.danger }]}>{saveDraftSet.error.message}</Text> : null}
        </View>

        <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.panelTitle, { color: colors.text }]}>Add more scanned pages</Text>
        <AppButton title="Scan or upload more images" onPress={scanMore} disabled={Boolean(loadingState)} />
        <Text style={[styles.subtitle, { color: colors.mutedText }]}>You can upload one page at a time or select multiple pages together. Language detection now runs automatically from the scanned images.</Text>
        {extractQuestions.error ? (
          <Text style={[styles.warning, { color: colors.danger }]}>{extractQuestions.error.message}</Text>
        ) : null}
        </View>

        {drafts.map((draft, index) => {
          const duplicate = Boolean(draft.id && duplicateIds.has(draft.id));
          return (
            <View key={draft.id ?? index} style={[styles.panel, { backgroundColor: colors.surface, borderColor: duplicate ? colors.danger : colors.border }]}>
              <View style={styles.questionHeader}>
                <Text style={[styles.panelTitle, { color: colors.text }]}>Question {index + 1}</Text>
                <AppButton title="Delete" variant="ghost" onPress={() => removeQuestion(draft, index)} />
              </View>
              {duplicate ? <Text style={[styles.warning, { color: colors.danger }]}>Possible duplicate question. Review it or delete it.</Text> : null}
              {!draft.answerMarked ? <Text style={[styles.warning, { color: colors.danger }]}>Mark the correct answer before saving.</Text> : null}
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
          );
        })}

        <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.subtitle, { color: canPublish ? colors.success : colors.danger }]}>
            {canPublish ? "Ready to save and publish" : "All questions need text, four options, and a marked answer before saving."}
          </Text>
          <AppButton title="Save draft" onPress={() => void saveDrafts()} disabled={!canPublish} />
          {publishSet.error ? <Text style={[styles.warning, { color: colors.danger }]}>{publishSet.error.message}</Text> : null}
          {deleteDraft.error ? <Text style={[styles.warning, { color: colors.danger }]}>{deleteDraft.error.message}</Text> : null}
        </View>
      </Screen>
      {loadingState ? <LoadingOverlay title={loadingState.title} message={loadingState.message} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { gap: 16, paddingBottom: 36 },
  header: { gap: 6 },
  title: { fontSize: 28, fontWeight: "800" },
  headerAction: { fontSize: 15, fontWeight: "800" },
  subtitle: { fontSize: 15, lineHeight: 22 },
  panel: { borderRadius: 8, borderWidth: 1, gap: 12, padding: 16 },
  panelHeader: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", gap: 12 },
  panelTitle: { fontSize: 18, fontWeight: "800" },
  questionHeader: { alignItems: "center", flexDirection: "row", gap: 12, justifyContent: "space-between" },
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
  label: { fontSize: 13, fontWeight: "700" },
  warning: { fontSize: 14, fontWeight: "700" },
  optionGrid: { flexDirection: "row", gap: 8 },
  answerChip: { alignItems: "center", borderRadius: 8, borderWidth: 1, flex: 1, minHeight: 44, justifyContent: "center" },
  answerChipText: { fontSize: 16, fontWeight: "800" }
});
