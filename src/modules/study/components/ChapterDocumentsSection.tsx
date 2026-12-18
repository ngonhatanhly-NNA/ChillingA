import { useRef, useState, type ChangeEvent } from 'react';
import { Eye, FileText, Trash2, Upload } from 'lucide-react';
import { formatFileSize } from '../parser/documentParser';
import type { ChapterDocument } from '../parser/documentTypes';
import { DocumentViewerPanel } from './DocumentViewerPanel';

interface ChapterDocumentsSectionProps {
  chapterId: string;
  documents: ChapterDocument[];
  onUploadFiles: (chapterId: string, files: File[]) => Promise<void>;
  onDeleteDocument: (chapterId: string, documentId: string) => Promise<void>;
}

const FORMAT_BADGE_STYLES: Record<ChapterDocument['format'], string> = {
  txt: 'border-slate-400/30 bg-slate-400/10 text-slate-200',
  md: 'border-amber-400/30 bg-amber-400/10 text-amber-200',
  pdf: 'border-rose-400/30 bg-rose-400/10 text-rose-200',
};

export function ChapterDocumentsSection({
  chapterId,
  documents,
  onUploadFiles,
  onDeleteDocument,
}: ChapterDocumentsSectionProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [viewingDocId, setViewingDocId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const activeDoc =
    documents.find((doc) => doc.id === viewingDocId) ?? null;

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files ?? []);
    event.target.value = '';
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

  return (
    <div className="mt-4 border-t border-white/6 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileText className="h-3.5 w-3.5 text-amber-300" />
          <span className="text-xs font-medium text-slate-300">
            Tài liệu đính kèm ({documents.length})
          </span>
          <span className="text-[11px] text-slate-500">
            .txt · .md · .pdf (IndexedDB)
          </span>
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
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-amber-400/12 px-2.5 py-1 text-xs font-medium text-amber-200 transition hover:bg-amber-400/20 disabled:opacity-50"
          >
            <Upload className="h-3.5 w-3.5" />
            {isUploading ? 'Đang lưu...' : 'Upload tài liệu'}
          </button>
        </div>
      </div>

      {uploadError && (
        <div
          role="alert"
          className="mt-2 rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
        >
          {uploadError}
        </div>
      )}

      {documents.length === 0 ? (
        <p className="mt-2.5 rounded-xl border border-dashed border-white/8 px-3 py-3 text-center text-[11px] text-slate-400">
          Chưa có tài liệu nào cho chương này. Upload file <code>.txt</code>,{' '}
          <code>.md</code> hoặc <code>.pdf</code> để đọc lại và dùng làm ngữ
          cảnh cho AI phân tích dạng bài.
        </p>
      ) : (
        <ul className="mt-2.5 space-y-1.5">
          {documents.map((doc) => {
            const isViewing = activeDoc?.id === doc.id;
            return (
              <li
                key={doc.id}
                className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition ${
                  isViewing
                    ? 'border-amber-400/35 bg-amber-400/[0.06]'
                    : 'border-white/6 bg-[#151a24]'
                }`}
              >
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <span
                    className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                      FORMAT_BADGE_STYLES[doc.format]
                    }`}
                  >
                    {doc.format}
                  </span>
                  <span className="truncate font-medium text-slate-200">
                    {doc.name}
                  </span>
                  <span className="shrink-0 text-[11px] text-slate-500">
                    {formatFileSize(doc.sizeBytes)}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setViewingDocId((prev) =>
                        prev === doc.id ? null : doc.id,
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-white/8 bg-white/5 px-2 py-1 text-[11px] text-slate-200 hover:bg-white/10"
                  >
                    <Eye className="h-3 w-3" />
                    {isViewing ? 'Ẩn' : 'Xem'}
                  </button>
                  <button
                    type="button"
                    aria-label={`Xóa tài liệu ${doc.name}`}
                    onClick={() => {
                      if (viewingDocId === doc.id) {
                        setViewingDocId(null);
                      }
                      void onDeleteDocument(chapterId, doc.id);
                    }}
                    className="rounded-lg p-1 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {activeDoc && (
        <DocumentViewerPanel
          document={activeDoc}
          onClose={() => setViewingDocId(null)}
        />
      )}
    </div>
  );
}
