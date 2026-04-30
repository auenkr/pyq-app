import type { ReviewedQuestion } from "@pyq/shared";

export type OcrInput = {
  questionSetId: string;
  language: "english" | "hindi";
  imagePaths: string[];
};

export interface OcrService {
  extractQuestions(input: OcrInput): Promise<ReviewedQuestion[]>;
}
