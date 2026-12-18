import { useEffect, useMemo, useState } from 'react';
import { Code2, Download, FileText, X } from 'lucide-react';
import {
  formatFileSize,
  parseMarkdownBlocks,
  parseTextDocument,
} from '../parser/documentParser';
import type { ChapterDocument } from '../parser/documentTypes';

interface DocumentViewerPanelProps {
  document: ChapterDocument;
  onClose: () => void;
}

export function DocumentViewerPanel({
  document,
  onClose,
}: DocumentViewerPanelProps) {
  const [showRawMarkdown, setShowRawMarkdown] = useState(false);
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

  return (
    <div
      role="region"
      aria-label={`Trình đọc tài liệu ${document.name}`}
      className="mt-3 rounded-xl border border-amber-400/25 bg-[#0c1017] p-4"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/8 pb-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <FileText className="h-4 w-4 shrink-0 text-amber-300" />
          <span className="truncate text-xs font-semibold text-slate-100">
            {document.name}
          </span>
          <span className="rounded-md bg-white/8 px-1.5 py-0.5 font-mono text-[10px] text-slate-300 uppercase">
            {document.format}
          </span>
          <span className="text-[11px] text-slate-400">
            {formatFileSize(document.sizeBytes)}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {document.format === 'md' && (
            <button
              type="button"
              onClick={() => setShowRawMarkdown((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[11px] text-slate-300 hover:bg-white/10"
            >
              <Code2 className="h-3 w-3" />
              {showRawMarkdown ? 'Xem dạng đọc' : 'Xem mã nguồn .md'}
            </button>
          )}

          {document.format === 'pdf' && pdfObjectUrl && (
            <a
              href={pdfObjectUrl}
              download={document.name}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[11px] text-slate-300 hover:bg-white/10"
            >
              <Download className="h-3 w-3" />
              Tải PDF
            </a>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng trình đọc tài liệu"
            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {document.format === 'txt' && (
        <div className="space-y-2">
          <div className="flex items-center gap-3 text-[11px] text-slate-400">
            <span>{textSummary.lineCount} dòng</span>
            <span>·</span>
            <span>{textSummary.wordCount} từ</span>
          </div>
          <pre className="max-h-72 overflow-auto rounded-xl border border-white/6 bg-[#131822] p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap text-slate-200">
            {document.textContent || '(File trống)'}
          </pre>
        </div>
      )}

      {document.format === 'md' && (
        <div>
          {showRawMarkdown ? (
            <pre className="max-h-72 overflow-auto rounded-xl border border-white/6 bg-[#131822] p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap text-slate-200">
              {document.textContent || '(File trống)'}
            </pre>
          ) : (
            <div className="max-h-72 space-y-2.5 overflow-auto rounded-xl border border-white/6 bg-[#131822] p-4 text-xs leading-relaxed text-slate-200">
              {markdownBlocks.length === 0 ? (
                <p className="text-slate-400">(File Markdown trống)</p>
              ) : (
                markdownBlocks.map((block, index) => {
                  if (block.type === 'heading') {
                    const sizeClass =
                      block.level === 1
                        ? 'text-base font-bold text-amber-200'
                        : block.level === 2
                          ? 'text-sm font-semibold text-amber-100'
                          : 'text-xs font-semibold text-slate-100';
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
                        className="border-l-2 border-amber-400/50 pl-3 text-slate-300 italic"
                      >
                        {block.text}
                      </blockquote>
                    );
                  }
                  if (block.type === 'code') {
                    return (
                      <pre
                        key={index}
                        className="overflow-x-auto rounded-lg border border-white/8 bg-[#0b0e14] p-2.5 font-mono text-[11px] text-emerald-200"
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
                        className={`space-y-1 pl-5 ${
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
                    <p key={index} className="text-slate-200">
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
        <div className="space-y-3">
          <div className="rounded-xl border border-sky-400/20 bg-sky-400/[0.06] px-3 py-2 text-[11px] text-sky-200">
            <p className="font-medium">Khung xem tài liệu PDF</p>
            <p className="mt-0.5 text-slate-300">{document.textContent}</p>
          </div>
          {pdfObjectUrl ? (
            <iframe
              title={document.name}
              src={pdfObjectUrl}
              className="h-80 w-full rounded-xl border border-white/10 bg-slate-950"
            />
          ) : (
            <div className="rounded-xl border border-dashed border-white/10 bg-[#131822] p-4 text-center text-xs text-slate-400">
              Trình duyệt/môi trường hiện tại chưa hỗ trợ nhúng PDF trực tiếp.
              Bạn vẫn có thể dùng thông tin trích xuất ở trên để tạo prompt AI.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
