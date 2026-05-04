import { createCanvas } from "@napi-rs/canvas";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

export type RenderedPdfImage = {
  contentType: "image/png";
  base64: string;
};

export async function renderPdfToImages(base64: string, scale = 2): Promise<RenderedPdfImage[]> {
  const pdfBytes = Uint8Array.from(Buffer.from(base64, "base64"));
  const loadingTask = getDocument({
    data: pdfBytes,
    disableFontFace: true,
    useSystemFonts: true
  });
  const pdf = await loadingTask.promise;

  try {
    const images: RenderedPdfImage[] = [];

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const viewport = page.getViewport({ scale });
      const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
      const canvasContext = canvas.getContext("2d");

      await page.render({
        canvas: canvas as unknown as HTMLCanvasElement,
        canvasContext: canvasContext as unknown as CanvasRenderingContext2D,
        viewport
      }).promise;

      images.push({
        contentType: "image/png",
        base64: canvas.toBuffer("image/png").toString("base64")
      });

      page.cleanup();
    }

    return images;
  } finally {
    await loadingTask.destroy();
  }
}
