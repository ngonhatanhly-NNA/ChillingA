import { createStudyId } from '../state/studyStore';
import type {
  ChapterDocument,
  MarkdownBlock,
  ParsedTextSummary,
  PdfInspectionResult,
  SupportedDocumentFormat,
} from './documentTypes';

const MAX_PREVIEW_LENGTH = 180;

/**
 * Detect whether an uploaded file is a supported .txt, .md, or .pdf document.
 */
export function detectDocumentFormat(
  fileName: string,
  mimeType: string = '',
): SupportedDocumentFormat | null {
  const lowerName = fileName.trim().toLowerCase();
  const lowerMime = mimeType.trim().toLowerCase();

  if (lowerName.endsWith('.md') || lowerName.endsWith('.markdown') || lowerMime === 'text/markdown') {
    return 'md';
  }
  if (lowerName.endsWith('.txt') || lowerMime === 'text/plain') {
    return 'txt';
  }
  if (lowerName.endsWith('.pdf') || lowerMime === 'application/pdf') {
    return 'pdf';
  }
  return null;
}

/**
 * Format byte count into human-readable KB/MB string.
 */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 B';
  }
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Normalize CRLF/CR line endings into LF.
 */
export function normalizeLineEndings(raw: string): string {
  return raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
}

/**
 * Parse plain text content and extract line/word statistics and a short preview.
 */
export function parseTextDocument(raw: string): ParsedTextSummary {
  const textContent = normalizeLineEndings(raw).trim();
  if (!textContent) {
    return {
      textContent: '',
      lineCount: 0,
      wordCount: 0,
      preview: '',
    };
  }

  const lines = textContent.split('\n');
  const words = textContent.split(/\s+/).filter(Boolean);
  const singleLine = textContent.replace(/\s+/g, ' ').trim();
  const preview =
    singleLine.length > MAX_PREVIEW_LENGTH
      ? `${singleLine.slice(0, MAX_PREVIEW_LENGTH).trimEnd()}...`
      : singleLine;

  return {
    textContent,
    lineCount: lines.length,
    wordCount: words.length,
    preview,
  };
}

/**
 * Parse Markdown text into structured safe blocks for React rendering.
 */
export function parseMarkdownBlocks(markdown: string): MarkdownBlock[] {
  const normalized = normalizeLineEndings(markdown);
  const lines = normalized.split('\n');
  const blocks: MarkdownBlock[] = [];

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const language = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length && lines[i].trim().startsWith('```')) {
        i += 1;
      }
      blocks.push({
        type: 'code',
        language,
        code: codeLines.join('\n'),
      });
      continue;
    }

    // Heading (#, ##, ###)
    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const level = headingMatch[1].length as 1 | 2 | 3;
      blocks.push({
        type: 'heading',
        level,
        text: headingMatch[2].trim(),
      });
      i += 1;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push({
        type: 'blockquote',
        text: quoteLines.join(' ').trim(),
      });
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, ''));
        i += 1;
      }
      blocks.push({
        type: 'list',
        ordered: false,
        items,
      });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push({
        type: 'list',
        ordered: true,
        items,
      });
      continue;
    }

    // Paragraph (collect consecutive plain lines)
    const paragraphLines: string[] = [];
    while (i < lines.length) {
      const current = lines[i].trim();
      if (
        !current ||
        current.startsWith('```') ||
        /^(#{1,3})\s+/.test(current) ||
        current.startsWith('>') ||
        /^[-*+]\s+/.test(current) ||
        /^\d+\.\s+/.test(current)
      ) {
        break;
      }
      paragraphLines.push(current);
      i += 1;
    }

    if (paragraphLines.length > 0) {
      blocks.push({
        type: 'paragraph',
        text: paragraphLines.join(' '),
      });
    }
  }

  return blocks;
}

/**
 * Strip common Markdown syntax into plain text for prompt construction and search.
 */
