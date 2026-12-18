import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookMarked,
  RotateCcw,
  Sparkles,
  Stars,
} from 'lucide-react';
import { readFromStorage, writeToStorage } from '../../../shared/storage/localStorage';
import type {
  StudyState,
  SubjectAccent,
  TopicStatus,
} from '../models/studyTypes';
import { parseUploadedFile } from '../parser/documentParser';
import {
  defaultDocumentRepository,
  type DocumentRepository,
} from '../parser/documentStorage';
import type { ChapterDocument } from '../parser/documentTypes';
import {
  loadTopicAnalyses,
  saveTopicAnalyses,
  type TopicAnalysisResult,
} from '../ai/topicAiService';
import {
  calculateChapterProgress,
  calculateOverallStudyProgress,
} from '../state/studyProgress';
import {
  addChapter,
  addSubject,
  addTopic,
  createSampleStudyState,
  deleteChapter,
  deleteSubject,
  deleteTopic,
  getSelectedChapter,
  getSelectedSubject,
  loadStudyState,
  saveStudyState,
  selectChapter,
  selectSubject,
  setTopicStatus,
  updateChapter,
  updateSubject,
  updateTopic,
} from '../state/studyStore';
import { AmbientStudyBackdrop } from './AmbientStudyBackdrop';
import { ChapterDetailPanel } from './ChapterDetailPanel';
import { ProgressBar } from './ProgressBar';
import { SubjectListPanel } from './SubjectListPanel';
import { STUDY_SPRING } from './studyTheme';

const BACKDROP_STORAGE_KEY = 'chillinga:ambient_backdrop';

interface StudyHubShellProps {
  documentRepository?: DocumentRepository;
}

function getDailyFocusGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) {
    return 'Buổi sáng tỉnh táo — khởi động phiên học sâu';
  }
  if (hour < 18) {
    return 'Buổi chiều tập trung — giữ vững nhịp làm chủ kiến thức';
  }
  return 'Đêm tĩnh lặng — không gian lý tưởng để đào sâu bài tập';
}

function groupDocumentsByChapter(
  docs: ChapterDocument[],
): Record<string, ChapterDocument[]> {
  const grouped: Record<string, ChapterDocument[]> = {};
  for (const doc of docs) {
    if (!grouped[doc.chapterId]) {
      grouped[doc.chapterId] = [];
    }
    grouped[doc.chapterId].push(doc);
  }
  return grouped;
}

