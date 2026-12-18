import {
  readFromStorage,
  writeToStorage,
} from '../../../shared/storage/localStorage';
import { TOPIC_STATUS_LABELS } from '../models/studyTypes';
import { createStudyId } from '../state/studyStore';
import {
  buildTopicAnalysisPrompt,
  extractRelevantExcerpts,
  type AnalysisGoal,
  type TopicAnalysisRequest,
} from './promptBuilder';

export type AiProviderMode = 'mock' | 'cli_bridge';

export const DEFAULT_AI_BRIDGE_URL = 'http://127.0.0.1:4319/api/study/analyze';
export const TOPIC_ANALYSES_STORAGE_KEY = 'chillinga:topic_analyses:v1';

export interface TopicAnalysisResult {
  id: string;
  topicId: string;
  goal: AnalysisGoal;
  provider: AiProviderMode;
  providerLabel: string;
  prompt: string;
  summary: string;
  solvingSteps: string[];
  commonPitfalls: string[];
  matchedExcerpts: string[];
  generatedAt: string;
}

export interface TopicAnalyzeOptions {
  mode: AiProviderMode;
  bridgeUrl?: string;
  fetcher?: typeof fetch;
}

/**
 * Deterministic local mock analyzer that synthesizes study guidance from topic metadata and chapter docs.
 */