export function extractPlainTextFromMarkdown(markdown: string): string {
  return normalizeLineEndings(markdown)
    .replace(/```[\s\S]*?```/g, (block) =>
      block.replace(/^```[^\n]*\n?/, '').replace(/```$/, ''),
    )
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/[*_`~]/g, '')
    .trim();
}

/**
 * Inspect raw PDF bytes for header version, approximate page count, and literal text snippets.
 */
export function inspectPdfBuffer(
  bytes: ArrayBuffer,
  fileName: string,
): PdfInspectionResult {
  const uint8 = new Uint8Array(bytes);
  let latin1 = '';
  for (let i = 0; i < uint8.length; i += 1) {
    latin1 += String.fromCharCode(uint8[i]);
  }

  const headerMatch = /^%PDF-(\d+\.\d+)/.exec(latin1);
  const isValidPdf = headerMatch !== null;
  const version = headerMatch ? headerMatch[1] : null;

  // Count page objects (/Type /Page but not /Type /Pages)
  const pageMatches = latin1.match(/\/Type\s*\/Page\b(?!s)/g);
  const pageCountEstimate = pageMatches ? pageMatches.length : 0;

  // Extract simple literal PDF text fragments inside parentheses before Tj/TJ when uncompressed
  const textFragments: string[] = [];
  const tjPattern = /\(([^()]{2,200})\)\s*Tj/g;
  let match: RegExpExecArray | null = tjPattern.exec(latin1);
  while (match !== null && textFragments.length < 40) {
    const cleaned = match[1]
      .replace(/\\[()\\]/g, (m) => m.slice(1))
      .replace(/[^\x20-\x7EÀ-ỹ\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (cleaned.length >= 2) {
      textFragments.push(cleaned);
    }
    match = tjPattern.exec(latin1);
  }

  const extractedText = textFragments.join(' ').trim();
  const sizeLabel = formatFileSize(bytes.byteLength);
  const pageInfo =
    pageCountEstimate > 0 ? `${pageCountEstimate} trang (ước tính)` : 'chưa rõ số trang';
  const summaryText = extractedText
    ? extractedText
    : `Tài liệu PDF "${fileName}" (${sizeLabel}${version ? `, PDF v${version}` : ''}, ${pageInfo}).`;

  return {
    isValidPdf,
    version,
    pageCountEstimate,
    extractedText,
    summaryText,
  };
}

async function readFileAsArrayBuffer(file: File): Promise<ArrayBuffer> {
  if (typeof file.arrayBuffer === 'function') {
    return file.arrayBuffer();
  }
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error ?? new Error('Không đọc được file nhị phân'));
    reader.readAsArrayBuffer(file);
  });
}

async function readFileAsText(file: File): Promise<string> {
  if (typeof file.text === 'function') {
    return file.text();
  }
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error ?? new Error('Không đọc được nội dung văn bản'));
    reader.readAsText(file);
  });
}

/**
 * Read an uploaded File (.txt, .md, .pdf) into a ChapterDocument ready for IndexedDB storage.
 */
export async function parseUploadedFile(
  file: File,
  chapterId: string,
): Promise<ChapterDocument> {
  const format = detectDocumentFormat(file.name, file.type);
  if (!format) {
    throw new Error(
      `Định dạng file "${file.name}" chưa được hỗ trợ. Chỉ nhận .txt, .md hoặc .pdf.`,
    );
  }

  const uploadedAt = new Date().toISOString();

  if (format === 'pdf') {
    const rawBytes = await readFileAsArrayBuffer(file);
    const inspection = inspectPdfBuffer(rawBytes, file.name);
    return {
      id: createStudyId('doc'),
      chapterId,
      name: file.name,
      format,
      mimeType: file.type || 'application/pdf',
      sizeBytes: file.size || rawBytes.byteLength,
      textContent: inspection.summaryText,
      rawBytes,
      uploadedAt,
    };
  }

  const rawText = await readFileAsText(file);
  const parsed = parseTextDocument(rawText);
  return {
    id: createStudyId('doc'),
    chapterId,
    name: file.name,
    format,
    mimeType:
      file.type || (format === 'md' ? 'text/markdown' : 'text/plain'),
    sizeBytes: file.size || rawText.length,
    textContent: parsed.textContent,
    uploadedAt,
  };
}
