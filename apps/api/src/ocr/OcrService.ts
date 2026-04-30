import type { ReviewedQuestion } from "@pyq/shared";

export type OcrInput = {
  questionSetId: string;
  imagePaths: string[];
};

export interface OcrService {
  extractQuestions(input: OcrInput): Promise<ReviewedQuestion[]>;
}
