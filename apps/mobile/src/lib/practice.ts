import * as SecureStore from "expo-secure-store";

export type AnswerOption = "A" | "B" | "C" | "D";

export type PracticeQuestion = {
  id: string;
  correctOption: AnswerOption;
};

export type PracticeAttemptAnswer = {
  selectedOption?: AnswerOption;
  correct: boolean;
  skipped: boolean;
};

export type PracticeAttemptResult = {
  questionSetId: string;
  examName: string;
  year: number;
  setCode: string;
  completedAt: string;
  totalQuestions: number;
  correctCount: number;
  answeredCount: number;
  skippedCount: number;
  completed: boolean;
  answers: Record<string, PracticeAttemptAnswer>;
};

const RESULTS_STORAGE_KEY = "practice-results";

export function gradeAnswer(question: PracticeQuestion, selectedOption: AnswerOption) {
  return {
    correct: question.correctOption === selectedOption,
    correctOption: question.correctOption
  };
}

export function nextQuestionIndex(current: number, delta: number, total: number) {
  if (total <= 0) return 0;
  return Math.min(Math.max(current + delta, 0), total - 1);
}

export async function getStoredPracticeResults() {
  const raw = await SecureStore.getItemAsync(RESULTS_STORAGE_KEY);
  if (!raw) return {};

  try {
    return JSON.parse(raw) as Record<string, PracticeAttemptResult>;
  } catch {
    return {};
  }
}

export async function getStoredPracticeResult(questionSetId: string) {
  const results = await getStoredPracticeResults();
  return results[questionSetId] ?? null;
}

export async function savePracticeResult(result: PracticeAttemptResult) {
  const results = await getStoredPracticeResults();
  results[result.questionSetId] = result;
  await SecureStore.setItemAsync(RESULTS_STORAGE_KEY, JSON.stringify(results));
}

export async function clearStoredPracticeResult(questionSetId: string) {
  const results = await getStoredPracticeResults();
  if (!(questionSetId in results)) return;

  delete results[questionSetId];
  await SecureStore.setItemAsync(RESULTS_STORAGE_KEY, JSON.stringify(results));
}
