import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ListChecks,
  Quote,
  Sparkles,
  Terminal,
  X,
} from 'lucide-react';
import type { ProblemType } from '../models/studyTypes';
import type { ChapterDocument } from '../parser/documentTypes';
import {
  ANALYSIS_GOAL_LABELS,
  buildTopicAnalysisPrompt,
  type AnalysisGoal,
} from '../ai/promptBuilder';
import {
  DEFAULT_AI_BRIDGE_URL,
  analyzeTopicWithProvider,
  type AiProviderMode,
  type TopicAnalysisResult,
} from '../ai/topicAiService';

interface TopicAnalysisPanelProps {
  subjectName: string;
  chapterTitle: string;
  topic: ProblemType;
  documents: ChapterDocument[];
  savedAnalysis?: TopicAnalysisResult;
  onSaveAnalysis: (result: TopicAnalysisResult) => void;
  onClose: () => void;
}

const GOALS: AnalysisGoal[] = ['overview', 'pitfalls', 'practice'];

export function TopicAnalysisPanel({
  subjectName,
  chapterTitle,
  topic,
  documents,
  savedAnalysis,
  onSaveAnalysis,
  onClose,
}: TopicAnalysisPanelProps) {
  const [goal, setGoal] = useState<AnalysisGoal>(
    savedAnalysis?.goal ?? 'overview',
  );
  const [providerMode, setProviderMode] = useState<AiProviderMode>(
    savedAnalysis?.provider ?? 'mock',
  );
  const [bridgeUrl, setBridgeUrl] = useState(DEFAULT_AI_BRIDGE_URL);
  const [showPromptPreview, setShowPromptPreview] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const prompt = useMemo(
    () =>
      buildTopicAnalysisPrompt({
        subjectName,
        chapterTitle,
        topic,
        documents,
        goal,
      }),
    [subjectName, chapterTitle, topic, documents, goal],
  );

  const handleCopyPrompt = async () => {
    setErrorMessage(null);
    try {
      if (
        typeof navigator !== 'undefined' &&
        navigator.clipboard &&
        typeof navigator.clipboard.writeText === 'function'
      ) {
        await navigator.clipboard.writeText(prompt);
      } else {
        throw new Error('Clipboard API unavailable');
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setShowPromptPreview(true);
      setErrorMessage(
        'Trình duyệt chặn tự động copy. Bạn có thể bôi đen và copy trực tiếp trong khung "Xem trước Prompt" bên dưới.',
      );
    }
  };

  const handleAnalyze = async () => {
    setErrorMessage(null);
    setIsAnalyzing(true);
    try {
      const result = await analyzeTopicWithProvider(
        {
          subjectName,
          chapterTitle,
          topic,
          documents,
          goal,
        },
        {
          mode: providerMode,
          bridgeUrl,
        },
      );
      onSaveAnalysis(result);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Phân tích dạng bài thất bại.',
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <section
      aria-label={`Phân tích dạng bài ${topic.title}`}
      className="flex h-full flex-col rounded-2xl border border-indigo-400/25 border-t-indigo-300/40 bg-gradient-to-br from-[#0B1020]/90 via-[#080B14]/90 to-[#07090F]/90 p-4 backdrop-blur-2xl shadow-[0_14px_40px_rgba(79,70,229,0.16)]"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-white/[0.07] pb-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/35 bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-200">
              <Sparkles className="h-3 w-3" />
              AI Study Studio
            </span>
            <span className="rounded-full border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[11px] text-slate-300">
              {documents.length} tài liệu ngữ cảnh
            </span>
          </div>
          <h5 className="mt-2 truncate text-sm font-bold text-slate-50">
            Phân tích: {topic.title}
          </h5>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng khung phân tích dạng bài"
          className="rounded-xl p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3.5 flex-1 space-y-3.5 overflow-auto pr-0.5">
        {/* Goal & Provider Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {GOALS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setGoal(item)}
                className={`rounded-xl border px-2.5 py-1 text-[11px] font-medium transition ${
                  goal === item
                    ? 'border-indigo-400/45 bg-indigo-500/20 text-indigo-100 shadow-[0_0_14px_rgba(99,102,241,0.2)]'
                    : 'border-white/[0.07] bg-white/[0.03] text-slate-400 hover:border-white/[0.15] hover:text-slate-200'
                }`}
              >
                {ANALYSIS_GOAL_LABELS[item]}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-white/[0.08] bg-[#07090F]/70 p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setProviderMode('mock')}
              className={`rounded-lg px-2.5 py-1 font-medium transition ${
                providerMode === 'mock'
                  ? 'bg-white/[0.12] text-slate-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Mock AI cục bộ
            </button>
            <button
              type="button"
              onClick={() => setProviderMode('cli_bridge')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium transition ${
                providerMode === 'cli_bridge'
                  ? 'bg-white/[0.12] text-slate-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Terminal className="h-3 w-3" />
              AI CLI Bridge
            </button>
          </div>
        </div>

        {providerMode === 'cli_bridge' && (
          <div className="rounded-2xl border border-white/[0.08] bg-[#07090F]/60 p-3">
            <label className="block text-[11px] font-medium text-slate-300">
              Local Antigravity CLI Bridge URL (HTTP POST)
              <input
                type="url"
                value={bridgeUrl}
                onChange={(e) => setBridgeUrl(e.target.value)}
                className="glass-input mt-1.5 w-full px-3 py-1.5 font-mono text-xs"
              />
            </label>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={() => void handleAnalyze()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-3.5 py-2 text-xs font-bold text-white shadow-[0_8px_24px_rgba(79,70,229,0.28)] transition hover:brightness-110 disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {isAnalyzing ? 'Đang phân tích...' : 'Phân tích ngay'}
          </button>

          <button
            type="button"
            onClick={() => void handleCopyPrompt()}
            className="inline-flex items-center gap-1.5 rounded-xl glass-button px-3 py-2 text-xs font-medium text-slate-200"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Đã copy prompt!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Prompt
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowPromptPreview((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs text-slate-400 transition hover:bg-white/[0.06] hover:text-slate-200"
          >
            {showPromptPreview ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                Ẩn Prompt
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                Xem trước Prompt
              </>
            )}
          </button>
        </div>

        {showPromptPreview && (
          <pre
            data-testid="prompt-preview"
            className="max-h-48 overflow-auto rounded-2xl border border-white/[0.08] bg-[#05070C] p-3.5 font-mono text-[11px] leading-relaxed whitespace-pre-wrap text-slate-300"
          >
            {prompt}
          </pre>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-2xl border border-rose-400/35 bg-rose-500/12 p-3 text-xs text-rose-200"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Structured AI Response Cards */}
        {savedAnalysis && (
          <div data-testid="topic-analysis-result" className="space-y-3">
            {/* Card 1: Executive Summary */}
            <div className="rounded-2xl border border-indigo-400/25 bg-gradient-to-br from-indigo-500/[0.1] via-white/[0.03] to-transparent p-3.5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-indigo-200">
                  <BookOpen className="h-3.5 w-3.5" />
                  Nguồn: {savedAnalysis.providerLabel}
                </span>
                <span className="rounded-full border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-slate-300">
                  {ANALYSIS_GOAL_LABELS[savedAnalysis.goal]}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-slate-100">
                {savedAnalysis.summary}
              </p>
            </div>

            {/* Card 2: Solving Steps */}
            {savedAnalysis.solvingSteps.length > 0 && (
              <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5">
                <h6 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-cyan-200">
                  <ListChecks className="h-3.5 w-3.5" />
                  Các bước xử lý gợi ý
                </h6>
                <ol className="space-y-2">
                  {savedAnalysis.solvingSteps.map((step, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-2.5 rounded-xl border border-white/[0.05] bg-[#07090F]/55 px-3 py-2 text-xs leading-relaxed text-slate-200"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cyan-400/15 font-mono text-[10px] font-bold text-cyan-200">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* Card 3: Common Pitfalls */}
            {savedAnalysis.commonPitfalls.length > 0 && (
              <div className="rounded-2xl border border-rose-400/20 bg-rose-500/[0.05] p-3.5">
                <h6 className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-rose-200">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Lưu ý &amp; lỗi thường gặp
                </h6>
                <ul className="space-y-1.5">
                  {savedAnalysis.commonPitfalls.map((pitfall, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-2 text-xs leading-relaxed text-slate-200"
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-400" />
                      <span>{pitfall}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Card 4: Matched Document Excerpts */}
            {savedAnalysis.matchedExcerpts.length > 0 && (
              <div className="rounded-2xl border border-emerald-400/20 bg-emerald-500/[0.05] p-3.5">
                <h6 className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                  <Quote className="h-3.5 w-3.5" />
                  Trích đoạn liên quan từ tài liệu chương
                </h6>
                <ul className="space-y-1.5">
                  {savedAnalysis.matchedExcerpts.map((excerpt, index) => (
                    <li
                      key={index}
                      className="rounded-xl border border-white/[0.06] bg-[#060911]/80 px-3 py-2 font-mono text-[11px] leading-relaxed text-emerald-100/90"
                    >
                      {excerpt}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
