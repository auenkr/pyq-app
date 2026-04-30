type PublishableQuestion = {
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: string | null;
  answerMarked: boolean;
};

export function getPublishValidationError(questions: PublishableQuestion[]) {
  if (!questions.length) {
    return "Add at least one question before publishing";
  }

  const invalidQuestion = questions.find((question) => !question.questionText.trim()
    || !question.optionA.trim()
    || !question.optionB.trim()
    || !question.optionC.trim()
    || !question.optionD.trim()
    || !question.correctOption
    || !question.answerMarked);

  return invalidQuestion
    ? "Every question must have text, four options, and a marked answer before publishing"
    : null;
}
