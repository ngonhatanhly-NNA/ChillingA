import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpenCheck,
  Check,
  ChevronDown,
  ChevronRight,
  FileText,
  FolderPlus,
  Layers,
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
import { SplitStudyStudio } from './SplitStudyStudio';
import {
  STUDY_SPRING,
  SUBJECT_ACCENT_STYLES,
  TOPIC_STATUS_STYLES,
} from './studyTheme';

type StatusFilter = 'all' | TopicStatus;
type ChapterSectionTab = 'all' | 'topics' | 'documents';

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
  const [chapterTab, setChapterTab] = useState<ChapterSectionTab>('all');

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
  const [viewingDocId, setViewingDocId] = useState<string | null>(null);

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
      className="space-y-5"
    >
      {/* Subject Header & Summary */}
      <div className="rounded-3xl glass-panel p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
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
            <h3 className="text-xl font-bold tracking-tight text-slate-50 sm:text-2xl">
              {subject.name}
            </h3>
            {subject.description && (
              <p className="max-w-2xl text-xs leading-relaxed text-slate-400">
                {subject.description}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsAddingChapter((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-500 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-[0_8px_24px_rgba(6,182,212,0.24)] transition hover:brightness-110"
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

        <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_auto] sm:items-center">
          <ProgressBar
            percent={subjectProgress.percent}
            accent={subject.accent}
            label="Tiến độ hoàn thành môn học"
          />
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-slate-300">
              Chưa học: <strong className="font-mono">{subjectProgress.notStartedCount}</strong>
            </span>
            <span className="rounded-xl border border-amber-400/25 bg-amber-400/10 px-3 py-1.5 text-amber-200">
              Đang ôn: <strong className="font-mono">{subjectProgress.reviewingCount}</strong>
            </span>
            <span className="rounded-xl border border-emerald-400/25 bg-emerald-400/10 px-3 py-1.5 text-emerald-200">
              Đã vững: <strong className="font-mono">{subjectProgress.masteredCount}</strong>
            </span>
          </div>
        </div>

        <AnimatePresence>
          {isAddingChapter && (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.18 }}
              onSubmit={handleAddChapterSubmit}
              className="mt-4 space-y-3 overflow-hidden rounded-2xl border border-white/[0.1] bg-[#07090F]/65 p-4"
            >
              <div className="grid gap-2.5 sm:grid-cols-2">
                <input
                  type="text"
                  value={newChapterTitle}
                  onChange={(e) => setNewChapterTitle(e.target.value)}
                  placeholder="Tên chương (vd: Chương 3: Quy hoạch động)"
                  aria-label="Tên chương mới"
                  className="glass-input w-full px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={newChapterDesc}
                  onChange={(e) => setNewChapterDesc(e.target.value)}
                  placeholder="Mô tả ngắn (tùy chọn)"
                  aria-label="Mô tả chương mới"
                  className="glass-input w-full px-3 py-2 text-xs"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddingChapter(false)}
                  className="rounded-xl px-3 py-1.5 text-xs text-slate-400 hover:bg-white/[0.08] hover:text-slate-200"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={!newChapterTitle.trim()}
                  className="rounded-xl bg-cyan-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-cyan-300 disabled:opacity-40"
                >
                  Tạo chương
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Glass Filter & Section Tab Bar */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs text-slate-400">Lọc trạng thái:</span>
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`relative rounded-xl px-2.5 py-1 text-xs font-medium transition ${
                statusFilter === 'all'
                  ? 'border border-white/[0.14] bg-white/[0.12] text-slate-100'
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
                className={`rounded-xl px-2.5 py-1 text-xs font-medium transition ${
                  statusFilter === status
                    ? 'border border-white/[0.14] bg-white/[0.12] text-slate-100'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {TOPIC_STATUS_LABELS[status]}
              </button>
            ))}
          </div>

          <div
            role="tablist"
            aria-label="Chế độ xem trong chương"
            className="flex items-center gap-1 rounded-xl border border-white/[0.08] bg-[#07090F]/60 p-0.5 text-[11px]"
          >
            {(
              [
                { id: 'all', label: 'Tất cả', icon: Layers },
                { id: 'topics', label: 'Dạng bài', icon: Sparkles },
                { id: 'documents', label: 'Tài liệu', icon: FileText },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = chapterTab === id;
              return (
                <button
                  key={id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => setChapterTab(id)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium transition ${
                    active
                      ? 'bg-white/[0.12] text-slate-100 shadow-xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Chapters Accordion List */}
      {subject.chapters.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/[0.12] glass-panel p-10 text-center">
          <p className="text-sm font-semibold text-slate-200">
            Môn học này chưa có chương nào
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Bấm <strong>Thêm chương</strong> ở trên để bắt đầu chia nhỏ nội
            dung ôn tập.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {subject.chapters.map((chapter) => {
            const chapterProgress = calculateChapterProgress(chapter);
            const chapterDocs = documentsByChapter[chapter.id] ?? [];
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

            const activeChapterDoc =
              chapterDocs.find((d) => d.id === viewingDocId) ?? null;
            const activeChapterTopic =
              chapter.topics.find((t) => t.id === analyzingTopicId) ?? null;

            return (
              <article
                key={chapter.id}
                className={`overflow-hidden rounded-3xl glass-card transition ${
                  isExpanded
                    ? 'border-white/[0.16] shadow-[0_14px_42px_rgba(0,0,0,0.45)]'
                    : ''
                }`}
              >
                <div className="p-5">
                  {isEditingChapter ? (
                    <form
                      onSubmit={(e) => handleEditChapterSubmit(e, chapter.id)}
                      className="space-y-2.5 rounded-2xl border border-cyan-400/35 bg-[#07090F]/75 p-3.5"
                    >
                      <input
                        type="text"
                        value={editChapterTitle}
                        onChange={(e) => setEditChapterTitle(e.target.value)}
                        aria-label="Sửa tên chương"
                        className="glass-input w-full px-3 py-2 text-xs"
                      />
                      <input
                        type="text"
                        value={editChapterDesc}
                        onChange={(e) => setEditChapterDesc(e.target.value)}
                        placeholder="Mô tả chương"
                        aria-label="Sửa mô tả chương"
                        className="glass-input w-full px-3 py-2 text-xs"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingChapterId(null)}
                          className="rounded-lg px-2.5 py-1 text-xs text-slate-400 hover:bg-white/[0.08]"
                        >
                          Hủy
                        </button>
                        <button
                          type="submit"
                          disabled={!editChapterTitle.trim()}
                          className="inline-flex items-center gap-1 rounded-lg bg-cyan-400 px-3 py-1 text-xs font-bold text-slate-950 hover:bg-cyan-300 disabled:opacity-40"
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
                        className="flex min-w-0 flex-1 items-start gap-3 text-left"
                      >
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-slate-300">
                          {isExpanded ? (
                            <ChevronDown className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <h4 className="text-sm font-semibold text-slate-100 sm:text-base">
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
                        {chapterDocs.length > 0 && (
                          <span className="rounded-full border border-cyan-400/25 bg-cyan-400/10 px-2.5 py-0.5 text-[11px] font-medium text-cyan-200">
                            {chapterDocs.length} tài liệu
                          </span>
                        )}
                        <span className="rounded-full border border-white/[0.1] bg-white/[0.05] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-slate-200">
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
                              className="rounded-lg bg-rose-500/90 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-500"
                            >
                              Xác nhận
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteChapterId(null)}
                              className="rounded-lg bg-white/10 px-2 py-1 text-[11px] text-slate-300"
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
                              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/[0.08] hover:text-slate-100"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDeleteChapterId(chapter.id)
                              }
                              aria-label={`Xóa chương ${chapter.title}`}
                              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-300"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="mt-3.5">
                    <ProgressBar
                      percent={chapterProgress.percent}
                      accent={subject.accent}
                      size="sm"
                      label={`${chapterProgress.masteredCount}/${chapterProgress.totalTopics} dạng bài đã vững`}
                    />
                  </div>
                </div>

                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      key={`chapter-body-${chapter.id}`}
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6, transition: { duration: 0.14 } }}
                      transition={STUDY_SPRING}
                      className="border-t border-white/[0.07] bg-[#07090F]/45 p-5"
                    >
                      {(chapterTab === 'all' || chapterTab === 'topics') && (
                        <div>
                          <div className="mb-3 flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-200">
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
                              className="inline-flex items-center gap-1.5 rounded-xl glass-button px-3 py-1.5 text-xs font-medium text-slate-100"
                            >
                              <Plus className="h-3.5 w-3.5 text-cyan-300" />
                              Thêm dạng bài
                            </button>
                          </div>

                          <AnimatePresence>
                            {addingTopicChapterId === chapter.id && (
                              <motion.form
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{ duration: 0.16 }}
                                onSubmit={(e) =>
                                  handleAddTopicSubmit(e, chapter.id)
                                }
                                className="mb-3.5 space-y-2.5 overflow-hidden rounded-2xl border border-white/[0.1] bg-[#07090F]/70 p-3.5"
                              >
                                <div className="grid gap-2.5 sm:grid-cols-[1fr_auto]">
                                  <input
                                    type="text"
                                    value={newTopicTitle}
                                    onChange={(e) =>
                                      setNewTopicTitle(e.target.value)
                                    }
                                    placeholder="Tên dạng bài (vd: Tìm đường đi ngắn nhất Dijkstra)"
                                    aria-label="Tên dạng bài mới"
                                    className="glass-input w-full px-3 py-2 text-xs"
                                  />
                                  <select
                                    value={newTopicStatus}
                                    onChange={(e) =>
                                      setNewTopicStatus(
                                        e.target.value as TopicStatus,
                                      )
                                    }
                                    aria-label="Trạng thái dạng bài mới"
                                    className="glass-input px-3 py-2 text-xs"
                                  >
                                    {TOPIC_STATUS_ORDER.map((status) => (
                                      <option
                                        key={status}
                                        value={status}
                                        className="bg-[#0B0F19]"
                                      >
                                        {TOPIC_STATUS_LABELS[status]}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <input
                                  type="text"
                                  value={newTopicNotes}
                                  onChange={(e) =>
                                    setNewTopicNotes(e.target.value)
                                  }
                                  placeholder="Ghi chú mẹo giải / công thức (tùy chọn)"
                                  aria-label="Ghi chú dạng bài mới"
                                  className="glass-input w-full px-3 py-2 text-xs"
                                />
                                <div className="flex justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setAddingTopicChapterId(null)
                                    }
                                    className="rounded-xl px-3 py-1.5 text-xs text-slate-400 hover:bg-white/[0.08]"
                                  >
                                    Hủy
                                  </button>
                                  <button
                                    type="submit"
                                    disabled={!newTopicTitle.trim()}
                                    className="rounded-xl bg-cyan-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-cyan-300 disabled:opacity-40"
                                  >
                                    Lưu dạng bài
                                  </button>
                                </div>
                              </motion.form>
                            )}
                          </AnimatePresence>

                          {filteredTopics.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-white/[0.1] bg-white/[0.02] p-5 text-center text-xs text-slate-400">
                              {chapter.topics.length === 0
                                ? 'Chưa có dạng bài nào trong chương này.'
                                : 'Không có dạng bài nào khớp bộ lọc trạng thái.'}
                            </div>
                          ) : (
                            <ul className="space-y-2.5">
                              {filteredTopics.map((topic) => {
                                if (editingTopicId === topic.id) {
                                  return (
                                    <li
                                      key={topic.id}
                                      className="rounded-2xl border border-cyan-400/35 bg-[#07090F]/75 p-3.5"
                                    >
                                      <form
                                        onSubmit={(e) =>
                                          handleEditTopicSubmit(
                                            e,
                                            chapter.id,
                                            topic.id,
                                          )
                                        }
                                        className="space-y-2.5"
                                      >
                                        <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                                          <input
                                            type="text"
                                            value={editTopicTitle}
                                            onChange={(e) =>
                                              setEditTopicTitle(e.target.value)
                                            }
                                            aria-label="Sửa tên dạng bài"
                                            className="glass-input w-full px-3 py-1.5 text-xs"
                                          />
                                          <select
                                            value={editTopicStatus}
                                            onChange={(e) =>
                                              setEditTopicStatus(
                                                e.target.value as TopicStatus,
                                              )
                                            }
                                            aria-label="Sửa trạng thái dạng bài"
                                            className="glass-input px-2.5 py-1.5 text-xs"
                                          >
                                            {TOPIC_STATUS_ORDER.map(
                                              (status) => (
                                                <option
                                                  key={status}
                                                  value={status}
                                                  className="bg-[#0B0F19]"
                                                >
                                                  {TOPIC_STATUS_LABELS[status]}
                                                </option>
                                              ),
                                            )}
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
                                          className="glass-input w-full px-3 py-1.5 text-xs"
                                        />
                                        <div className="flex justify-end gap-2">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setEditingTopicId(null)
                                            }
                                            className="rounded-lg px-2.5 py-1 text-xs text-slate-400 hover:bg-white/[0.08]"
                                          >
                                            Hủy
                                          </button>
                                          <button
                                            type="submit"
                                            disabled={!editTopicTitle.trim()}
                                            className="inline-flex items-center gap-1 rounded-lg bg-cyan-400 px-3 py-1 text-xs font-bold text-slate-950 hover:bg-cyan-300 disabled:opacity-40"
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
                                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.03] px-4 py-3 transition hover:border-white/[0.15] hover:bg-white/[0.05]"
                                  >
                                    <div className="min-w-0 flex-1">
                                      <p className="text-xs font-semibold text-slate-100 sm:text-sm">
                                        {topic.title}
                                      </p>
                                      {topic.notes && (
                                        <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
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
                                          const active =
                                            topic.status === status;
                                          const style =
                                            TOPIC_STATUS_STYLES[status];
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
                                              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-medium transition ${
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

                                      <div className="flex items-center gap-1 border-l border-white/[0.08] pl-2">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setAnalyzingTopicId((prev) =>
                                              prev === topic.id
                                                ? null
                                                : topic.id,
                                            )
                                          }
                                          aria-label={`Phân tích dạng bài ${topic.title}`}
                                          className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-semibold transition ${
                                            analyzingTopicId === topic.id
                                              ? 'border-indigo-400/50 bg-indigo-500/25 text-indigo-100 shadow-[0_0_16px_rgba(99,102,241,0.25)]'
                                              : 'border-indigo-400/25 bg-indigo-500/10 text-indigo-200 hover:bg-indigo-500/20'
                                          }`}
                                        >
                                          <Sparkles className="h-3 w-3" />
                                          Phân tích
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => startEditTopic(topic)}
                                          aria-label={`Sửa dạng bài ${topic.title}`}
                                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/[0.08] hover:text-slate-100"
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
                                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-300"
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
                        </div>
                      )}

                      {(chapterTab === 'all' || chapterTab === 'documents') && (
                        <ChapterDocumentsSection
                          chapterId={chapter.id}
                          documents={chapterDocs}
                          onUploadFiles={onUploadChapterFiles}
                          onDeleteDocument={onDeleteChapterDocument}
                          viewingDocId={viewingDocId}
                          onSelectViewDoc={setViewingDocId}
                        />
                      )}

                      {/* Split-Screen Reading & AI Studio */}
                      <AnimatePresence>
                        {(activeChapterDoc || activeChapterTopic) && (
                          <SplitStudyStudio
                            subjectName={subject.name}
                            chapterTitle={chapter.title}
                            documents={chapterDocs}
                            topics={chapter.topics}
                            activeDocument={activeChapterDoc}
                            analyzingTopic={activeChapterTopic}
                            topicAnalyses={topicAnalyses}
                            onSelectDocument={setViewingDocId}
                            onSelectTopic={setAnalyzingTopicId}
                            onSaveTopicAnalysis={onSaveTopicAnalysis}
                          />
                        )}
                      </AnimatePresence>
                    </motion.div>
                  )}
                </AnimatePresence>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
