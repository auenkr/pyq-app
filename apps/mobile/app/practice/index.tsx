import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import Fuse from "fuse.js";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { trpc } from "@pyq/api-client";
import { AppButton } from "../../src/components/AppButton";
import { LoadingOverlay } from "../../src/components/LoadingOverlay";
import { Screen } from "../../src/components/Screen";
import { authClient } from "../../src/lib/auth";
import { clearStoredPracticeResult } from "../../src/lib/practice";
import { createPracticeTestRoute } from "../../src/lib/practice-flow";
import { useAppTheme } from "../../src/theme/colors";

export default function PracticeScreen() {
  const { data: sessionData } = authClient.useSession();
  const papers = trpc.practice.listPapers.useQuery(undefined, {
    enabled: Boolean(sessionData),
    retry: false
  });
  const utils = trpc.useUtils();
  const [searchTerm, setSearchTerm] = useState("");
  const [loadingSetId, setLoadingSetId] = useState<string | null>(null);
  const { colors } = useAppTheme();

  useEffect(() => {
    if (!sessionData) {
      router.replace("/");
    }
  }, [sessionData]);

  const filteredPapers = useMemo(() => {
    const list = papers.data ?? [];
    const query = searchTerm.trim();
    if (!query) return list;

    const fuse = new Fuse(list, {
      threshold: 0.32,
      ignoreLocation: true,
      keys: [
        { name: "examName", weight: 0.75 },
        { name: "year", weight: 0.25 }
      ]
    });

    return fuse.search(query).map((result) => result.item);
  }, [papers.data, searchTerm]);

  useEffect(() => {
    if (papers.error?.data?.httpStatus === 401) {
      router.replace("/");
    }
  }, [papers.error]);

  async function handleStart(paper: { id: string; examName: string; year: number; setCode: string }) {
    const { id, examName, year, setCode } = paper;

    setLoadingSetId(id);
    try {
      await clearStoredPracticeResult(id);
      await utils.practice.getPracticeQuestions.fetch({ questionSetId: id });
      router.push(createPracticeTestRoute(id, examName, year, setCode));
    } finally {
      setLoadingSetId(null);
    }
  }

  return (
    <Screen scroll contentStyle={styles.container}>
      <View style={[styles.searchBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={styles.searchIcon}>⌕</Text>
        <TextInput
          accessibilityLabel="Search papers"
          placeholder="Search by exam or year"
          placeholderTextColor={colors.mutedText}
          value={searchTerm}
          onChangeText={setSearchTerm}
          autoCapitalize="none"
          autoCorrect={false}
          style={[styles.searchInput, { color: colors.text }]}
        />
      </View>
      <Text style={[styles.sectionLabel, { color: colors.mutedText }]}>Select the paper to start the test.</Text>

      {filteredPapers.length ? filteredPapers.map((paper) => (
        <Pressable
          key={paper.id}
          accessibilityRole="button"
          onPress={() => void handleStart(paper)}
          style={({ pressed }) => [
            styles.paperCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              opacity: pressed ? 0.78 : 1
            }
          ]}
        >
          <View style={styles.paperMeta}>
            <Text style={[styles.paperTitle, { color: colors.text }]}>{paper.examName}</Text>
            <Text style={[styles.paperSubtitle, { color: colors.mutedText }]}>
              Year {paper.year} - Set {paper.setCode}
            </Text>
          </View>
        </Pressable>
      )) : (
        <Text style={[styles.empty, { color: colors.mutedText }]}>No papers match that search.</Text>
      )}

      {loadingSetId ? <LoadingOverlay title="Preparing test" message="Fetching all questions for the selected paper." /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 16, paddingBottom: 36 },
  searchBar: {
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    minHeight: 54,
    paddingHorizontal: 14
  },
  searchIcon: { fontSize: 18 },
  searchInput: { flex: 1, fontSize: 16, minHeight: 48 },
  sectionLabel: { fontSize: 14, fontWeight: "700" },
  paperCard: { borderRadius: 16, borderWidth: 1, gap: 14, padding: 16 },
  paperMeta: { gap: 6 },
  paperTitle: { fontSize: 20, fontWeight: "800" },
  paperSubtitle: { fontSize: 15, lineHeight: 22 },
  empty: { fontSize: 15, lineHeight: 22, textAlign: "center" }
});