export function runMockTopicAnalysis(
  request: TopicAnalysisRequest,
): TopicAnalysisResult {
  const goal = request.goal ?? 'overview';
  const prompt = buildTopicAnalysisPrompt(request);
  const matchedExcerpts = extractRelevantExcerpts(
    request.topic,
    request.documents,
  );
  const statusLabel = TOPIC_STATUS_LABELS[request.topic.status];

  const statusCoaching =
    request.topic.status === 'not_started'
      ? 'Vì dạng bài đang ở trạng thái "Chưa học", hãy bắt đầu từ định nghĩa gốc và làm 1 ví dụ cơ bản để nắm khung tư duy.'
      : request.topic.status === 'reviewing'
        ? 'Bạn đang ôn dạng bài này: hãy tự viết lại các bước giải không nhìn tài liệu và tập trung vào các trường hợp biên.'
        : 'Dạng bài đã vững: chỉ cần rà lại checklist lỗi sai phổ biến và thử biến thể tổng quát để giữ phản xạ.';

  const noteHint = request.topic.notes?.trim()
    ? ` Ghi chú riêng cần ưu tiên: "${request.topic.notes.trim()}".`
    : '';

  const docContextNote =
    request.documents.length > 0
      ? ` Đã đối chiếu ${request.documents.length} tài liệu đính kèm trong "${request.chapterTitle}".`
      : ' Chưa có tài liệu đính kèm nên gợi ý bám theo khung chuẩn của chương.';

  const summary =
    goal === 'pitfalls'
      ? `Phân tích bẫy & trường hợp biên cho "${request.topic.title}" (${statusLabel}). ${statusCoaching}${noteHint}`
      : goal === 'practice'
        ? `Gợi ý luyện tập chủ động cho "${request.topic.title}" thuộc "${request.subjectName}". ${statusCoaching}${docContextNote}`
        : `Trọng tâm dạng bài "${request.topic.title}" (${request.chapterTitle} — ${request.subjectName}). ${statusCoaching}${noteHint}${docContextNote}`;

  const solvingSteps =
    goal === 'practice'
      ? [
          `Bài tập 1 (Cơ bản): Tự phát biểu bài toán chuẩn cho "${request.topic.title}", xác định dữ kiện đầu vào và điều kiện dừng.`,
          `Bài tập 2 (Biến thể): Thay đổi 1 giả thiết ràng buộc (kích thước biên, phần tử trùng hoặc giá trị âm/bằng 0) và kiểm tra bước xử lý nào cần điều chỉnh.`,
          'Tự kiểm tra: Giải lại hoàn chỉnh dưới bấm giờ Pomodoro 25 phút trước khi chuyển trạng thái sang "Đã vững".',
        ]
      : [
          `Bước 1 — Nhận diện dấu hiệu đề bài: Gạch chân dữ kiện cốt lõi liên quan tới "${request.topic.title}".`,
          'Bước 2 — Thiết lập mô hình / công thức nền: Viết rõ điều kiện áp dụng trước khi biến đổi hoặc lập vòng lặp.',
          'Bước 3 — Triển khai tuần tự và thử kiểm chứng với một ví dụ nhỏ (small test case).',
          'Bước 4 — Kiểm tra giới hạn biên và kết luận đáp án rõ ràng.',
        ];

  const commonPitfalls = [
    'Áp dụng công thức hoặc mẫu giải ngay khi chưa kiểm tra đủ điều kiện giả thiết của đề.',
    'Bỏ sót trường hợp biên (dữ liệu rỗng, 1 phần tử, giá trị trùng hoặc chia cho 0).',
    request.topic.notes?.trim()
      ? `Cần đối chiếu lại lưu ý đã ghi: ${request.topic.notes.trim()}.`
      : 'Chưa ghi chú mẹo giải ngắn sau khi làm xong ví dụ khiến dễ quên khi ôn lại.',
  ];

  return {
    id: createStudyId('ai'),
    topicId: request.topic.id,
    goal,
    provider: 'mock',
    providerLabel: 'Local Mock Analyzer',
    prompt,
    summary,
    solvingSteps,
    commonPitfalls,
    matchedExcerpts,
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Call a local HTTP bridge wrapping Antigravity CLI (or compatible local LLM CLI) to analyze a topic.
 */
export async function runCliBridgeAnalysis(
  request: TopicAnalysisRequest,
  options?: { bridgeUrl?: string; fetcher?: typeof fetch },
): Promise<TopicAnalysisResult> {
  const goal = request.goal ?? 'overview';
  const prompt = buildTopicAnalysisPrompt(request);
  const matchedExcerpts = extractRelevantExcerpts(
    request.topic,
    request.documents,
  );
  const bridgeUrl = options?.bridgeUrl?.trim() || DEFAULT_AI_BRIDGE_URL;
  const fetchImpl = options?.fetcher ?? globalThis.fetch;

  if (typeof fetchImpl !== 'function') {
    throw new Error('Môi trường hiện tại không hỗ trợ fetch tới AI CLI Bridge.');
  }

  let response: Response;
  try {
    response = await fetchImpl(bridgeUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt,
        subjectName: request.subjectName,
        chapterTitle: request.chapterTitle,
        topicTitle: request.topic.title,
        goal,
      }),
    });
  } catch {
    throw new Error(
      `Không kết nối được tới AI CLI Bridge (${bridgeUrl}). Hãy khởi chạy bridge cục bộ hoặc dùng nút "Copy Prompt" / "Local Mock Analyzer".`,
    );
  }

  if (!response.ok) {
    throw new Error(
      `AI CLI Bridge trả về mã lỗi ${response.status}. Kiểm tra lại dịch vụ bridge tại ${bridgeUrl}.`,
    );
  }

  const payload = (await response.json()) as {
    summary?: string;
    output?: string;
    text?: string;
    solvingSteps?: string[];
    commonPitfalls?: string[];
    providerLabel?: string;
  };

  const summary =
    payload.summary?.trim() ||
    payload.output?.trim() ||
    payload.text?.trim() ||
    'Bridge đã phản hồi nhưng chưa có nội dung tóm tắt.';

  const solvingSteps = Array.isArray(payload.solvingSteps)
    ? payload.solvingSteps.filter((item) => typeof item === 'string' && item.trim())
    : [];

  const commonPitfalls = Array.isArray(payload.commonPitfalls)
    ? payload.commonPitfalls.filter((item) => typeof item === 'string' && item.trim())
    : [];

  return {
    id: createStudyId('ai'),
    topicId: request.topic.id,
    goal,
    provider: 'cli_bridge',
    providerLabel: payload.providerLabel?.trim() || 'Antigravity CLI Bridge',
    prompt,
    summary,
    solvingSteps,
    commonPitfalls,
    matchedExcerpts,
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Dispatch topic analysis to either the local mock analyzer or local CLI HTTP bridge.
 */
export async function analyzeTopicWithProvider(
  request: TopicAnalysisRequest,
  options: TopicAnalyzeOptions,
): Promise<TopicAnalysisResult> {
  if (options.mode === 'cli_bridge') {
    return runCliBridgeAnalysis(request, {
      bridgeUrl: options.bridgeUrl,
      fetcher: options.fetcher,
    });
  }
  return runMockTopicAnalysis(request);
}

/**
 * Load saved topic analysis results keyed by topicId from localStorage.
 */
export function loadTopicAnalyses(
  storageKey: string = TOPIC_ANALYSES_STORAGE_KEY,
): Record<string, TopicAnalysisResult> {
  const data = readFromStorage<Record<string, TopicAnalysisResult>>(
    storageKey,
    {},
  );
  return data && typeof data === 'object' ? data : {};
}

/**
 * Persist saved topic analysis results keyed by topicId to localStorage.
 */
export function saveTopicAnalyses(
  analyses: Record<string, TopicAnalysisResult>,
  storageKey: string = TOPIC_ANALYSES_STORAGE_KEY,
): boolean {
  return writeToStorage(storageKey, analyses);
}
