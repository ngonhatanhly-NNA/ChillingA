export type SupportedDocumentFormat = 'txt' | 'md' | 'pdf';

export interface ChapterDocument {
  id: string;
  chapterId: string;
  name: string;
  format: SupportedDocumentFormat;
  mimeType: string;
  sizeBytes: number;
  textContent: string;
  rawBytes?: ArrayBuffer;
  uploadedAt: string;
}

export type MarkdownBlock =
  | { type: 'heading'; level: 1 | 2 | 3; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'blockquote'; text: string }
  | { type: 'code'; language: string; code: string };

export interface ParsedTextSummary {
  textContent: string;
  lineCount: number;
  wordCount: number;
  preview: string;
}

export interface PdfInspectionResult {
  isValidPdf: boolean;
  version: string | null;
  pageCountEstimate: number;
  extractedText: string;
  summaryText: string;
}
