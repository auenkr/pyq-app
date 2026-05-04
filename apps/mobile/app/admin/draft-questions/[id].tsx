import * as ImagePicker from "expo-image-picker";
import { Stack, useLocalSearchParams, router } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { trpc } from "@pyq/api-client";
import { AppButton } from "../../../src/components/AppButton";
import { LoadingOverlay } from "../../../src/components/LoadingOverlay";
import { TextField } from "../../../src/components/TextField";
import {
  canPublishDraft,
  findDuplicateQuestionIds,
  isDraftComplete,
  normalizeDraftQuestions,
  type EditableDraftQuestion
} from "../../../src/lib/admin-flow";
import { pickPdfUpload } from "../../../src/lib/pdf-upload";
import { shareQuestionPaperPdf } from "../../../src/lib/question-paper-pdf";
import { useAppTheme } from "../../../src/theme/colors";

const QUESTIONS_PER_PAGE = 25;

export default function DraftQuestionWorkspaceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const questionSetId = String(id);
  const { colors } = useAppTheme();
  const utils = trpc.useUtils();
  const [drafts, setDrafts] = useState<EditableDraftQuestion[]>([]);
  const [examName, setExamName] = useState("");
  const [year, setYear] = useState("");
  const [setCode, setSetCode] = useState("");
  const [actionState, setActionState] = useState<{ title: string; message: string } | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const scrollRef = useRef<ScrollView | null>(null);
  const paper = trpc.admin.getDraftQuestionPaper.useQuery({ questionSetId }, { enabled: Boolean(questionSetId) });
  const extractQuestions = trpc.admin.extractQuestionsFromImages.useMutation();
  const extractQuestionsFromPdf = trpc.admin.extractQuestionsFromPdf.useMutation();
  const saveDraftSet = trpc.admin.saveDraftQuestionSet.useMutation();
  const deleteQuestion = trpc.admin.deleteQuestion.useMutation();
  const publishSet = trpc.admin.publishQuestionSet.useMutation({
    onSuccess: () => router.replace("/admin/drafts")
  });
  const loadingState = actionState ?? ((extractQuestions.isPending || extractQuestionsFromPdf.isPending)
    ? {
        title: "Generating questions",
        message: "Processing the uploaded file and building MCQs."
      }
    : null);

  useEffect(() => {
    if (!paper.data) return;
    setExamName(paper.data.paper.examName);
    setYear(String(paper.data.paper.year));
    setSetCode(paper.data.paper.setCode);
    setDrafts(normalizeDraftQuestions(paper.data.questions));
  }, [paper.data]);

  const duplicateIds = useMemo(() => findDuplicateQuestionIds(drafts), [drafts]);
  const exportableDrafts = useMemo(() => drafts.filter(isDraftComplete), [drafts]);
  const totalPages = Math.max(1, Math.ceil(drafts.length / QUESTIONS_PER_PAGE));
  const pageStartIndex = (currentPage - 1) * QUESTIONS_PER_PAGE;
  const paginatedDrafts = drafts.slice(pageStartIndex, pageStartIndex + QUESTIONS_PER_PAGE);
  const canPublish = canPublishDraft(questionSetId, drafts);

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [totalPages]);

  function updateDraft(index: number, patch: Partial<EditableDraftQuestion>) {
    setDrafts((current) => current.map((question, questionIndex) => questionIndex === index ? { ...question, ...patch } : question));
  }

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
        questions: normalizeDraftQuestions(drafts)
      });
      const saved = result.questions;
      setDrafts(normalizeDraftQuestions(saved));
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

  async function removeQuestion(question: EditableDraftQuestion, index: number) {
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
      ...normalizeDraftQuestions(extraction.questions)
    ]);
    await utils.admin.getDraftQuestionPaper.invalidate({ questionSetId });
    await utils.admin.listDraftQuestionPapers.invalidate();
  }

  async function scanMorePdf() {
    const file = await pickPdfUpload();
    if (!file) return;

    const extraction = await extractQuestionsFromPdf.mutateAsync({
      questionSetId,
      filename: file.filename,
      contentType: file.contentType,
      base64: file.base64
    });
    setDrafts((current) => [
      ...current,
      ...normalizeDraftQuestions(extraction.questions)
    ]);
    await utils.admin.getDraftQuestionPaper.invalidate({ questionSetId });
    await utils.admin.listDraftQuestionPapers.invalidate();
  }

  async function exportPdf() {
    if (!paper.data || exportableDrafts.length === 0) return;

    setActionState({
      title: "Exporting PDF",
      message: "Generating a question paper with the answer key page."
    });
    try {
      await shareQuestionPaperPdf({
        examName,
        year,
        setCode,
        questions: exportableDrafts
      });
    } finally {
      setActionState(null);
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

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: "Question workspace" }} />
      <ScrollView
        ref={scrollRef}
        stickyHeaderIndices={[1]}
        style={styles.root}
        contentContainerStyle={styles.container}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>{paper.data?.paper.examName ?? "Question workspace"}</Text>
          <Text style={[styles.subtitle, { color: colors.mutedText }]}>Review extracted MCQs, add more pages, and publish when ready.</Text>
          <View style={styles.headerActions}>
            <AppButton title="Back to draft" variant="secondary" onPress={() => router.push(`/admin/drafts/${questionSetId}`)} style={styles.headerButton} />
            <AppButton title="Save draft" disabled={!canPublish || Boolean(loadingState)} onPress={() => void saveDrafts()} style={styles.headerButton} />
          </View>
          <View style={styles.headerActions}>
            <AppButton title="Publish" variant="secondary" disabled={!canPublish || Boolean(loadingState)} onPress={() => void publish()} style={styles.headerButton} />
            <AppButton title="Export PDF" variant="secondary" disabled={exportableDrafts.length === 0 || Boolean(loadingState)} onPress={() => void exportPdf()} style={styles.headerButton} />
          </View>
          <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.panelTitle, { color: colors.text }]}>Add more scanned pages</Text>
            <AppButton title="Scan or upload more images" onPress={scanMore} disabled={Boolean(loadingState)} />
            <AppButton title="Upload PDF and extract questions" variant="secondary" onPress={scanMorePdf} disabled={Boolean(loadingState)} />
            <Text style={[styles.subtitle, { color: colors.mutedText }]}>Questions appear here after the extraction request finishes.</Text>
            {extractQuestions.error ? <Text style={[styles.warning, { color: colors.danger }]}>{extractQuestions.error.message}</Text> : null}
            {extractQuestionsFromPdf.error ? <Text style={[styles.warning, { color: colors.danger }]}>{extractQuestionsFromPdf.error.message}</Text> : null}
          </View>
        </View>

        <View style={[styles.stickyBar, { backgroundColor: colors.background }]}>
          <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.paginationRow}>
              <Text style={[styles.paginationText, { color: colors.text }]}>
                {drafts.length ? `Questions ${pageStartIndex + 1}-${Math.min(pageStartIndex + paginatedDrafts.length, drafts.length)} of ${drafts.length}` : "No questions yet"}
              </Text>
              <Text style={[styles.paginationText, { color: colors.mutedText }]}>Page {currentPage}/{totalPages}</Text>
            </View>
            <View style={styles.paginationActions}>
              <AppButton title="Previous 25" variant="secondary" disabled={currentPage === 1} onPress={() => setCurrentPage((page) => Math.max(1, page - 1))} style={styles.paginationButton} />
              <AppButton title="Next 25" variant="secondary" disabled={currentPage === totalPages} onPress={() => setCurrentPage((page) => Math.min(totalPages, page + 1))} style={styles.paginationButton} />
            </View>
          </View>
        </View>

        {paginatedDrafts.map((draft, index) => {
          const absoluteIndex = pageStartIndex + index;
          const duplicate = Boolean(draft.id && duplicateIds.has(draft.id));
          return (
            <View key={draft.id ?? absoluteIndex} style={[styles.panel, { backgroundColor: colors.surface, borderColor: duplicate ? colors.danger : colors.border }]}>
              <View style={styles.questionHeader}>
                <Text style={[styles.panelTitle, { color: colors.text }]}>Question {absoluteIndex + 1}</Text>
                <AppButton title="Delete" variant="ghost" onPress={() => removeQuestion(draft, absoluteIndex)} />
              </View>
              {duplicate ? <Text style={[styles.warning, { color: colors.danger }]}>Possible duplicate question. Review it or delete it.</Text> : null}
              {!draft.answerMarked ? <Text style={[styles.warning, { color: colors.danger }]}>Mark the correct answer before saving.</Text> : null}
              <TextField label="Question" multiline value={draft.questionText} onChangeText={(questionText) => updateDraft(absoluteIndex, { questionText })} />
              <TextField label="Option A" value={draft.optionA} onChangeText={(optionA) => updateDraft(absoluteIndex, { optionA })} />
              <TextField label="Option B" value={draft.optionB} onChangeText={(optionB) => updateDraft(absoluteIndex, { optionB })} />
              <TextField label="Option C" value={draft.optionC} onChangeText={(optionC) => updateDraft(absoluteIndex, { optionC })} />
              <TextField label="Option D" value={draft.optionD} onChangeText={(optionD) => updateDraft(absoluteIndex, { optionD })} />
              <Text style={[styles.label, { color: colors.mutedText }]}>Correct option</Text>
              <View style={styles.optionGrid}>
                {(["A", "B", "C", "D"] as const).map((option) => (
                  <Pressable
                    key={option}
                    accessibilityRole="button"
                    onPress={() => updateDraft(absoluteIndex, { correctOption: option, answerMarked: true })}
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
            </View>
          );
        })}

        {!drafts.length ? (
          <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.subtitle, { color: colors.mutedText }]}>No questions extracted yet. Upload images or a PDF to start.</Text>
          </View>
        ) : null}
      </ScrollView>
      {loadingState ? <LoadingOverlay title={loadingState.title} message={loadingState.message} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { gap: 16, padding: 16, paddingBottom: 36 },
  header: { gap: 6 },
  title: { fontSize: 28, fontWeight: "800" },
  subtitle: { fontSize: 15, lineHeight: 22 },
  headerActions: { flexDirection: "row", gap: 10, justifyContent: "flex-end", paddingTop: 6 },
  headerButton: { flex: 1 },
  stickyBar: { paddingTop: 4 },
  panel: { borderRadius: 8, borderWidth: 1, gap: 12, padding: 16 },
  panelTitle: { fontSize: 18, fontWeight: "800" },
  paginationRow: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", gap: 12 },
  paginationText: { fontSize: 14, fontWeight: "700" },
  paginationActions: { flexDirection: "row", gap: 10 },
  paginationButton: { flex: 1 },
  questionHeader: { alignItems: "center", flexDirection: "row", gap: 12, justifyContent: "space-between" },
  label: { fontSize: 13, fontWeight: "700" },
  warning: { fontSize: 14, fontWeight: "700" },
  optionGrid: { flexDirection: "row", gap: 8 },
  answerChip: { alignItems: "center", borderRadius: 8, borderWidth: 1, flex: 1, minHeight: 44, justifyContent: "center" },
  answerChipText: { fontSize: 16, fontWeight: "800" }
});
