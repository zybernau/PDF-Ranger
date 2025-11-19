import { PDFDocument, degrees } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';

// Initialize the worker.
pdfjsLib.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

export interface PdfPage {
    id: string;
    sourceFileId: string;
    originalIndex: number;
    thumbnailDataUrl: string;
    rotation: number; // 0, 90, 180, 270
}

export async function loadPdf(file: File): Promise<PDFDocument> {
    const arrayBuffer = await file.arrayBuffer();
    return await PDFDocument.load(arrayBuffer);
}

export async function generatePageThumbnails(file: File, fileId: string): Promise<PdfPage[]> {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
    const pageCount = pdf.numPages;
    const pages: PdfPage[] = [];

    for (let i = 1; i <= pageCount; i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 0.5 });
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');

        if (!context) continue;

        canvas.height = viewport.height;
        canvas.width = viewport.width;

        await page.render({
            canvasContext: context,
            viewport: viewport,
        }).promise;

        pages.push({
            id: `${fileId}-page-${i}`,
            sourceFileId: fileId,
            originalIndex: i - 1, // 0-based index for pdf-lib
            thumbnailDataUrl: canvas.toDataURL(),
            rotation: 0,
        });
    }

    return pages;
}

export async function saveReorderedPdf(
    pages: PdfPage[],
    sourceFiles: Record<string, File>
): Promise<Uint8Array> {
    const newPdfDoc = await PDFDocument.create();

    // Cache loaded PDFs to avoid reloading the same file multiple times
    const loadedPdfs: Record<string, PDFDocument> = {};

    for (const page of pages) {
        let sourcePdf = loadedPdfs[page.sourceFileId];
        if (!sourcePdf) {
            const file = sourceFiles[page.sourceFileId];
            if (!file) throw new Error(`Source file not found: ${page.sourceFileId}`);
            sourcePdf = await loadPdf(file);
            loadedPdfs[page.sourceFileId] = sourcePdf;
        }

        const [copiedPage] = await newPdfDoc.copyPages(sourcePdf, [page.originalIndex]);

        // Apply rotation
        if (page.rotation !== 0) {
            const currentRotation = copiedPage.getRotation().angle;
            copiedPage.setRotation(degrees(currentRotation + page.rotation));
        }

        newPdfDoc.addPage(copiedPage);
    }

    return await newPdfDoc.save();
}
