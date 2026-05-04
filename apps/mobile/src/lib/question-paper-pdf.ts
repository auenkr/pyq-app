type ExportQuestion = {
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: "A" | "B" | "C" | "D";
};

type BuildQuestionPaperHtmlInput = {
  examName: string;
  year: number | string;
  setCode: string;
  questions: ExportQuestion[];
  watermarkText?: string;
};

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("\"", "&quot;")
    .replaceAll("'", "&#39;");
}

function formatText(value: string) {
  return escapeHtml(value).replaceAll("\n", "<br />");
}

function getOptionText(question: ExportQuestion, option: ExportQuestion["correctOption"]) {
  if (option === "A") return question.optionA;
  if (option === "B") return question.optionB;
  if (option === "C") return question.optionC;
  return question.optionD;
}

export function buildQuestionPaperHtml({
  examName,
  year,
  setCode,
  questions,
  watermarkText = "PYQ App"
}: BuildQuestionPaperHtmlInput) {
  const watermarkMarkup = [
    "watermark watermark-a",
    "watermark watermark-b",
    "watermark watermark-c",
    "watermark watermark-d",
    "watermark watermark-e",
    "watermark watermark-f"
  ].map((className) => `<div class="${className}">${escapeHtml(watermarkText)}</div>`).join("");

  const questionMarkup = questions.map((question, index) => `
    <section class="question-block">
      <div class="question-number">Question ${index + 1}</div>
      <div class="question-text">${formatText(question.questionText)}</div>
      <div class="options">
        <div class="option-row"><span class="option-label">A.</span><span>${formatText(question.optionA)}</span></div>
        <div class="option-row"><span class="option-label">B.</span><span>${formatText(question.optionB)}</span></div>
        <div class="option-row"><span class="option-label">C.</span><span>${formatText(question.optionC)}</span></div>
        <div class="option-row"><span class="option-label">D.</span><span>${formatText(question.optionD)}</span></div>
      </div>
    </section>
  `).join("");

  const answerMarkup = questions.map((question, index) => {
    const option = question.correctOption;
    return `
      <div class="answer-row">
        <span class="answer-number">${index + 1}:</span>
        <span>${option} ${formatText(getOptionText(question, option))}</span>
      </div>
    `;
  }).join("");

  return `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>${escapeHtml(examName)} ${escapeHtml(String(year))} Set ${escapeHtml(setCode)}</title>
        <style>
          * { box-sizing: border-box; }
          body {
            color: #111827;
            font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
            font-size: 12px;
            line-height: 1.55;
            margin: 0;
            padding: 40px 34px 52px;
          }
          .watermark-layer {
            inset: 0;
            pointer-events: none;
            position: fixed;
            z-index: 0;
          }
          .watermark {
            color: rgba(15, 23, 42, 0.07);
            font-size: 34px;
            font-weight: 800;
            letter-spacing: 0.2em;
            position: fixed;
            text-transform: uppercase;
            white-space: nowrap;
          }
          .watermark-a { left: 10%; top: 16%; transform: rotate(-28deg); }
          .watermark-b { left: 56%; top: 14%; transform: rotate(-28deg); }
          .watermark-c { left: 18%; top: 42%; transform: rotate(-28deg); }
          .watermark-d { left: 62%; top: 44%; transform: rotate(-28deg); }
          .watermark-e { left: 12%; top: 72%; transform: rotate(-28deg); }
          .watermark-f { left: 58%; top: 74%; transform: rotate(-28deg); }
          @media print {
            .watermark-layer {
              position: fixed;
            }
            .watermark {
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
          }
          .content {
            position: relative;
            z-index: 1;
          }
          .header {
            border-bottom: 1px solid #cbd5e1;
            margin-bottom: 20px;
            padding-bottom: 14px;
          }
          .title {
            font-size: 24px;
            font-weight: 800;
            line-height: 1.2;
            margin: 0 0 8px;
          }
          .meta {
            color: #475569;
            font-size: 13px;
            font-weight: 600;
            margin: 0;
          }
          .question-block {
            break-inside: avoid;
            border-bottom: 1px solid #e2e8f0;
            margin-bottom: 18px;
            padding-bottom: 18px;
          }
          .question-number {
            color: #0f172a;
            font-size: 13px;
            font-weight: 800;
            margin-bottom: 8px;
            text-transform: uppercase;
          }
          .question-text {
            font-size: 14px;
            font-weight: 600;
            margin-bottom: 12px;
          }
          .options {
            display: grid;
            gap: 8px;
          }
          .option-row {
            display: flex;
            gap: 8px;
          }
          .option-label {
            flex: 0 0 20px;
            font-weight: 800;
          }
          .page-break {
            break-before: page;
            page-break-before: always;
          }
          .answer-title {
            font-size: 22px;
            font-weight: 800;
            margin: 0 0 14px;
          }
          .answer-row {
            break-inside: avoid;
            display: flex;
            gap: 8px;
            margin-bottom: 10px;
          }
          .answer-number {
            flex: 0 0 28px;
            font-weight: 800;
          }
        </style>
      </head>
      <body>
        <div class="watermark-layer">${watermarkMarkup}</div>
        <main class="content">
          <header class="header">
            <h1 class="title">${escapeHtml(examName)}</h1>
            <p class="meta">Year ${escapeHtml(String(year))} · Set ${escapeHtml(setCode)} · ${questions.length} Questions</p>
          </header>
          ${questionMarkup}
          <section class="page-break">
            <h2 class="answer-title">Answer Key</h2>
            ${answerMarkup}
          </section>
        </main>
      </body>
    </html>
  `;
}

export async function shareQuestionPaperPdf(input: BuildQuestionPaperHtmlInput) {
  const Print = await import("expo-print");
  const Sharing = await import("expo-sharing");
  const html = buildQuestionPaperHtml(input);
  const file = await Print.printToFileAsync({ html });

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, {
      UTI: ".pdf",
      mimeType: "application/pdf"
    });
  }

  return file;
}
