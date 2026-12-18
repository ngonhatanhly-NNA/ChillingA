import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Columns2,
  FileText,
  GripVertical,
  Maximize2,
  Minimize2,
  Sparkles,
} from 'lucide-react';
import type { ProblemType } from '../models/studyTypes';
import type { ChapterDocument } from '../parser/documentTypes';
import type { TopicAnalysisResult } from '../ai/topicAiService';
import { DocumentViewerPanel } from './DocumentViewerPanel';
import { TopicAnalysisPanel } from './TopicAnalysisPanel';
import { STUDY_SPRING } from './studyTheme';

interface SplitStudyStudioProps {
  subjectName: string;
  chapterTitle: string;
  documents: ChapterDocument[];
  topics: ProblemType[];
  activeDocument: ChapterDocument | null;
  analyzingTopic: ProblemType | null;
  topicAnalyses: Record<string, TopicAnalysisResult>;
  onSelectDocument: (docId: string | null) => void;
  onSelectTopic: (topicId: string | null) => void;
  onSaveTopicAnalysis: (result: TopicAnalysisResult) => void;
}

const SPLIT_PRESETS = [
  { label: '40/60', value: 42 },
  { label: '50/50', value: 50 },
  { label: '60/40', value: 60 },
] as const;

export function SplitStudyStudio({
  subjectName,
  chapterTitle,
  documents,
  topics,
  activeDocument,
  analyzingTopic,
  topicAnalyses,
  onSelectDocument,
  onSelectTopic,
  onSaveTopicAnalysis,
}: SplitStudyStudioProps) {
  const [splitPercent, setSplitPercent] = useState(50);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      if (!draggingRef.current || !containerRef.current) {
        return;
      }
      const rect = containerRef.current.getBoundingClientRect();
      if (!rect.width) {
        return;
      }
      const rawRatio = ((event.clientX - rect.left) / rect.width) * 100;
      const clamped = Math.max(32, Math.min(68, Math.round(rawRatio)));
      setSplitPercent(clamped);
    };

    const handlePointerUp = () => {
      draggingRef.current = false;
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, []);

  if (!activeDocument && !analyzingTopic) {
    return null;
  }

  const isDualSplit = Boolean(activeDocument && analyzingTopic);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8, transition: { duration: 0.14 } }}
      transition={STUDY_SPRING}
      aria-label="Split-Pane Reading và AI Studio"
      className={
        isFullscreen
          ? 'fixed inset-3 z-50 flex flex-col rounded-3xl glass-panel bg-[#07090F]/95 p-5 shadow-[0_24px_80px_rgba(0,0,0,0.8)] sm:inset-6'
          : 'mt-4 rounded-3xl border border-white/[0.1] border-t-white/[0.18] bg-white/[0.03] p-4 backdrop-blur-2xl'
      }
    >
      {/* Studio Control Bar */}
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-400/12 px-2.5 py-1 text-[11px] font-semibold text-cyan-200">
            <Columns2 className="h-3.5 w-3.5" />
            Reading &amp; AI Studio
          </span>

          {/* Quick peer opener when only one side is active */}
          {!analyzingTopic && topics.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-slate-400">
                Mở AI song song:
              </span>
              {topics.slice(0, 2).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSelectTopic(t.id)}
                  className="inline-flex items-center gap-1 rounded-full border border-indigo-400/25 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] text-indigo-200 transition hover:bg-indigo-500/20"
                >
                  <Sparkles className="h-3 w-3" />
                  <span className="max-w-[140px] truncate">{t.title}</span>
                </button>
              ))}
            </div>
          )}

          {!activeDocument && documents.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-slate-400">
                Đọc tài liệu song song:
              </span>
              {documents.slice(0, 2).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => onSelectDocument(d.id)}
                  className="inline-flex items-center gap-1 rounded-full border border-cyan-400/25 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] text-cyan-200 transition hover:bg-cyan-500/20"
                >
                  <FileText className="h-3 w-3" />
                  <span className="max-w-[140px] truncate">{d.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {isDualSplit && (
            <div
              role="group"
              aria-label="Tỷ lệ chia đôi màn hình"
              className={`${
                isFullscreen ? 'hidden md:flex' : 'hidden xl:flex'
              } items-center gap-1 rounded-xl border border-white/[0.08] bg-white/[0.03] p-0.5`}
            >
              {SPLIT_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setSplitPercent(preset.value)}
                  className={`rounded-lg px-2 py-0.5 font-mono text-[10px] font-medium transition ${
                    Math.abs(splitPercent - preset.value) <= 2
                      ? 'bg-white/[0.12] text-slate-100'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsFullscreen((prev) => !prev)}
            aria-label={
              isFullscreen
                ? 'Thu nhỏ Reading & AI Studio'
                : 'Mở rộng Reading & AI Studio'
            }
            className="inline-flex items-center gap-1 rounded-xl glass-button px-2.5 py-1 text-[11px] font-medium text-slate-200"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-3.5 w-3.5 text-cyan-300" />
                Thu nhỏ
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5 text-cyan-300" />
                Toàn màn hình
              </>
            )}
          </button>
        </div>
      </div>

      {/* Split-Pane Layout */}
      <div
        ref={containerRef}
        className={`flex flex-col gap-3 ${
          isFullscreen
            ? 'min-h-0 flex-1 overflow-hidden md:flex-row md:items-stretch md:gap-0'
            : 'xl:flex-row xl:items-stretch xl:gap-0'
        }`}
      >
        {activeDocument && (
          <div
            className="min-w-0 flex-1"
            style={
              isDualSplit
                ? { flexBasis: `${splitPercent}%`, flexGrow: 0, flexShrink: 0 }
                : undefined
            }
          >
            <DocumentViewerPanel
              document={activeDocument}
              onClose={() => onSelectDocument(null)}
              expandedHeight={isFullscreen}
            />
          </div>
        )}

        {isDualSplit && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Kéo để chỉnh độ rộng trình đọc và AI Studio"
            onPointerDown={() => {
              draggingRef.current = true;
            }}
            className={`${
              isFullscreen ? 'hidden md:flex' : 'hidden xl:flex'
            } w-4 shrink-0 cursor-col-resize items-center justify-center text-slate-500 transition hover:text-cyan-300`}
          >
            <div className="flex h-12 w-2 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.04]">
              <GripVertical className="h-3.5 w-3.5" />
            </div>
          </div>
        )}

        {analyzingTopic && (
          <div className="min-w-0 flex-1">
            <TopicAnalysisPanel
              subjectName={subjectName}
              chapterTitle={chapterTitle}
              topic={analyzingTopic}
              documents={documents}
              savedAnalysis={topicAnalyses[analyzingTopic.id]}
              onSaveAnalysis={onSaveTopicAnalysis}
              onClose={() => onSelectTopic(null)}
            />
          </div>
        )}
      </div>
    </motion.div>
  );
}