export function StudyHubShell({
  documentRepository = defaultDocumentRepository,
}: StudyHubShellProps = {}) {
  const [studyState, setStudyState] = useState<StudyState>(() =>
    loadStudyState(),
  );
  const [documentsByChapter, setDocumentsByChapter] = useState<
    Record<string, ChapterDocument[]>
  >({});
  const [topicAnalyses, setTopicAnalyses] = useState<
    Record<string, TopicAnalysisResult>
  >(() => loadTopicAnalyses());
  const [backdropEnabled, setBackdropEnabled] = useState<boolean>(() =>
    readFromStorage<boolean>(BACKDROP_STORAGE_KEY, true),
  );
  const chapterDetailRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    saveStudyState(studyState);
  }, [studyState]);

  useEffect(() => {
    saveTopicAnalyses(topicAnalyses);
  }, [topicAnalyses]);

  useEffect(() => {
    writeToStorage(BACKDROP_STORAGE_KEY, backdropEnabled);
  }, [backdropEnabled]);

  useEffect(() => {
    let active = true;
    void documentRepository.listAll().then((docs) => {
      if (active && docs.length > 0) {
        setDocumentsByChapter(groupDocumentsByChapter(docs));
      }
    });
    return () => {
      active = false;
    };
  }, [documentRepository]);

  const selectedSubject = getSelectedSubject(studyState);
  const selectedChapter = getSelectedChapter(studyState);
  const overallProgress = calculateOverallStudyProgress(studyState.subjects);
  const selectedChapterProgress = selectedChapter
    ? calculateChapterProgress(selectedChapter)
    : null;

  const handleAddSubject = (input: {
    name: string;
    description?: string;
    accent: SubjectAccent;
  }) => {
    setStudyState((prev) => addSubject(prev, input));
  };

  const handleUpdateSubject = (
    subjectId: string,
    patch: { name: string; description?: string; accent: SubjectAccent },
  ) => {
    setStudyState((prev) => updateSubject(prev, subjectId, patch));
  };

  const handleDeleteSubject = (subjectId: string) => {
    const targetSubject = studyState.subjects.find(
      (item) => item.id === subjectId,
    );
    if (targetSubject) {
      for (const chapter of targetSubject.chapters) {
        void documentRepository.deleteByChapter(chapter.id);
      }
      setDocumentsByChapter((prev) => {
        const next = { ...prev };
        for (const chapter of targetSubject.chapters) {
          delete next[chapter.id];
        }
        return next;
      });
    }
    setStudyState((prev) => deleteSubject(prev, subjectId));
  };

  const handleSelectSubject = (subjectId: string) => {
    setStudyState((prev) => selectSubject(prev, subjectId));
  };

  const handleSelectChapter = (chapterId: string) => {
    setStudyState((prev) => selectChapter(prev, chapterId));
  };

  const handleAddChapter = (
    subjectId: string,
    input: { title: string; description?: string },
  ) => {
    setStudyState((prev) => addChapter(prev, subjectId, input));
  };

  const handleUpdateChapter = (
    subjectId: string,
    chapterId: string,
    patch: { title: string; description?: string },
  ) => {
    setStudyState((prev) => updateChapter(prev, subjectId, chapterId, patch));
  };

  const handleDeleteChapter = (subjectId: string, chapterId: string) => {
    void documentRepository.deleteByChapter(chapterId);
    setDocumentsByChapter((prev) => {
      const next = { ...prev };
      delete next[chapterId];
      return next;
    });
    setStudyState((prev) => deleteChapter(prev, subjectId, chapterId));
  };

  const handleAddTopic = (
    subjectId: string,
    chapterId: string,
    input: { title: string; notes?: string; status: TopicStatus },
  ) => {
    setStudyState((prev) => addTopic(prev, subjectId, chapterId, input));
  };

  const handleUpdateTopic = (
    subjectId: string,
    chapterId: string,
    topicId: string,
    patch: { title: string; notes?: string; status: TopicStatus },
  ) => {
    setStudyState((prev) =>
      updateTopic(prev, subjectId, chapterId, topicId, patch),
    );
  };

  const handleSetTopicStatus = (
    subjectId: string,
    chapterId: string,
    topicId: string,
    status: TopicStatus,
  ) => {
    setStudyState((prev) =>
      setTopicStatus(prev, subjectId, chapterId, topicId, status),
    );
  };

  const handleDeleteTopic = (
    subjectId: string,
    chapterId: string,
    topicId: string,
  ) => {
    setStudyState((prev) => deleteTopic(prev, subjectId, chapterId, topicId));
  };

  const handleUploadChapterFiles = async (chapterId: string, files: File[]) => {
    const savedDocs: ChapterDocument[] = [];
    for (const file of files) {
      const parsed = await parseUploadedFile(file, chapterId);
      const stored = await documentRepository.save(parsed);
      savedDocs.push(stored);
    }

    setDocumentsByChapter((prev) => ({
      ...prev,
      [chapterId]: [...(prev[chapterId] ?? []), ...savedDocs],
    }));
  };

  const handleDeleteChapterDocument = async (
    chapterId: string,
    documentId: string,
  ) => {
    await documentRepository.delete(documentId);
    setDocumentsByChapter((prev) => ({
      ...prev,
      [chapterId]: (prev[chapterId] ?? []).filter(
        (doc) => doc.id !== documentId,
      ),
    }));
  };

  const handleSaveTopicAnalysis = (result: TopicAnalysisResult) => {
    setTopicAnalyses((prev) => ({
      ...prev,
      [result.topicId]: result,
    }));
  };

  const handleQuickResume = () => {
    if (selectedSubject && selectedChapter) {
      setStudyState((prev) => selectChapter(prev, selectedChapter.id));
    }
    if (
      chapterDetailRef.current &&
      typeof chapterDetailRef.current.scrollIntoView === 'function'
    ) {
      chapterDetailRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }
  };

  return (
    <>
      <AmbientStudyBackdrop
        enabled={backdropEnabled}
        subjects={studyState.subjects}
        selectedSubjectId={selectedSubject?.id ?? null}
      />

      <div className="relative z-10 mx-auto max-w-7xl space-y-6">
        {/* Cinematic Ambient Hero Header */}
        <motion.header
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={STUDY_SPRING}
          className="relative overflow-hidden rounded-3xl glass-panel p-6 sm:p-7"
        >
          {/* Ambient radial gradient highlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-cyan-500/12 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-indigo-500/15 blur-3xl"
          />

          <div className="relative z-10 flex flex-col gap-6 xl:flex-row xl:items-center xl:justify-between">
            <div className="min-w-0 flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-400/12 px-3 py-1 text-xs font-medium text-cyan-200">
                  <BookMarked className="h-3.5 w-3.5" />
                  Study Workspace
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.04] px-3 py-1 text-[11px] text-slate-300">
                  <Sparkles className="h-3 w-3 text-indigo-300" />
                  {getDailyFocusGreeting()}
                </span>
                <button
                  type="button"
                  aria-pressed={backdropEnabled}
                  onClick={() => setBackdropEnabled((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                    backdropEnabled
                      ? 'border-indigo-400/35 bg-indigo-500/15 text-indigo-200'
                      : 'border-white/[0.08] bg-white/[0.03] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Stars className="h-3 w-3" />
                  Chòm sao: {backdropEnabled ? 'Bật' : 'Tắt'}
                </button>
              </div>

              <div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
                  Study Hub
                </h2>
                <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-300/90">
                  Quản lý lộ trình theo Môn học → Chương → Dạng bài, đọc tài liệu
                  cục bộ và phân tích chuyên sâu cùng AI Studio.
                </p>
              </div>
            </div>

            {/* Right Hero Stats: Overall Mastery Ring + Quick Resume Chapter */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
              <div className="flex items-center gap-4 rounded-2xl border border-white/[0.08] bg-[#07090F]/55 px-5 py-4 backdrop-blur-xl">
                <ProgressBar
                  variant="arc"
                  size="lg"
                  percent={overallProgress.percent}
                  label="Tiến độ tổng thể"
                  accent="sky"
                />
                <div className="space-y-1">
                  <p className="text-xs font-medium text-slate-400">
                    Độ làm chủ tổng thể
                  </p>
                  <p className="font-mono text-sm font-semibold text-slate-100">
                    {overallProgress.masteredCount}/{overallProgress.totalTopics}{' '}
                    dạng vững
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {studyState.subjects.length} môn ·{' '}
                    {overallProgress.reviewingCount} đang ôn
                  </p>
                </div>
              </div>

              {selectedSubject && selectedChapter && selectedChapterProgress && (
                <button
                  type="button"
                  onClick={handleQuickResume}
                  className="group flex min-w-[230px] max-w-xs flex-col justify-between rounded-2xl border border-white/[0.1] border-t-white/[0.18] bg-gradient-to-br from-indigo-500/[0.14] via-white/[0.04] to-cyan-500/[0.1] p-4 text-left transition hover:border-cyan-400/40 hover:shadow-[0_12px_32px_rgba(6,182,212,0.16)]"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold tracking-wider text-cyan-200 uppercase">
                      Tiếp tục nhanh
                    </span>
                    <span className="font-mono text-slate-300">
                      {selectedChapterProgress.percent}%
                    </span>
                  </div>
                  <div className="my-1.5">
                    <p className="truncate text-xs font-medium text-slate-400">
                      {selectedSubject.name}
                    </p>
                    <p className="truncate text-sm font-semibold text-slate-100">
                      {selectedChapter.title}
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-200 transition-transform group-hover:translate-x-0.5">
                    Mở chương đang học
                    <ArrowRight className="h-3 w-3" />
                  </div>
                </button>
              )}
            </div>
          </div>
        </motion.header>

        {/* Main Workspace Grid */}
        <div className="grid items-start gap-6 lg:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)]">
          <SubjectListPanel
            subjects={studyState.subjects}
            selectedSubjectId={selectedSubject?.id ?? null}
            onSelectSubject={handleSelectSubject}
            onAddSubject={handleAddSubject}
            onUpdateSubject={handleUpdateSubject}
            onDeleteSubject={handleDeleteSubject}
          />

          <div ref={chapterDetailRef} id="chapter-detail-workspace">
            {selectedSubject ? (
              <ChapterDetailPanel
                subject={selectedSubject}
                selectedChapterId={selectedChapter?.id ?? null}
                onSelectChapter={handleSelectChapter}
                onAddChapter={handleAddChapter}
                onUpdateChapter={handleUpdateChapter}
                onDeleteChapter={handleDeleteChapter}
                onAddTopic={handleAddTopic}
                onUpdateTopic={handleUpdateTopic}
                onSetTopicStatus={handleSetTopicStatus}
                onDeleteTopic={handleDeleteTopic}
                documentsByChapter={documentsByChapter}
                onUploadChapterFiles={handleUploadChapterFiles}
                onDeleteChapterDocument={handleDeleteChapterDocument}
                topicAnalyses={topicAnalyses}
                onSaveTopicAnalysis={handleSaveTopicAnalysis}
              />
            ) : (
              <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/[0.12] glass-panel p-12 text-center">
                <p className="text-base font-semibold text-slate-100">
                  Chưa có môn học nào được chọn
                </p>
                <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-400">
                  Hãy thêm môn học mới ở cột bên trái hoặc tải lại bộ dữ liệu mẫu
                  để khám phá nhanh cấu trúc Môn học → Chương → Dạng bài.
                </p>
                <button
                  type="button"
                  onClick={() => setStudyState(createSampleStudyState())}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl border border-cyan-400/35 bg-cyan-400/15 px-4 py-2 text-xs font-semibold text-cyan-100 transition hover:bg-cyan-400/25"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Tải dữ liệu mẫu
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
