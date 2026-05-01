export type EditableDraftQuestion = {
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

export function normalizeDraftQuestion(question: EditableDraftQuestion) {
  return {
    ...question,
    explanation: question.explanation ?? ""
  };
}

export function normalizeDraftQuestions(questions: EditableDraftQuestion[]) {
  return questions.map(normalizeDraftQuestion);
}

export function isDraftComplete(question: EditableDraftQuestion) {
  return Boolean(
    question.questionText.trim()
    && question.optionA.trim()
    && question.optionB.trim()
    && question.optionC.trim()
    && question.optionD.trim()
    && question.answerMarked
  );
}

export function canPublishDraft(questionSetId: string | null, questions: EditableDraftQuestion[]) {
  return Boolean(questionSetId) && questions.length > 0 && questions.every(isDraftComplete);
}

export function findDuplicateQuestionIds(questions: EditableDraftQuestion[]) {
  const seen = new Map<string, string>();
  const duplicates = new Set<string>();

  for (const question of questions) {
    const key = question.questionText.trim().toLowerCase().replace(/\s+/g, " ");
    if (!key || !question.id) continue;

    if (seen.has(key)) {
      duplicates.add(question.id);
      continue;
    }

    seen.set(key, question.id);
  }

  return duplicates;
}
