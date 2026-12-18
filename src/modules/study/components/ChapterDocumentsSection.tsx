import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { Eye, FileCode2, FileText, FileType2, Trash2, Upload } from 'lucide-react';
import { formatFileSize } from '../parser/documentParser';
import type { ChapterDocument } from '../parser/documentTypes';
import { DocumentViewerPanel } from './DocumentViewerPanel';

interface ChapterDocumentsSectionProps {
  chapterId: string;
  documents: ChapterDocument[];
  onUploadFiles: (chapterId: string, files: File[]) => Promise<void>;
  onDeleteDocument: (chapterId: string, documentId: string) => Promise<void>;
  /** Optional controlled document id (used when embedded inside SplitStudyStudio). */
  viewingDocId?: string | null;
  onSelectViewDoc?: (documentId: string | null) => void;
}

const FORMAT_BADGE_STYLES: Record<
  ChapterDocument['format'],
  {
    pill: string;
    iconBg: string;
    icon: typeof FileText;
  }
> = {
  txt: {
    pill: 'border-slate-300/25 bg-slate-400/12 text-slate-200',
    iconBg: 'border-slate-400/25 bg-slate-400/10 text-slate-200',
    icon: FileType2,
  },
  md: {
    pill: 'border-cyan-400/30 bg-cyan-400/12 text-cyan-200',
    iconBg: 'border-cyan-400/25 bg-cyan-400/12 text-cyan-200',
    icon: FileCode2,
  },
  pdf: {
    pill: 'border-rose-400/30 bg-rose-400/12 text-rose-200',
    iconBg: 'border-rose-400/25 bg-rose-400/12 text-rose-200',
    icon: FileText,
  },
};

