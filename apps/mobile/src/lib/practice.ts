import * as SecureStore from "expo-secure-store";

export type AnswerOption = "A" | "B" | "C" | "D";

export type PracticeQuestion = {
  id: string;
  correctOption: AnswerOption;
};

export type PracticeQuestionLayout = {
  questionIds: string[];
  optionOrderByQuestionId: Record<string, AnswerOption[]>;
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
  layout?: PracticeQuestionLayout;
};

const RESULTS_STORAGE_KEY = "practice-results";
const DEFAULT_OPTION_ORDER: AnswerOption[] = ["A", "B", "C", "D"];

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

function shuffleArray<T>(items: T[]) {
  const shuffled = [...items];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex] as T, shuffled[index] as T];
  }

  return shuffled;
}

function isValidOptionOrder(optionOrder: unknown): optionOrder is AnswerOption[] {
  return Array.isArray(optionOrder)
    && optionOrder.length === 4
    && DEFAULT_OPTION_ORDER.every((option) => optionOrder.includes(option));
}

function hasSameQuestionIds(questionIds: string[], questions: Array<{ id: string }>) {
  if (questionIds.length !== questions.length) return false;

  const expectedIds = new Set(questions.map((question) => question.id));
  return questionIds.every((questionId) => expectedIds.has(questionId));
}

export function isValidPracticeQuestionLayout(
  layout: PracticeQuestionLayout | null | undefined,
  questions: Array<{ id: string }>
): layout is PracticeQuestionLayout {
  if (!layout) return false;
  if (!hasSameQuestionIds(layout.questionIds, questions)) return false;

  return questions.every((question) => isValidOptionOrder(layout.optionOrderByQuestionId[question.id]));
}

export function createPracticeQuestionLayout(questions: Array<{ id: string }>): PracticeQuestionLayout {
  return {
    questionIds: shuffleArray(questions.map((question) => question.id)),
    optionOrderByQuestionId: Object.fromEntries(
      questions.map((question) => [question.id, shuffleArray(DEFAULT_OPTION_ORDER)])
    ) as Record<string, AnswerOption[]>
  };
}

export function resolvePracticeQuestionLayout(
  questions: Array<{ id: string }>,
  storedLayout?: PracticeQuestionLayout | null
): PracticeQuestionLayout {
  if (isValidPracticeQuestionLayout(storedLayout, questions)) {
    return storedLayout;
  }

  return createPracticeQuestionLayout(questions);
}

export function applyPracticeQuestionLayout<T extends { id: string }>(
  questions: T[],
  layout: PracticeQuestionLayout
): Array<T & { optionOrder: AnswerOption[] }> {
  const questionMap = new Map(questions.map((question) => [question.id, question]));

  return layout.questionIds.flatMap((questionId) => {
    const question = questionMap.get(questionId);
    if (!question) return [];

    const optionOrder = layout.optionOrderByQuestionId[questionId];
    if (!isValidOptionOrder(optionOrder)) return [];

    return [{ ...question, optionOrder }];
  });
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
