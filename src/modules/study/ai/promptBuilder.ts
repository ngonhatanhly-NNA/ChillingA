import {
  TOPIC_STATUS_LABELS,
  type ProblemType,
} from '../models/studyTypes';
import { extractPlainTextFromMarkdown } from '../parser/documentParser';
import type { ChapterDocument } from '../parser/documentTypes';

export type AnalysisGoal = 'overview' | 'pitfalls' | 'practice';

export const ANALYSIS_GOAL_LABELS: Record<AnalysisGoal, string> = {
  overview: 'Tóm tắt & Các bước giải',
  pitfalls: 'Bẫy thường gặp & Case biên',
  practice: 'Bài tập tự luyện & Gợi ý',
};

export type DocumentPromptSource = Pick<
  ChapterDocument,
  'name' | 'format' | 'textContent'
>;

export interface TopicAnalysisRequest {
  subjectName: string;
  chapterTitle: string;
  topic: ProblemType;
  documents: DocumentPromptSource[];
  goal?: AnalysisGoal;
}

const STOP_WORDS = new Set([
  'của',
  'và',
  'các',
  'cho',
  'trong',
  'với',
  'tại',
  'khi',
  'trên',
  'theo',
  'dạng',
  'bài',
  'chương',
  'the',
  'and',
  'for',
  'with',
]);

/**
 * Extract normalized search keywords from a topic title and optional notes.
 */
export function extractTopicKeywords(
  title: string,
  notes?: string,
): string[] {
  const combined = `${title} ${notes ?? ''}`.toLowerCase();
  const tokens = combined
    .split(/[^a-z0-9à-ỹ]+/i)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
  return Array.from(new Set(tokens));
}

/**
 * Extract lines or snippets from chapter documents relevant to the given topic keywords.
 */
export function extractRelevantExcerpts(
  topic: Pick<ProblemType, 'title' | 'notes'>,
  documents: readonly DocumentPromptSource[],
  maxLinesPerDoc: number = 4,
): string[] {
  if (documents.length === 0) {
    return [];
  }

  const keywords = extractTopicKeywords(topic.title, topic.notes);
  const excerpts: string[] = [];

  for (const doc of documents) {
    const plain =
      doc.format === 'md'
        ? extractPlainTextFromMarkdown(doc.textContent)
        : doc.textContent;
    const lines = plain
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length >= 4);

    if (lines.length === 0) {
      continue;
    }

    const scored = lines
      .map((line, index) => {
        const lower = line.toLowerCase();
        const hits = keywords.reduce(
          (acc, kw) => (lower.includes(kw) ? acc + 1 : acc),
          0,
        );
        return { line, hits, index };
      })
      .filter((item) => item.hits > 0)
      .sort((a, b) => b.hits - a.hits || a.index - b.index)
      .slice(0, maxLinesPerDoc);

    const chosenLines =
      scored.length > 0
        ? scored.map((item) => item.line)
        : lines.slice(0, Math.min(2, maxLinesPerDoc));

    for (const line of chosenLines) {
      excerpts.push(`[${doc.name}] ${line}`);
    }
  }

  return excerpts;
}

/**
 * Build a structured Vietnamese prompt for analyzing a problem type with optional chapter documents.
 */
export function buildTopicAnalysisPrompt(
  request: TopicAnalysisRequest,
): string {
  const goal = request.goal ?? 'overview';
  const statusLabel = TOPIC_STATUS_LABELS[request.topic.status];

  const goalInstruction =
    goal === 'overview'
      ? [
          '1. Tóm tắt lý thuyết/công thức cốt lõi của dạng bài này.',
          '2. Trình bày quy trình các bước giải chuẩn (step-by-step).',
          '3. Nêu 2-3 lỗi sai phổ biến và cách kiểm tra nhanh kết quả.',
        ].join('\n')
      : goal === 'pitfalls'
        ? [
            '1. Liệt kê các bẫy thường gặp và trường hợp biên (edge cases) dễ mất điểm.',
            '2. Chỉ ra dấu hiệu nhận biết nhanh trong đề bài để không nhầm dạng.',
            '3. Đưa ra checklist rà soát trước khi chốt đáp án.',
          ].join('\n')
        : [
            '1. Đưa ra 2 bài tập tự luyện tăng dần độ khó cho dạng bài này.',
            '2. Kèm gợi ý hướng tiếp cận ngắn gọn cho từng bài (chưa giải hết ngay).',
            '3. Ghi chú tiêu chí tự đánh giá để chuyển sang trạng thái "Đã vững".',
          ].join('\n');

  const sections: string[] = [
    'Bạn là trợ lý học tập kỹ thuật cho sinh viên.',
    `Môn học: ${request.subjectName}`,
    `Chương: ${request.chapterTitle}`,
    `Dạng bài cần phân tích: ${request.topic.title}`,
    `Trạng thái hiện tại: ${statusLabel}`,
  ];

  if (request.topic.notes?.trim()) {
    sections.push(`Ghi chú của mình: ${request.topic.notes.trim()}`);
  }

  sections.push(`Yêu cầu phân tích (${ANALYSIS_GOAL_LABELS[goal]}):\n${goalInstruction}`);

  if (request.documents.length > 0) {
    const budgetPerDoc = Math.max(
      400,
      Math.floor(3000 / request.documents.length),
    );
    const docSnippets = request.documents.map((doc) => {
      const plain =
        doc.format === 'md'
          ? extractPlainTextFromMarkdown(doc.textContent)
          : doc.textContent;
      const trimmed = plain.trim();
      const body =
        trimmed.length > budgetPerDoc
          ? `${trimmed.slice(0, budgetPerDoc).trimEnd()}\n...(đã rút gọn)...`
          : trimmed || '(File chưa có nội dung văn bản trích xuất)';
      return `--- Tài liệu: ${doc.name} (${doc.format.toUpperCase()}) ---\n${body}`;
    });

    sections.push(
      `Ngữ cảnh tài liệu đính kèm trong chương:\n${docSnippets.join('\n\n')}`,
    );
  } else {
    sections.push(
      'Ngữ cảnh tài liệu: Hiện chương này chưa có tài liệu đính kèm, hãy giải thích dựa trên kiến thức chuẩn của dạng bài.',
    );
  }

  return sections.join('\n\n');
}
