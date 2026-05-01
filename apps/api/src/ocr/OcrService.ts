import type { ReviewedQuestion } from "@pyq/shared";

export type OcrInput = {
  questionSetId: string;
  images: Array<{
    contentType: string;
    base64: string;
  }>;
};

export interface OcrService {
  extractQuestions(input: OcrInput): Promise<ReviewedQuestion[]>;
}
