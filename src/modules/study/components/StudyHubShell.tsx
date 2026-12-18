import { useEffect, useState } from 'react';
import { BookMarked, RotateCcw } from 'lucide-react';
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
import { calculateOverallStudyProgress } from '../state/studyProgress';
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
import { ChapterDetailPanel } from './ChapterDetailPanel';
import { ProgressBar } from './ProgressBar';
import { SubjectListPanel } from './SubjectListPanel';

interface StudyHubShellProps {
  documentRepository?: DocumentRepository;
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

  useEffect(() => {
    saveStudyState(studyState);
  }, [studyState]);

  useEffect(() => {
    saveTopicAnalyses(topicAnalyses);
  }, [topicAnalyses]);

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

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="rounded-3xl border border-amber-400/20 bg-gradient-to-br from-[#191f2b] via-[#151a24] to-[#12161f] p-6 shadow-xl shadow-black/25">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-medium text-amber-300">
              <BookMarked className="h-3.5 w-3.5" />
              Phân khu Học tập
            </span>
            <h2 className="text-2xl font-bold tracking-tight text-slate-100">
              Study Hub
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
              Quản lý lộ trình theo Môn học → Chương → Dạng bài. Cập nhật trạng
              thái ôn tập và theo dõi tiến độ % tự động lưu trên trình duyệt.
            </p>
          </div>

          <div className="w-full rounded-2xl border border-white/10 bg-black/25 p-4 sm:w-72">
            <ProgressBar
              percent={overallProgress.percent}
              label="Tiến độ tổng thể"
              accent="amber"
            />
            <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400">
              <span>{studyState.subjects.length} môn học</span>
              <span>
                {overallProgress.masteredCount}/{overallProgress.totalTopics}{' '}
                dạng đã vững
              </span>
            </div>
          </div>
        </div>
      </header>

      <div className="grid items-start gap-5 lg:grid-cols-[320px_1fr]">
        <SubjectListPanel
          subjects={studyState.subjects}
          selectedSubjectId={selectedSubject?.id ?? null}
          onSelectSubject={handleSelectSubject}
          onAddSubject={handleAddSubject}
          onUpdateSubject={handleUpdateSubject}
          onDeleteSubject={handleDeleteSubject}
        />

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
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-[#151a24] p-10 text-center">
            <p className="text-sm font-semibold text-slate-200">
              Chưa có môn học nào được chọn
            </p>
            <p className="mt-1 max-w-md text-xs text-slate-400">
              Hãy thêm môn học mới ở cột bên trái hoặc tải lại bộ dữ liệu mẫu để
              khám phá nhanh cấu trúc Môn học → Chương → Dạng bài.
            </p>
            <button
              type="button"
              onClick={() => setStudyState(createSampleStudyState())}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-amber-400/30 bg-amber-400/12 px-3.5 py-2 text-xs font-medium text-amber-200 transition hover:bg-amber-400/20"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Tải dữ liệu mẫu
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
