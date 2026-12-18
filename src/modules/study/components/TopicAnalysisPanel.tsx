import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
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
      className="mt-4 rounded-2xl border border-indigo-400/25 bg-[#0e131d] p-4 shadow-lg shadow-black/20"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-white/8 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-indigo-400/30 bg-indigo-400/12 px-2 py-0.5 text-[11px] font-medium text-indigo-200">
              <Sparkles className="h-3 w-3" />
              AI Study Helper
            </span>
            <span className="text-[11px] text-slate-400">
              {documents.length} tài liệu ngữ cảnh
            </span>
          </div>
          <h5 className="mt-1.5 text-sm font-semibold text-slate-100">
            Phân tích: {topic.title}
          </h5>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng khung phân tích dạng bài"
          className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 space-y-3">
        {/* Goal & Provider controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1">
            {GOALS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setGoal(item)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                  goal === item
                    ? 'bg-indigo-500/25 text-indigo-100 ring-1 ring-indigo-400/40'
                    : 'bg-white/5 text-slate-400 hover:text-slate-200'
                }`}
              >
                {ANALYSIS_GOAL_LABELS[item]}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-white/8 bg-[#151a24] p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setProviderMode('mock')}
              className={`rounded-md px-2 py-1 font-medium transition ${
                providerMode === 'mock'
                  ? 'bg-white/12 text-slate-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Mock AI cục bộ
            </button>
            <button
              type="button"
              onClick={() => setProviderMode('cli_bridge')}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium transition ${
                providerMode === 'cli_bridge'
                  ? 'bg-white/12 text-slate-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Terminal className="h-3 w-3" />
              AI CLI Bridge
            </button>
          </div>
        </div>

        {providerMode === 'cli_bridge' && (
          <div className="rounded-xl border border-white/8 bg-[#141923] p-2.5">
            <label className="block text-[11px] text-slate-400">
              Local Antigravity CLI Bridge URL (HTTP POST)
              <input
                type="url"
                value={bridgeUrl}
                onChange={(e) => setBridgeUrl(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/10 bg-[#0b0f17] px-2.5 py-1.5 font-mono text-xs text-slate-200 focus:border-indigo-400/50 focus:outline-none"
              />
            </label>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={() => void handleAnalyze()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-400 disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {isAnalyzing ? 'Đang phân tích...' : 'Phân tích ngay'}
          </button>

          <button
            type="button"
            onClick={() => void handleCopyPrompt()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-white/10"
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
            className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs text-slate-400 hover:bg-white/5 hover:text-slate-200"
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
            className="max-h-48 overflow-auto rounded-xl border border-white/8 bg-[#090d14] p-3 font-mono text-[11px] leading-relaxed whitespace-pre-wrap text-slate-300"
          >
            {prompt}
          </pre>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-xs text-rose-200"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
            <span>{errorMessage}</span>
          </div>
        )}

        {savedAnalysis && (
          <div
            data-testid="topic-analysis-result"
            className="space-y-3 rounded-xl border border-white/10 bg-[#141923] p-3.5 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
              <span className="font-medium text-indigo-200">
                Nguồn: {savedAnalysis.providerLabel}
              </span>
              <span>{ANALYSIS_GOAL_LABELS[savedAnalysis.goal]}</span>
            </div>

            <p className="leading-relaxed text-slate-200">
              {savedAnalysis.summary}
            </p>

            {savedAnalysis.solvingSteps.length > 0 && (
              <div>
                <h6 className="mb-1.5 font-semibold text-amber-200">
                  Các bước xử lý gợi ý
                </h6>
                <ol className="list-decimal space-y-1 pl-4 text-slate-300">
                  {savedAnalysis.solvingSteps.map((step, index) => (
                    <li key={index}>{step}</li>
                  ))}
                </ol>
              </div>
            )}

            {savedAnalysis.commonPitfalls.length > 0 && (
              <div>
                <h6 className="mb-1.5 font-semibold text-rose-200">
                  Lưu ý &amp; lỗi thường gặp
                </h6>
                <ul className="list-disc space-y-1 pl-4 text-slate-300">
                  {savedAnalysis.commonPitfalls.map((pitfall, index) => (
                    <li key={index}>{pitfall}</li>
                  ))}
                </ul>
              </div>
            )}

            {savedAnalysis.matchedExcerpts.length > 0 && (
              <div>
                <h6 className="mb-1.5 font-semibold text-emerald-200">
                  Trích đoạn liên quan từ tài liệu chương
                </h6>
                <ul className="space-y-1 rounded-lg border border-white/6 bg-[#0c1018] p-2.5 font-mono text-[11px] text-slate-300">
                  {savedAnalysis.matchedExcerpts.map((excerpt, index) => (
                    <li key={index}>{excerpt}</li>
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
