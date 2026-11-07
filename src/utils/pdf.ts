import { PDFDocument } from "pdf-lib";

export async function getPdfPageCount(file: File): Promise<number> {
  // 1. Convert the file object into an ArrayBuffer
  const arrayBuffer = await file.arrayBuffer();

  // 2. Load the PDF structure (only parses the structural map, not the visuals)
  const pdfDoc = await PDFDocument.load(arrayBuffer);

  // 3. Return the page count
  return pdfDoc.getPageCount();
}
