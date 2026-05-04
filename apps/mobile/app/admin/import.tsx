import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { trpc } from "@pyq/api-client";
import { AppButton } from "../../src/components/AppButton";
import { LoadingOverlay } from "../../src/components/LoadingOverlay";
import { Screen } from "../../src/components/Screen";
import { TextField } from "../../src/components/TextField";
import { pickPdfUpload } from "../../src/lib/pdf-upload";
import { useAppTheme } from "../../src/theme/colors";

export default function AdminScreen() {
  const [examName, setExamName] = useState("");
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [setCode, setSetCode] = useState("A");
  const [questionSetId, setQuestionSetId] = useState<string | null>(null);
  const [actionState, setActionState] = useState<{ title: string; message: string } | null>(null);
  const { colors } = useAppTheme();

  const createDraftSet = trpc.admin.createDraftQuestionSet.useMutation();
  const extractQuestions = trpc.admin.extractQuestionsFromImages.useMutation();
  const extractQuestionsFromPdf = trpc.admin.extractQuestionsFromPdf.useMutation();
  const loadingState = actionState;

  async function createQuestionSet() {
    try {
      setActionState({
        title: "Creating paper",
        message: "Saving the paper details before you upload the scanned pages."
      });
      const set = await createDraftSet.mutateAsync({
        examName,
        year: Number(year),
        setCode
      });
      setQuestionSetId(set.id);
    } catch {
      // Mutation errors are rendered from tRPC state below.
    } finally {
      setActionState(null);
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
      setActionState({
        title: "Generating questions",
        message: "Processing the selected images and building MCQs."
      });
      await extractQuestions.mutateAsync({
        questionSetId,
        images: result.assets.map((asset, index) => ({
          filename: asset.fileName ?? `scan-${index}.jpg`,
          contentType: asset.mimeType ?? "image/jpeg",
          base64: asset.base64 ?? ""
        }))
      });
      router.replace(`/admin/draft-questions/${questionSetId}`);
    } finally {
      setActionState(null);
    }
  }

  async function pickAndScanPdf() {
    if (!questionSetId) return;

    const file = await pickPdfUpload();
    if (!file) return;

    try {
      setActionState({
        title: "Generating questions",
        message: "Processing the PDF and building MCQs."
      });
      await extractQuestionsFromPdf.mutateAsync({
        questionSetId,
        filename: file.filename,
        contentType: file.contentType,
        base64: file.base64
      });
      router.replace(`/admin/draft-questions/${questionSetId}`);
    } finally {
      setActionState(null);
    }
  }

  return (
    <View style={styles.root}>
      <Screen scroll contentStyle={styles.container}>
        <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Question import</Text>
        <Text style={[styles.subtitle, { color: colors.mutedText }]}>Create a paper set, upload scans, then review before publishing.</Text>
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
        <AppButton title="Create paper set" onPress={createQuestionSet} />
        {questionSetId ? <Text style={[styles.ready, { color: colors.success }]}>Paper set ready for upload</Text> : null}
        {createDraftSet.error ? (
          <Text style={[styles.subtitle, { color: colors.danger }]}>{createDraftSet.error.message}</Text>
        ) : null}
        </View>

        <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.panelTitle, { color: colors.text }]}>Scans</Text>
        <Text style={[styles.subtitle, { color: colors.mutedText }]}>Upload clear images or a PDF, then review them in the question workspace.</Text>
        <AppButton title="Upload images and extract questions" onPress={pickAndScan} disabled={!questionSetId || Boolean(loadingState)} />
        <AppButton title="Upload PDF and extract questions" variant="secondary" onPress={pickAndScanPdf} disabled={!questionSetId || Boolean(loadingState)} />
        {extractQuestions.error ? <Text style={[styles.subtitle, { color: colors.danger }]}>{extractQuestions.error.message}</Text> : null}
        {extractQuestionsFromPdf.error ? <Text style={[styles.subtitle, { color: colors.danger }]}>{extractQuestionsFromPdf.error.message}</Text> : null}
        {questionSetId ? (
          <AppButton title="Open draft editor" variant="secondary" onPress={() => router.push(`/admin/drafts/${questionSetId}`)} />
        ) : null}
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
  subtitle: { fontSize: 15, lineHeight: 22 },
  panel: { borderRadius: 8, borderWidth: 1, gap: 12, padding: 16 },
  panelTitle: { fontSize: 18, fontWeight: "800" },
  ready: { fontSize: 14, fontWeight: "700" },
  twoColumns: { flexDirection: "row", gap: 12 },
  flex: { flex: 1 }
});
