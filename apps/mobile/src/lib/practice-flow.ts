import type { PracticeAttemptAnswer, PracticeAttemptResult } from "./practice";

export type PracticeExam = {
  id: string;
  name: string;
};

export type PracticeSet = {
  id: string;
  setCode: string;
};

export function filterExams(exams: PracticeExam[], searchTerm: string) {
  const query = searchTerm.trim().toLowerCase();
  if (!query) return exams;
  return exams.filter((exam) => exam.name.toLowerCase().includes(query));
}

export function canStartPractice(selectedExam: PracticeExam | null, year: number | null, selectedSet: PracticeSet | null) {
  return Boolean(selectedExam && year && selectedSet);
}

export function createPracticeTestRoute(questionSetId: string, examName: string, year: number, setCode: string) {
  return {
    pathname: "/practice/test" as const,
    params: {
      questionSetId,
      examName,
      year: String(year),
      setCode
    }
  };
}

export function createPracticeResultRoute(questionSetId: string, examName: string, year: number, setCode: string) {
  return {
    pathname: "/practice/result" as const,
    params: {
      questionSetId,
      examName,
      year: String(year),
      setCode
    }
  };
}

export function summarizePracticeAnswers(answers: Record<string, PracticeAttemptAnswer>) {
  const values = Object.values(answers);
  return {
    answeredCount: values.filter((answer) => !answer.skipped).length,
    skippedCount: values.filter((answer) => answer.skipped).length,
    correctCount: values.filter((answer) => answer.correct).length
  };
}

export function createPracticeResultMetrics(result: PracticeAttemptResult | null, totalQuestions: number) {
  const answeredCount = result?.answeredCount ?? 0;
  const skippedCount = result?.skippedCount ?? 0;
  const correctCount = result?.correctCount ?? 0;
  const wrongCount = Math.max(answeredCount - correctCount, 0);
  const unansweredCount = Math.max(totalQuestions - answeredCount - skippedCount, 0);
  const accuracy = answeredCount ? Math.round((correctCount / answeredCount) * 100) : 0;
  const completion = totalQuestions ? Math.round(((answeredCount + skippedCount) / totalQuestions) * 100) : 0;

  return {
    accuracy,
    answeredCount,
    skippedCount,
    correctCount,
    wrongCount,
    unansweredCount,
    completion
  };
}
