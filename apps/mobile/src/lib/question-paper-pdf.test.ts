import { describe, expect, test } from "vitest";
import { buildQuestionPaperHtml } from "./question-paper-pdf";

describe("buildQuestionPaperHtml", () => {
  test("includes watermark, questions, and a final answer key page", () => {
    const html = buildQuestionPaperHtml({
      examName: "Sample Exam",
      year: 2025,
      setCode: "A",
      watermarkText: "PYQ App",
      questions: [
        {
          questionText: "What is 2 + 2?",
          optionA: "1",
          optionB: "2",
          optionC: "4",
          optionD: "5",
          correctOption: "C"
        }
      ]
    });

    expect(html).toContain("PYQ App");
    expect(html).toContain("watermark-layer");
    expect(html.match(/class=\"watermark /g)?.length).toBe(6);
    expect(html).toContain("Question 1");
    expect(html).toContain("Answer Key");
    expect(html).toContain("1:");
    expect(html).toContain("C 4");
    expect(html).toContain("page-break");
  });

  test("escapes html in question content and answer values", () => {
    const html = buildQuestionPaperHtml({
      examName: "Exam <One>",
      year: 2025,
      setCode: "B",
      questions: [
        {
          questionText: "<script>alert(1)</script>",
          optionA: "<b>A</b>",
          optionB: "B",
          optionC: "C",
          optionD: "D",
          correctOption: "A"
        }
      ]
    });

    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).toContain("A &lt;b&gt;A&lt;/b&gt;");
  });
});
