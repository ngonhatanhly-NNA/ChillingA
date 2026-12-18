import { describe, expect, it } from 'vitest';
import type { Chapter, ProblemType, Subject } from '../models/studyTypes';
import {
  calculateChapterProgress,
  calculateOverallStudyProgress,
  calculateSubjectProgress,
  calculateTopicsProgress,
} from './studyProgress';

function makeTopic(
  id: string,
  status: ProblemType['status'],
): ProblemType {
  return {
    id,
    title: `Dạng ${id}`,
    status,
    createdAt: '2026-12-17T00:00:00.000Z',
    updatedAt: '2026-12-17T00:00:00.000Z',
  };
}

function makeChapter(id: string, topics: ProblemType[]): Chapter {
  return {
    id,
    title: `Chương ${id}`,
    topics,
    createdAt: '2026-12-17T00:00:00.000Z',
    updatedAt: '2026-12-17T00:00:00.000Z',
  };
}

function makeSubject(id: string, chapters: Chapter[]): Subject {
  return {
    id,
    name: `Môn ${id}`,
    accent: 'amber',
    chapters,
    createdAt: '2026-12-17T00:00:00.000Z',
    updatedAt: '2026-12-17T00:00:00.000Z',
  };
}

describe('studyProgress', () => {
  it('returns 0% and zero counts for an empty topic list', () => {
    expect(calculateTopicsProgress([])).toEqual({
      totalTopics: 0,
      notStartedCount: 0,
      reviewingCount: 0,
      masteredCount: 0,
      percent: 0,
      masteredPercent: 0,
    });
  });

  it('computes weighted percent (reviewing = 50%, mastered = 100%) and strict masteredPercent', () => {
    const topics = [
      makeTopic('1', 'mastered'),
      makeTopic('2', 'reviewing'),
      makeTopic('3', 'not_started'),
      makeTopic('4', 'not_started'),
    ];

    const summary = calculateTopicsProgress(topics);

    expect(summary).toEqual({
      totalTopics: 4,
      notStartedCount: 2,
      reviewingCount: 1,
      masteredCount: 1,
      percent: 38, // (1 + 0.5) / 4 = 37.5% -> 38%
      masteredPercent: 25,
    });
  });

  it('aggregates progress across chapters in a subject and across all subjects', () => {
    const ch1 = makeChapter('c1', [
      makeTopic('t1', 'mastered'),
      makeTopic('t2', 'mastered'),
    ]);
    const ch2 = makeChapter('c2', [
      makeTopic('t3', 'not_started'),
      makeTopic('t4', 'reviewing'),
    ]);
    const sub1 = makeSubject('s1', [ch1, ch2]);
    const sub2 = makeSubject('s2', [
      makeChapter('c3', [makeTopic('t5', 'mastered')]),
    ]);

    expect(calculateChapterProgress(ch1).percent).toBe(100);
    expect(calculateChapterProgress(ch2).percent).toBe(25);
    expect(calculateSubjectProgress(sub1)).toMatchObject({
      totalTopics: 4,
      masteredCount: 2,
      reviewingCount: 1,
      notStartedCount: 1,
      percent: 63,
    });

    expect(calculateOverallStudyProgress([sub1, sub2])).toMatchObject({
      totalTopics: 5,
      masteredCount: 3,
      reviewingCount: 1,
      notStartedCount: 1,
      percent: 70, // (3 + 0.5) / 5 = 70%
    });
  });
});
