type PublishableQuestion = {
  id: string;
};

export function getPublishValidationError(questions: PublishableQuestion[]) {
  if (!questions.length) {
    return "Add at least one question before publishing";
  }
  return null;
}
