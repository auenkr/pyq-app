import { PDFDocument, StandardFonts } from "pdf-lib";
import { describe, expect, test } from "vitest";
import { renderPdfToImages } from "./renderPdfToImages";

async function createPdfBase64(pageCount: number) {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);

  for (let index = 0; index < pageCount; index += 1) {
    const page = pdf.addPage([595, 842]);
    page.drawText(`Page ${index + 1}`, {
      x: 72,
      y: 720,
      size: 24,
      font
    });
  }

  return Buffer.from(await pdf.save()).toString("base64");
}

describe("renderPdfToImages", () => {
  test("renders a single-page pdf to one png image", async () => {
    const images = await renderPdfToImages(await createPdfBase64(1));

    expect(images).toHaveLength(1);
    expect(images[0]?.contentType).toBe("image/png");
    expect(images[0]?.base64.startsWith("iVBOR")).toBe(true);
  });

  test("renders multi-page pdfs in page order", async () => {
    const images = await renderPdfToImages(await createPdfBase64(3));

    expect(images).toHaveLength(3);
    expect(new Set(images.map((image) => image.base64)).size).toBe(3);
  });
});
