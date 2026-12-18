import { useEffect, useMemo, useState } from 'react';
import {
  AlignJustify,
  Code2,
  Download,
  FileText,
  Type,
  X,
} from 'lucide-react';
import {
  formatFileSize,
  parseMarkdownBlocks,
  parseTextDocument,
} from '../parser/documentParser';
import type { ChapterDocument } from '../parser/documentTypes';

interface DocumentViewerPanelProps {
  document: ChapterDocument;
  onClose: () => void;
  expandedHeight?: boolean;
}

type ReaderFontSize = 'sm' | 'md' | 'lg';
type ReaderFontFamily = 'sans' | 'mono';

const FONT_SIZE_CLASSES: Record<ReaderFontSize, string> = {
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-[15px]',
};

const FONT_SIZE_LABELS: Record<ReaderFontSize, string> = {
  sm: 'A-',
  md: 'A',
  lg: 'A+',
};

export function DocumentViewerPanel({
  document,
  onClose,
  expandedHeight = false,
}: DocumentViewerPanelProps) {
  const [showRawMarkdown, setShowRawMarkdown] = useState(false);
  const [fontSize, setFontSize] = useState<ReaderFontSize>('md');
  const [fontFamily, setFontFamily] = useState<ReaderFontFamily>('sans');
  const [airySpacing, setAirySpacing] = useState(true);
  const [pdfObjectUrl, setPdfObjectUrl] = useState<string | null>(null);

  useEffect(() => {
    setShowRawMarkdown(false);
  }, [document.id]);

  useEffect(() => {
    if (
      document.format !== 'pdf' ||
      !document.rawBytes ||
      typeof URL === 'undefined' ||
      typeof URL.createObjectURL !== 'function'
    ) {
      setPdfObjectUrl(null);
      return;
    }

    const blob = new Blob([document.rawBytes], { type: 'application/pdf' });
    const objectUrl = URL.createObjectURL(blob);
    setPdfObjectUrl(objectUrl);

    return () => {
      if (typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [document]);

  const textSummary = useMemo(
    () => parseTextDocument(document.textContent),
    [document.textContent],
  );

  const markdownBlocks = useMemo(
    () =>
      document.format === 'md'
        ? parseMarkdownBlocks(document.textContent)
        : [],
    [document.format, document.textContent],
  );

  const scrollBodyClass = expandedHeight ? 'max-h-[65vh]' : 'max-h-[420px]';
  const typographyClass = `${FONT_SIZE_CLASSES[fontSize]} ${
    airySpacing ? 'leading-loose' : 'leading-relaxed'
  } ${fontFamily === 'mono' ? 'font-mono' : 'font-sans'}`;

  return (
    <div
      role="region"
      aria-label={`Trình đọc tài liệu ${document.name}`}
      className="flex h-full flex-col rounded-2xl border border-white/[0.08] border-t-white/[0.15] bg-[#07090F]/75 p-4 backdrop-blur-2xl shadow-[0_12px_36px_rgba(0,0,0,0.42)]"
    >
      {/* Header & Reader Toolbar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5 border-b border-white/[0.07] pb-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-400/12 text-cyan-200">
            <FileText className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-xs font-semibold text-slate-100 sm:text-sm">
                {document.name}
              </span>
              <span className="rounded-md border border-white/[0.1] bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-200 uppercase">
                {document.format}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              {formatFileSize(document.sizeBytes)}
              {document.format !== 'pdf'
                ? ` · ${textSummary.lineCount} dòng · ${textSummary.wordCount} từ`
                : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Typography Controls for .md and .txt */}
          {document.format !== 'pdf' && (
            <div
              role="group"
              aria-label="Tùy chỉnh kiểu chữ trình đọc"
              className="flex items-center gap-1 rounded-xl border border-white/[0.08] bg-white/[0.03] p-0.5"
            >
              {(['sm', 'md', 'lg'] as ReaderFontSize[]).map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setFontSize(size)}
                  aria-pressed={fontSize === size}
                  title={`Cỡ chữ ${size}`}
                  className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                    fontSize === size
                      ? 'bg-cyan-400/20 text-cyan-100'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {FONT_SIZE_LABELS[size]}
                </button>
              ))}
              <span className="mx-0.5 h-3.5 w-px bg-white/10" />
              <button
                type="button"
                onClick={() =>
                  setFontFamily((prev) => (prev === 'sans' ? 'mono' : 'sans'))
                }
                aria-pressed={fontFamily === 'mono'}
                title="Đổi phông Sans / Mono"
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                  fontFamily === 'mono'
                    ? 'bg-indigo-400/20 text-indigo-100'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Type className="h-3 w-3" />
                {fontFamily === 'mono' ? 'Mono' : 'Sans'}
              </button>
              <button
                type="button"
                onClick={() => setAirySpacing((prev) => !prev)}
                aria-pressed={airySpacing}
                title="Độ giãn dòng thoáng"
                className={`rounded-lg p-1 text-slate-400 transition hover:text-slate-200 ${
                  airySpacing ? 'bg-white/10 text-slate-100' : ''
                }`}
              >
                <AlignJustify className="h-3 w-3" />
              </button>
            </div>
          )}

          {document.format === 'md' && (
            <button
              type="button"
              onClick={() => setShowRawMarkdown((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-xl glass-button px-2.5 py-1.5 text-[11px] font-medium text-slate-200"
            >
              <Code2 className="h-3 w-3 text-cyan-300" />
              {showRawMarkdown ? 'Xem dạng đọc' : 'Xem mã nguồn .md'}
            </button>
          )}

          {document.format === 'pdf' && pdfObjectUrl && (
            <a
              href={pdfObjectUrl}
              download={document.name}
              className="inline-flex items-center gap-1 rounded-xl glass-button px-2.5 py-1.5 text-[11px] font-medium text-slate-200"
            >
              <Download className="h-3 w-3 text-cyan-300" />
              Tải PDF
            </a>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng trình đọc tài liệu"
            className="rounded-xl p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Document Content Area */}
      {document.format === 'txt' && (
        <pre
          className={`${scrollBodyClass} flex-1 overflow-auto rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5 whitespace-pre-wrap text-slate-200 ${typographyClass}`}
        >
          {document.textContent || '(File trống)'}
        </pre>
      )}

      {document.format === 'md' && (
        <div className="flex-1">
          {showRawMarkdown ? (
            <pre
              className={`${scrollBodyClass} overflow-auto rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5 font-mono text-xs leading-relaxed whitespace-pre-wrap text-slate-200`}
            >
              {document.textContent || '(File trống)'}
            </pre>
          ) : (
            <div
              className={`${scrollBodyClass} space-y-3.5 overflow-auto rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5 text-slate-200 ${typographyClass}`}
            >
              {markdownBlocks.length === 0 ? (
                <p className="text-slate-400">(File Markdown trống)</p>
              ) : (
                markdownBlocks.map((block, index) => {
                  if (block.type === 'heading') {
                    const sizeClass =
                      block.level === 1
                        ? 'border-b border-white/[0.08] pb-2 text-lg font-bold tracking-tight text-cyan-100'
                        : block.level === 2
                          ? 'text-base font-semibold text-indigo-200'
                          : 'text-sm font-semibold text-slate-100';
                    return (
                      <h5 key={index} className={sizeClass}>
                        {block.text}
                      </h5>
                    );
                  }
                  if (block.type === 'blockquote') {
                    return (
                      <blockquote
                        key={index}
                        className="rounded-r-xl border-l-2 border-cyan-400/60 bg-cyan-400/[0.05] py-2 pr-3 pl-4 text-slate-200 italic"
                      >
                        {block.text}
                      </blockquote>
                    );
                  }
                  if (block.type === 'code') {
                    return (
                      <pre
                        key={index}
                        className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#05070C] p-3.5 font-mono text-xs text-emerald-200"
                      >
                        <code>{block.code}</code>
                      </pre>
                    );
                  }
                  if (block.type === 'list') {
                    const ListTag = block.ordered ? 'ol' : 'ul';
                    return (
                      <ListTag
                        key={index}
                        className={`space-y-1.5 pl-5 ${
                          block.ordered ? 'list-decimal' : 'list-disc'
                        }`}
                      >
                        {block.items.map((item, idx) => (
                          <li key={idx} className="text-slate-200">
                            {item}
                          </li>
                        ))}
                      </ListTag>
                    );
                  }
                  return (
                    <p key={index} className="text-slate-200/95">
                      {block.text}
                    </p>
                  );
                })
              )}
            </div>
          )}
        </div>
      )}

      {document.format === 'pdf' && (
        <div className="flex flex-1 flex-col space-y-3">
          <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/[0.06] px-4 py-3 text-xs text-cyan-100">
            <p className="font-semibold">Tóm tắt trích xuất PDF</p>
            <p className="mt-1 leading-relaxed text-slate-300">
              {document.textContent}
            </p>
          </div>
          {pdfObjectUrl ? (
            <iframe
              title={document.name}
              src={pdfObjectUrl}
              className={`${
                expandedHeight ? 'h-[58vh]' : 'h-80'
              } w-full rounded-2xl border border-white/[0.1] bg-slate-950`}
            />
          ) : (
            <div className="rounded-2xl border border-dashed border-white/[0.12] bg-white/[0.02] p-6 text-center text-xs text-slate-400">
              Trình duyệt/môi trường hiện tại chưa hỗ trợ nhúng PDF trực tiếp.
              Bạn vẫn có thể dùng thông tin trích xuất ở trên để tạo prompt AI.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
