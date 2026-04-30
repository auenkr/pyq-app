export type PracticeQuestion = {
  correctOption: "A" | "B" | "C" | "D";
};

export function gradeAnswer(question: PracticeQuestion, selectedOption: "A" | "B" | "C" | "D") {
  return {
    correct: question.correctOption === selectedOption,
    correctOption: question.correctOption
  };
}

export function nextQuestionIndex(current: number, delta: number, total: number) {
  if (total <= 0) return 0;
  return Math.min(Math.max(current + delta, 0), total - 1);
}
