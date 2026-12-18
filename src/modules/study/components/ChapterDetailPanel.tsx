import { useState, type FormEvent } from 'react';
import {
  BookOpenCheck,
  Check,
  ChevronDown,
  ChevronRight,
  FolderPlus,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  TOPIC_STATUS_LABELS,
  TOPIC_STATUS_ORDER,
  type Chapter,
  type ProblemType,
  type Subject,
  type TopicStatus,
} from '../models/studyTypes';
import type { ChapterDocument } from '../parser/documentTypes';
import type { TopicAnalysisResult } from '../ai/topicAiService';
import {
  calculateChapterProgress,
  calculateSubjectProgress,
} from '../state/studyProgress';
import { ChapterDocumentsSection } from './ChapterDocumentsSection';
import { ProgressBar } from './ProgressBar';
import { TopicAnalysisPanel } from './TopicAnalysisPanel';
import { SUBJECT_ACCENT_STYLES, TOPIC_STATUS_STYLES } from './studyTheme';

type StatusFilter = 'all' | TopicStatus;

interface ChapterDetailPanelProps {
  subject: Subject;
  selectedChapterId: string | null;
  onSelectChapter: (chapterId: string) => void;
  onAddChapter: (
    subjectId: string,
    input: { title: string; description?: string },
  ) => void;
  onUpdateChapter: (
    subjectId: string,
    chapterId: string,
    patch: { title: string; description?: string },
  ) => void;
  onDeleteChapter: (subjectId: string, chapterId: string) => void;
  onAddTopic: (
    subjectId: string,
    chapterId: string,
    input: { title: string; notes?: string; status: TopicStatus },
  ) => void;
  onUpdateTopic: (
    subjectId: string,
    chapterId: string,
    topicId: string,
    patch: { title: string; notes?: string; status: TopicStatus },
  ) => void;
  onSetTopicStatus: (
    subjectId: string,
    chapterId: string,
    topicId: string,
    status: TopicStatus,
  ) => void;
  onDeleteTopic: (subjectId: string, chapterId: string, topicId: string) => void;
  documentsByChapter: Record<string, ChapterDocument[]>;
  onUploadChapterFiles: (chapterId: string, files: File[]) => Promise<void>;
  onDeleteChapterDocument: (chapterId: string, documentId: string) => Promise<void>;
  topicAnalyses: Record<string, TopicAnalysisResult>;
  onSaveTopicAnalysis: (result: TopicAnalysisResult) => void;
}

