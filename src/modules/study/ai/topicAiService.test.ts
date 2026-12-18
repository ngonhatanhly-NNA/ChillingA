import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProblemType } from '../models/studyTypes';
import {
  buildTopicAnalysisPrompt,
  extractRelevantExcerpts,
  extractTopicKeywords,
} from './promptBuilder';
import {
  analyzeTopicWithProvider,
  loadTopicAnalyses,
  runMockTopicAnalysis,
  saveTopicAnalyses,
} from './topicAiService';

const SAMPLE_TOPIC: ProblemType = {
  id: 'top_1',
  title: 'Kỹ thuật Two Pointers trên mảng đã sắp xếp',
  notes: 'Chú ý kiểm tra l < r',
  status: 'reviewing',
  createdAt: '2026-12-17T00:00:00.000Z',
  updatedAt: '2026-12-17T00:00:00.000Z',
};

const SAMPLE_DOCS = [
  {
    name: 'two-pointers.md',
    format: 'md' as const,
    textContent: [
      '# Tóm tắt Two Pointers',
      'Khi mảng đã sắp xếp, dùng hai con trỏ l và r chạy từ hai đầu.',
      'Độ phức tạp thời gian thường đạt O(n).',
    ].join('\n'),
  },
];

describe('AI Helper promptBuilder & topicAiService', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('extracts keywords and ranks relevant document excerpts', () => {
    const keywords = extractTopicKeywords(SAMPLE_TOPIC.title, SAMPLE_TOPIC.notes);
    expect(keywords).toContain('pointers');
    expect(keywords).toContain('sắp');

    const excerpts = extractRelevantExcerpts(SAMPLE_TOPIC, SAMPLE_DOCS);
    expect(excerpts[0]).toContain('[two-pointers.md]');
    expect(excerpts[0]).toContain('hai con trỏ');
  });

  it('builds a structured Vietnamese prompt including subject, chapter, topic, and doc excerpts', () => {
    const prompt = buildTopicAnalysisPrompt({
      subjectName: 'Cấu trúc dữ liệu & Giải thuật',
      chapterTitle: 'Chương 1: Mảng & Hai con trỏ',
      topic: SAMPLE_TOPIC,
      documents: SAMPLE_DOCS,
      goal: 'pitfalls',
    });

    expect(prompt).toContain('Môn học: Cấu trúc dữ liệu & Giải thuật');
    expect(prompt).toContain('Chương: Chương 1: Mảng & Hai con trỏ');
    expect(prompt).toContain('Kỹ thuật Two Pointers trên mảng đã sắp xếp');
    expect(prompt).toContain('Trạng thái hiện tại: Đang ôn');
    expect(prompt).toContain('Ghi chú của mình: Chú ý kiểm tra l < r');
    expect(prompt).toContain('Tài liệu: two-pointers.md (MD)');
    expect(prompt).toContain('bẫy thường gặp');
  });

  it('generates structured local mock analysis and supports persistence', () => {
    const result = runMockTopicAnalysis({
      subjectName: 'DSA',
      chapterTitle: 'Chương 1',
      topic: SAMPLE_TOPIC,
      documents: SAMPLE_DOCS,
      goal: 'overview',
    });

    expect(result.provider).toBe('mock');
    expect(result.solvingSteps.length).toBeGreaterThanOrEqual(3);
    expect(result.commonPitfalls.length).toBeGreaterThanOrEqual(2);
    expect(result.matchedExcerpts.length).toBeGreaterThan(0);

    saveTopicAnalyses({ [SAMPLE_TOPIC.id]: result });
    const loaded = loadTopicAnalyses();
    expect(loaded[SAMPLE_TOPIC.id].summary).toBe(result.summary);
  });

  it('calls local CLI bridge when configured and handles connection failures gracefully', async () => {
    const okFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        summary: 'Phân tích từ Antigravity CLI cục bộ.',
        solvingSteps: ['Bước A', 'Bước B'],
        commonPitfalls: ['Lỗi tràn chỉ số'],
        providerLabel: 'Antigravity CLI Bridge',
      }),
    }) as unknown as typeof fetch;

    const okResult = await analyzeTopicWithProvider(
      {
        subjectName: 'DSA',
        chapterTitle: 'Chương 1',
        topic: SAMPLE_TOPIC,
        documents: SAMPLE_DOCS,
      },
      {
        mode: 'cli_bridge',
        bridgeUrl: 'http://127.0.0.1:4319/api/study/analyze',
        fetcher: okFetch,
      },
    );

    expect(okResult.provider).toBe('cli_bridge');
    expect(okResult.summary).toBe('Phân tích từ Antigravity CLI cục bộ.');
    expect(okResult.solvingSteps).toEqual(['Bước A', 'Bước B']);

    const failFetch = vi
      .fn()
      .mockRejectedValue(new Error('ECONNREFUSED')) as unknown as typeof fetch;

    await expect(
      analyzeTopicWithProvider(
        {
          subjectName: 'DSA',
          chapterTitle: 'Chương 1',
          topic: SAMPLE_TOPIC,
          documents: SAMPLE_DOCS,
        },
        {
          mode: 'cli_bridge',
          fetcher: failFetch,
        },
      ),
    ).rejects.toThrow(/Không kết nối được tới AI CLI Bridge/i);
  });
});