export function ChapterDocumentsSection({
  chapterId,
  documents,
  onUploadFiles,
  onDeleteDocument,
  viewingDocId: controlledViewingDocId,
  onSelectViewDoc,
}: ChapterDocumentsSectionProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [internalViewingDocId, setInternalViewingDocId] = useState<string | null>(
    null,
  );
  const [isUploading, setIsUploading] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const isControlled = onSelectViewDoc !== undefined;
  const activeDocId = isControlled
    ? (controlledViewingDocId ?? null)
    : internalViewingDocId;

  const setActiveDocId = (nextId: string | null) => {
    if (isControlled) {
      onSelectViewDoc(nextId);
    } else {
      setInternalViewingDocId(nextId);
    }
  };

  const activeDoc =
    documents.find((doc) => doc.id === activeDocId) ?? null;

  const processFiles = async (selectedFiles: File[]) => {
    if (selectedFiles.length === 0) {
      return;
    }

    setUploadError(null);
    setIsUploading(true);
    try {
      await onUploadFiles(chapterId, selectedFiles);
    } catch (error) {
      setUploadError(
        error instanceof Error
          ? error.message
          : 'Không thể đọc hoặc lưu tài liệu đã chọn.',
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files ?? []);
    event.target.value = '';
    await processFiles(selectedFiles);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isDraggingOver) {
      setIsDraggingOver(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDraggingOver(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDraggingOver(false);
    const droppedFiles = Array.from(event.dataTransfer?.files ?? []);
    void processFiles(droppedFiles);
  };

  return (
    <div className="mt-5 border-t border-white/[0.07] pt-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-cyan-400/25 bg-cyan-400/10 text-cyan-200">
            <FileText className="h-3.5 w-3.5" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-200">
              Tài liệu đính kèm ({documents.length})
            </span>
            <p className="text-[11px] text-slate-500">
              Lưu cục bộ trong IndexedDB · .txt, .md, .pdf
            </p>
          </div>
        </div>

        <div>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept=".txt,.md,.markdown,.pdf,text/plain,text/markdown,application/pdf"
            aria-label={`Tải tài liệu lên chương ${chapterId}`}
            onChange={(e) => void handleFileChange(e)}
            className="hidden"
          />
          <button
            type="button"
            disabled={isUploading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/30 bg-cyan-400/12 px-3 py-1.5 text-xs font-medium text-cyan-100 transition hover:bg-cyan-400/22 disabled:opacity-50"
          >
            <Upload className="h-3.5 w-3.5" />
            {isUploading ? 'Đang lưu...' : 'Upload tài liệu'}
          </button>
        </div>
      </div>

      {/* Modern Drag & Drop Dropzone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`rounded-2xl border border-dashed p-3.5 transition ${
          isDraggingOver
            ? 'border-cyan-400/70 bg-cyan-400/[0.1] shadow-[0_0_24px_rgba(6,182,212,0.18)]'
            : 'border-white/[0.1] bg-[#07090F]/45 hover:border-white/[0.18]'
        }`}
      >
        {documents.length === 0 ? (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex w-full flex-col items-center justify-center py-3 text-center"
          >
            <Upload className="mb-2 h-5 w-5 text-cyan-300/80" />
            <p className="text-xs font-medium text-slate-200">
              Kéo thả file <code>.txt</code>, <code>.md</code> hoặc{' '}
              <code>.pdf</code> vào đây
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              hoặc bấm để chọn tài liệu làm ngữ cảnh cho Split Reader &amp; AI Studio
            </p>
          </button>
        ) : (
          <div className="space-y-2">
            <ul className="space-y-2">
              {documents.map((doc) => {
                const isViewing = activeDoc?.id === doc.id;
                const badgeStyle = FORMAT_BADGE_STYLES[doc.format];
                const FormatIcon = badgeStyle.icon;

                return (
                  <li
                    key={doc.id}
                    className={`flex flex-wrap items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 text-xs transition ${
                      isViewing
                        ? 'border-cyan-400/45 bg-cyan-400/[0.09] shadow-[0_6px_20px_rgba(6,182,212,0.12)]'
                        : 'border-white/[0.07] bg-white/[0.03] hover:border-white/[0.14] hover:bg-white/[0.05]'
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <div
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${badgeStyle.iconBg}`}
                      >
                        <FormatIcon className="h-3.5 w-3.5" />
                      </div>
                      <span
                        className={`shrink-0 rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${badgeStyle.pill}`}
                      >
                        {doc.format}
                      </span>
                      <span className="truncate font-medium text-slate-100">
                        {doc.name}
                      </span>
                      <span className="shrink-0 font-mono text-[11px] text-slate-400">
                        {formatFileSize(doc.sizeBytes)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveDocId(activeDocId === doc.id ? null : doc.id)
                        }
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                          isViewing
                            ? 'border-cyan-400/40 bg-cyan-400/20 text-cyan-100'
                            : 'border-white/[0.1] bg-white/[0.05] text-slate-200 hover:bg-white/[0.1]'
                        }`}
                      >
                        <Eye className="h-3 w-3" />
                        {isViewing ? 'Ẩn' : 'Xem'}
                      </button>
                      <button
                        type="button"
                        aria-label={`Xóa tài liệu ${doc.name}`}
                        onClick={() => {
                          if (activeDocId === doc.id) {
                            setActiveDocId(null);
                          }
                          void onDeleteDocument(chapterId, doc.id);
                        }}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="pt-1 text-center text-[10px] text-slate-500">
              Kéo thêm file vào khung này bất kỳ lúc nào để đính kèm nhanh
            </p>
          </div>
        )}
      </div>

      {uploadError && (
        <div
          role="alert"
          className="mt-2.5 rounded-xl border border-rose-400/35 bg-rose-500/12 px-3 py-2 text-xs text-rose-200"
        >
          {uploadError}
        </div>
      )}

      {!isControlled && activeDoc && (
        <div className="mt-3">
          <DocumentViewerPanel
            document={activeDoc}
            onClose={() => setActiveDocId(null)}
          />
        </div>
      )}
    </div>
  );
}