export function ChapterDetailPanel({
  subject,
  selectedChapterId,
  onSelectChapter,
  onAddChapter,
  onUpdateChapter,
  onDeleteChapter,
  onAddTopic,
  onUpdateTopic,
  onSetTopicStatus,
  onDeleteTopic,
  documentsByChapter,
  onUploadChapterFiles,
  onDeleteChapterDocument,
  topicAnalyses,
  onSaveTopicAnalysis,
}: ChapterDetailPanelProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const [isAddingChapter, setIsAddingChapter] = useState(false);
  const [newChapterTitle, setNewChapterTitle] = useState('');
  const [newChapterDesc, setNewChapterDesc] = useState('');

  const [editingChapterId, setEditingChapterId] = useState<string | null>(null);
  const [editChapterTitle, setEditChapterTitle] = useState('');
  const [editChapterDesc, setEditChapterDesc] = useState('');
  const [confirmDeleteChapterId, setConfirmDeleteChapterId] = useState<
    string | null
  >(null);

  const [addingTopicChapterId, setAddingTopicChapterId] = useState<
    string | null
  >(null);
  const [newTopicTitle, setNewTopicTitle] = useState('');
  const [newTopicNotes, setNewTopicNotes] = useState('');
  const [newTopicStatus, setNewTopicStatus] =
    useState<TopicStatus>('not_started');

  const [editingTopicId, setEditingTopicId] = useState<string | null>(null);
  const [editTopicTitle, setEditTopicTitle] = useState('');
  const [editTopicNotes, setEditTopicNotes] = useState('');
  const [editTopicStatus, setEditTopicStatus] =
    useState<TopicStatus>('not_started');
  const [analyzingTopicId, setAnalyzingTopicId] = useState<string | null>(null);

  const subjectProgress = calculateSubjectProgress(subject);
  const accentStyle = SUBJECT_ACCENT_STYLES[subject.accent];

  const handleAddChapterSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!newChapterTitle.trim()) {
      return;
    }
    onAddChapter(subject.id, {
      title: newChapterTitle,
      description: newChapterDesc,
    });
    setNewChapterTitle('');
    setNewChapterDesc('');
    setIsAddingChapter(false);
  };

  const startEditChapter = (chapter: Chapter) => {
    setEditingChapterId(chapter.id);
    setEditChapterTitle(chapter.title);
    setEditChapterDesc(chapter.description ?? '');
    setConfirmDeleteChapterId(null);
  };

  const handleEditChapterSubmit = (event: FormEvent, chapterId: string) => {
    event.preventDefault();
    if (!editChapterTitle.trim()) {
      return;
    }
    onUpdateChapter(subject.id, chapterId, {
      title: editChapterTitle,
      description: editChapterDesc,
    });
    setEditingChapterId(null);
  };

  const handleAddTopicSubmit = (event: FormEvent, chapterId: string) => {
    event.preventDefault();
    if (!newTopicTitle.trim()) {
      return;
    }
    onAddTopic(subject.id, chapterId, {
      title: newTopicTitle,
      notes: newTopicNotes,
      status: newTopicStatus,
    });
    setNewTopicTitle('');
    setNewTopicNotes('');
    setNewTopicStatus('not_started');
    setAddingTopicChapterId(null);
  };

  const startEditTopic = (topic: ProblemType) => {
    setEditingTopicId(topic.id);
    setEditTopicTitle(topic.title);
    setEditTopicNotes(topic.notes ?? '');
    setEditTopicStatus(topic.status);
  };

  const handleEditTopicSubmit = (
    event: FormEvent,
    chapterId: string,
    topicId: string,
  ) => {
    event.preventDefault();
    if (!editTopicTitle.trim()) {
      return;
    }
    onUpdateTopic(subject.id, chapterId, topicId, {
      title: editTopicTitle,
      notes: editTopicNotes,
      status: editTopicStatus,
    });
    setEditingTopicId(null);
  };

  return (
    <section
      aria-label="Chi tiết môn học và chương"
      className="space-y-4"
    >
      {/* Subject Header & Summary */}
      <div className="rounded-2xl border border-white/8 bg-[#151a24] p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${accentStyle.badge}`}
              >
                <BookOpenCheck className="h-3 w-3" />
                Môn học
              </span>
              <span className="text-xs text-slate-400">
                {subject.chapters.length} chương · {subjectProgress.totalTopics}{' '}
                dạng bài
              </span>
            </div>
            <h3 className="text-xl font-bold text-slate-100">{subject.name}</h3>
            {subject.description && (
              <p className="text-xs leading-relaxed text-slate-400">
                {subject.description}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsAddingChapter((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/90 px-3 py-2 text-xs font-semibold text-slate-950 transition hover:bg-amber-400"
          >
            {isAddingChapter ? (
              <>
                <X className="h-3.5 w-3.5" />
                Đóng
              </>
            ) : (
              <>
                <FolderPlus className="h-3.5 w-3.5" />
                Thêm chương
              </>
            )}
          </button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
          <ProgressBar
            percent={subjectProgress.percent}
            accent={subject.accent}
            label="Tiến độ hoàn thành môn học"
          />
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="rounded-lg border border-white/8 bg-white/[0.03] px-2.5 py-1 text-slate-300">
              Chưa học: <strong>{subjectProgress.notStartedCount}</strong>
            </span>
            <span className="rounded-lg border border-amber-400/20 bg-amber-400/10 px-2.5 py-1 text-amber-200">
              Đang ôn: <strong>{subjectProgress.reviewingCount}</strong>
            </span>
            <span className="rounded-lg border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1 text-emerald-200">
              Đã vững: <strong>{subjectProgress.masteredCount}</strong>
            </span>
          </div>
        </div>

        {isAddingChapter && (
          <form
            onSubmit={handleAddChapterSubmit}
            className="mt-4 space-y-2.5 rounded-xl border border-white/10 bg-[#0e1219] p-3.5"
          >
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={newChapterTitle}
                onChange={(e) => setNewChapterTitle(e.target.value)}
                placeholder="Tên chương (vd: Chương 3: Quy hoạch động)"
                aria-label="Tên chương mới"
                className="w-full rounded-lg border border-white/10 bg-[#151a24] px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400/50 focus:outline-none"
              />
              <input
                type="text"
                value={newChapterDesc}
                onChange={(e) => setNewChapterDesc(e.target.value)}
                placeholder="Mô tả ngắn (tùy chọn)"
                aria-label="Mô tả chương mới"
                className="w-full rounded-lg border border-white/10 bg-[#151a24] px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400/50 focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsAddingChapter(false)}
                className="rounded-lg px-3 py-1.5 text-xs text-slate-400 hover:bg-white/8 hover:text-slate-200"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={!newChapterTitle.trim()}
                className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-40"
              >
                Tạo chương
              </button>
            </div>
          </form>
        )}

        {/* Filter bar */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-white/6 pt-3">
          <span className="mr-1 text-xs text-slate-400">Lọc trạng thái:</span>
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
              statusFilter === 'all'
                ? 'bg-white/12 text-slate-100'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Tất cả
          </button>
          {TOPIC_STATUS_ORDER.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                statusFilter === status
                  ? 'bg-white/12 text-slate-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {TOPIC_STATUS_LABELS[status]}
            </button>
          ))}
        </div>
      </div>

      {/* Chapters List */}
      {subject.chapters.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 bg-[#151a24] p-8 text-center">
          <p className="text-sm font-medium text-slate-300">
            Môn học này chưa có chương nào
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Bấm <strong>Thêm chương</strong> ở trên để bắt đầu chia nhỏ nội
            dung ôn tập.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {subject.chapters.map((chapter) => {
            const chapterProgress = calculateChapterProgress(chapter);
            const isExpanded =
              selectedChapterId === chapter.id || subject.chapters.length === 1;
            const isEditingChapter = editingChapterId === chapter.id;
            const isConfirmingDelete = confirmDeleteChapterId === chapter.id;
            const filteredTopics =
              statusFilter === 'all'
                ? chapter.topics
                : chapter.topics.filter(
                    (topic) => topic.status === statusFilter,
                  );

            return (
              <article
                key={chapter.id}
                className={`rounded-2xl border bg-[#151a24] transition ${
                  isExpanded ? 'border-white/15' : 'border-white/8'
                }`}
              >
                <div className="p-4">
                  {isEditingChapter ? (
                    <form
                      onSubmit={(e) => handleEditChapterSubmit(e, chapter.id)}
                      className="space-y-2.5 rounded-xl border border-amber-400/35 bg-[#0e1219] p-3"
                    >
                      <input
                        type="text"
                        value={editChapterTitle}
                        onChange={(e) => setEditChapterTitle(e.target.value)}
                        aria-label="Sửa tên chương"
                        className="w-full rounded-lg border border-white/10 bg-[#151a24] px-3 py-1.5 text-xs text-slate-100 focus:border-amber-400/50 focus:outline-none"
                      />
                      <input
                        type="text"
                        value={editChapterDesc}
                        onChange={(e) => setEditChapterDesc(e.target.value)}
                        placeholder="Mô tả chương"
                        aria-label="Sửa mô tả chương"
                        className="w-full rounded-lg border border-white/10 bg-[#151a24] px-3 py-1.5 text-xs text-slate-100 focus:border-amber-400/50 focus:outline-none"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingChapterId(null)}
                          className="rounded-lg px-2.5 py-1 text-xs text-slate-400 hover:bg-white/8"
                        >
                          Hủy
                        </button>
                        <button
                          type="submit"
                          disabled={!editChapterTitle.trim()}
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-40"
                        >
                          <Check className="h-3 w-3" />
                          Lưu
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onSelectChapter(chapter.id)}
                        className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
                      >
                        <span className="mt-0.5 text-slate-400">
                          {isExpanded ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <h4 className="text-sm font-semibold text-slate-100">
                            {chapter.title}
                          </h4>
                          {chapter.description && (
                            <p className="mt-0.5 text-xs text-slate-400">
                              {chapter.description}
                            </p>
                          )}
                        </div>
                      </button>

                      <div className="flex items-center gap-2">
                        {(documentsByChapter[chapter.id]?.length ?? 0) > 0 && (
                          <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-slate-300">
                            {documentsByChapter[chapter.id].length} tài liệu
                          </span>
                        )}
                        <span className="rounded-full bg-white/6 px-2.5 py-0.5 font-mono text-[11px] text-slate-300">
                          {chapterProgress.percent}%
                        </span>
                        {isConfirmingDelete ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteChapter(subject.id, chapter.id);
                                setConfirmDeleteChapterId(null);
                              }}
                              className="rounded-md bg-rose-500/85 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-rose-500"
                            >
                              Xác nhận
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteChapterId(null)}
                              className="rounded-md bg-white/8 px-1.5 py-0.5 text-[11px] text-slate-300"
                            >
                              Hủy
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => startEditChapter(chapter)}
                              aria-label={`Sửa chương ${chapter.title}`}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/8 hover:text-slate-100"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDeleteChapterId(chapter.id)
                              }
                              aria-label={`Xóa chương ${chapter.title}`}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="mt-3">
                    <ProgressBar
                      percent={chapterProgress.percent}
                      accent={subject.accent}
                      size="sm"
                      label={`${chapterProgress.masteredCount}/${chapterProgress.totalTopics} dạng bài đã vững`}
                    />
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-white/6 bg-[#11151e] p-4">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-300">
                        Danh sách dạng bài ({filteredTopics.length}/
                        {chapter.topics.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setAddingTopicChapterId((prev) =>
                            prev === chapter.id ? null : chapter.id,
                          );
                          setNewTopicTitle('');
                          setNewTopicNotes('');
                          setNewTopicStatus('not_started');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:bg-white/10"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Thêm dạng bài
                      </button>
                    </div>

                    {addingTopicChapterId === chapter.id && (
                      <form
                        onSubmit={(e) => handleAddTopicSubmit(e, chapter.id)}
                        className="mb-3 space-y-2 rounded-xl border border-white/10 bg-[#151a24] p-3"
                      >
                        <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                          <input
                            type="text"
                            value={newTopicTitle}
                            onChange={(e) => setNewTopicTitle(e.target.value)}
                            placeholder="Tên dạng bài (vd: Tìm đường đi ngắn nhất Dijkstra)"
                            aria-label="Tên dạng bài mới"
                            className="w-full rounded-lg border border-white/10 bg-[#0e1219] px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400/50 focus:outline-none"
                          />
                          <select
                            value={newTopicStatus}
                            onChange={(e) =>
                              setNewTopicStatus(e.target.value as TopicStatus)
                            }
                            aria-label="Trạng thái dạng bài mới"
                            className="rounded-lg border border-white/10 bg-[#0e1219] px-2.5 py-1.5 text-xs text-slate-100 focus:border-amber-400/50 focus:outline-none"
                          >
                            {TOPIC_STATUS_ORDER.map((status) => (
                              <option key={status} value={status}>
                                {TOPIC_STATUS_LABELS[status]}
                              </option>
                            ))}
                          </select>
                        </div>
                        <input
                          type="text"
                          value={newTopicNotes}
                          onChange={(e) => setNewTopicNotes(e.target.value)}
                          placeholder="Ghi chú mẹo giải / công thức (tùy chọn)"
                          aria-label="Ghi chú dạng bài mới"
                          className="w-full rounded-lg border border-white/10 bg-[#0e1219] px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400/50 focus:outline-none"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setAddingTopicChapterId(null)}
                            className="rounded-lg px-2.5 py-1 text-xs text-slate-400 hover:bg-white/8"
                          >
                            Hủy
                          </button>
                          <button
                            type="submit"
                            disabled={!newTopicTitle.trim()}
                            className="rounded-lg bg-amber-500 px-3 py-1 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-40"
                          >
                            Lưu dạng bài
                          </button>
                        </div>
                      </form>
                    )}

                    {filteredTopics.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-white/8 p-4 text-center text-xs text-slate-400">
                        {chapter.topics.length === 0
                          ? 'Chưa có dạng bài nào trong chương này.'
                          : 'Không có dạng bài nào khớp bộ lọc trạng thái.'}
                      </div>
                    ) : (
                      <ul className="space-y-2">
                        {filteredTopics.map((topic) => {
                          if (editingTopicId === topic.id) {
                            return (
                              <li
                                key={topic.id}
                                className="rounded-xl border border-amber-400/35 bg-[#151a24] p-3"
                              >
                                <form
                                  onSubmit={(e) =>
                                    handleEditTopicSubmit(
                                      e,
                                      chapter.id,
                                      topic.id,
                                    )
                                  }
                                  className="space-y-2"
                                >
                                  <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                                    <input
                                      type="text"
                                      value={editTopicTitle}
                                      onChange={(e) =>
                                        setEditTopicTitle(e.target.value)
                                      }
                                      aria-label="Sửa tên dạng bài"
                                      className="w-full rounded-lg border border-white/10 bg-[#0e1219] px-3 py-1.5 text-xs text-slate-100 focus:border-amber-400/50 focus:outline-none"
                                    />
                                    <select
                                      value={editTopicStatus}
                                      onChange={(e) =>
                                        setEditTopicStatus(
                                          e.target.value as TopicStatus,
                                        )
                                      }
                                      aria-label="Sửa trạng thái dạng bài"
                                      className="rounded-lg border border-white/10 bg-[#0e1219] px-2.5 py-1.5 text-xs text-slate-100 focus:border-amber-400/50 focus:outline-none"
                                    >
                                      {TOPIC_STATUS_ORDER.map((status) => (
                                        <option key={status} value={status}>
                                          {TOPIC_STATUS_LABELS[status]}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                  <input
                                    type="text"
                                    value={editTopicNotes}
                                    onChange={(e) =>
                                      setEditTopicNotes(e.target.value)
                                    }
                                    placeholder="Ghi chú dạng bài"
                                    aria-label="Sửa ghi chú dạng bài"
                                    className="w-full rounded-lg border border-white/10 bg-[#0e1219] px-3 py-1.5 text-xs text-slate-100 focus:border-amber-400/50 focus:outline-none"
                                  />
                                  <div className="flex justify-end gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setEditingTopicId(null)}
                                      className="rounded-lg px-2.5 py-1 text-xs text-slate-400 hover:bg-white/8"
                                    >
                                      Hủy
                                    </button>
                                    <button
                                      type="submit"
                                      disabled={!editTopicTitle.trim()}
                                      className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-40"
                                    >
                                      <Check className="h-3 w-3" />
                                      Lưu
                                    </button>
                                  </div>
                                </form>
                              </li>
                            );
                          }

                          return (
                            <li
                              key={topic.id}
                              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/6 bg-[#151a24] px-3.5 py-2.5"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-medium text-slate-100 sm:text-sm">
                                  {topic.title}
                                </p>
                                {topic.notes && (
                                  <p className="mt-0.5 text-[11px] text-slate-400">
                                    {topic.notes}
                                  </p>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                <div
                                  role="group"
                                  aria-label={`Trạng thái của ${topic.title}`}
                                  className="flex items-center gap-1"
                                >
                                  {TOPIC_STATUS_ORDER.map((status) => {
                                    const active = topic.status === status;
                                    const style = TOPIC_STATUS_STYLES[status];
                                    return (
                                      <button
                                        key={status}
                                        type="button"
                                        aria-pressed={active}
                                        onClick={() =>
                                          onSetTopicStatus(
                                            subject.id,
                                            chapter.id,
                                            topic.id,
                                            status,
                                          )
                                        }
                                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                                          active
                                            ? style.activePill
                                            : style.idlePill
                                        }`}
                                      >
                                        <span
                                          className={`h-1.5 w-1.5 rounded-full ${style.dot}`}
                                        />
                                        {TOPIC_STATUS_LABELS[status]}
                                      </button>
                                    );
                                  })}
                                </div>

                                <div className="flex items-center gap-0.5 border-l border-white/8 pl-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setAnalyzingTopicId((prev) =>
                                        prev === topic.id ? null : topic.id,
                                      )
                                    }
                                    aria-label={`Phân tích dạng bài ${topic.title}`}
                                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                                      analyzingTopicId === topic.id
                                        ? 'bg-indigo-500/25 text-indigo-100'
                                        : 'text-indigo-300 hover:bg-indigo-500/15'
                                    }`}
                                  >
                                    <Sparkles className="h-3 w-3" />
                                    Phân tích
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => startEditTopic(topic)}
                                    aria-label={`Sửa dạng bài ${topic.title}`}
                                    className="rounded-lg p-1 text-slate-400 hover:bg-white/8 hover:text-slate-100"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (analyzingTopicId === topic.id) {
                                        setAnalyzingTopicId(null);
                                      }
                                      onDeleteTopic(
                                        subject.id,
                                        chapter.id,
                                        topic.id,
                                      );
                                    }}
                                    aria-label={`Xóa dạng bài ${topic.title}`}
                                    className="rounded-lg p-1 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}

                    {(() => {
                      const inspectedTopic = chapter.topics.find(
                        (item) => item.id === analyzingTopicId,
                      );
                      if (!inspectedTopic) {
                        return null;
                      }
                      return (
                        <TopicAnalysisPanel
                          subjectName={subject.name}
                          chapterTitle={chapter.title}
                          topic={inspectedTopic}
                          documents={documentsByChapter[chapter.id] ?? []}
                          savedAnalysis={topicAnalyses[inspectedTopic.id]}
                          onSaveAnalysis={onSaveTopicAnalysis}
                          onClose={() => setAnalyzingTopicId(null)}
                        />
                      );
                    })()}

                    <ChapterDocumentsSection
                      chapterId={chapter.id}
                      documents={documentsByChapter[chapter.id] ?? []}
                      onUploadFiles={onUploadChapterFiles}
                      onDeleteDocument={onDeleteChapterDocument}
                    />
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
