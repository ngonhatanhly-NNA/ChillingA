import { describe, expect, it } from 'vitest';
import {
  detectDocumentFormat,
  extractPlainTextFromMarkdown,
  formatFileSize,
  inspectPdfBuffer,
  parseMarkdownBlocks,
  parseTextDocument,
  parseUploadedFile,
} from './documentParser';

describe('documentParser', () => {
  it('detects supported formats (.txt, .md, .pdf) and rejects unsupported extensions', () => {
    expect(detectDocumentFormat('notes.txt')).toBe('txt');
    expect(detectDocumentFormat('SUMMARY.MD')).toBe('md');
    expect(detectDocumentFormat('guide.markdown')).toBe('md');
    expect(detectDocumentFormat('slides.pdf')).toBe('pdf');
    expect(detectDocumentFormat('unknown', 'application/pdf')).toBe('pdf');
    expect(detectDocumentFormat('archive.zip')).toBeNull();
  });

  it('normalizes line endings and summarizes plain text documents', () => {
    const parsed = parseTextDocument('Dòng một\r\nDòng hai có năm từ\r\n');
    expect(parsed.textContent).toBe('Dòng một\nDòng hai có năm từ');
    expect(parsed.lineCount).toBe(2);
    expect(parsed.wordCount).toBe(7);
    expect(parsed.preview).toBe('Dòng một Dòng hai có năm từ');
  });

  it('parses Markdown headings, lists, blockquotes, code blocks, and paragraphs safely', () => {
    const md = [
      '# Chương 1: Hai con trỏ',
      '',
      'Kỹ thuật tối ưu vòng lặp trên mảng.',
      '',
      '> Luôn kiểm tra điều kiện l < r',
      '',
      '- Khởi tạo l = 0',
      '- Khởi tạo r = n - 1',
      '',
      '```ts',
      'while (l < r) { l++; }',
      '```',
    ].join('\n');

    const blocks = parseMarkdownBlocks(md);
    expect(blocks).toEqual([
      { type: 'heading', level: 1, text: 'Chương 1: Hai con trỏ' },
      { type: 'paragraph', text: 'Kỹ thuật tối ưu vòng lặp trên mảng.' },
      { type: 'blockquote', text: 'Luôn kiểm tra điều kiện l < r' },
      {
        type: 'list',
        ordered: false,
        items: ['Khởi tạo l = 0', 'Khởi tạo r = n - 1'],
      },
      { type: 'code', language: 'ts', code: 'while (l < r) { l++; }' },
    ]);

    expect(extractPlainTextFromMarkdown(md)).toContain('Chương 1: Hai con trỏ');
    expect(extractPlainTextFromMarkdown(md)).toContain('while (l < r) { l++; }');
  });

  it('inspects PDF header, page count estimate, and uncompressed text snippets', () => {
    const samplePdf = [
      '%PDF-1.4',
      '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
      '2 0 obj << /Type /Pages /Count 2 /Kids [3 0 R 4 0 R] >> endobj',
      '3 0 obj << /Type /Page >> endobj',
      '4 0 obj << /Type /Page >> endobj',
      'BT (Sliding Window Note) Tj ET',
    ].join('\n');
    const bytes = new TextEncoder().encode(samplePdf).buffer;

    const info = inspectPdfBuffer(bytes, 'lecture.pdf');
    expect(info.isValidPdf).toBe(true);
    expect(info.version).toBe('1.4');
    expect(info.pageCountEstimate).toBe(2);
    expect(info.extractedText).toContain('Sliding Window Note');
    expect(info.summaryText).toContain('Sliding Window Note');
  });

  it('parses uploaded File objects and rejects unsupported files', async () => {
    const mdFile = new File(['# Note\nNoi dung'], 'note.md', {
      type: 'text/markdown',
    });
    const doc = await parseUploadedFile(mdFile, 'ch_1');
    expect(doc.chapterId).toBe('ch_1');
    expect(doc.format).toBe('md');
    expect(doc.textContent).toContain('# Note');

    const badFile = new File(['abc'], 'image.png', { type: 'image/png' });
    await expect(parseUploadedFile(badFile, 'ch_1')).rejects.toThrow(
      /chưa được hỗ trợ/i,
    );
    expect(formatFileSize(1536)).toBe('1.5 KB');
  });
});
