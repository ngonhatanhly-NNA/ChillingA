import {
  TOPIC_STATUS_WEIGHTS,
  type Chapter,
  type ProblemType,
  type ProgressSummary,
  type Subject,
} from '../models/studyTypes';

/**
 * Compute progress statistics for a flat list of problem types (topics).
 */
export function calculateTopicsProgress(
  topics: readonly ProblemType[],
): ProgressSummary {
  const totalTopics = topics.length;
  if (totalTopics === 0) {
    return {
      totalTopics: 0,
      notStartedCount: 0,
      reviewingCount: 0,
      masteredCount: 0,
      percent: 0,
      masteredPercent: 0,
    };
  }

  let notStartedCount = 0;
  let reviewingCount = 0;
  let masteredCount = 0;
  let weightedSum = 0;

  for (const topic of topics) {
    if (topic.status === 'not_started') {
      notStartedCount += 1;
    } else if (topic.status === 'reviewing') {
      reviewingCount += 1;
    } else {
      masteredCount += 1;
    }
    weightedSum += TOPIC_STATUS_WEIGHTS[topic.status];
  }

  return {
    totalTopics,
    notStartedCount,
    reviewingCount,
    masteredCount,
    percent: Math.round((weightedSum / totalTopics) * 100),
    masteredPercent: Math.round((masteredCount / totalTopics) * 100),
  };
}

/**
 * Compute progress summary for a single chapter.
 */
export function calculateChapterProgress(chapter: Chapter): ProgressSummary {
  return calculateTopicsProgress(chapter.topics);
}

/**
 * Compute aggregated progress summary across all chapters in a subject.
 */
export function calculateSubjectProgress(subject: Subject): ProgressSummary {
  const allTopics = subject.chapters.flatMap((chapter) => chapter.topics);
  return calculateTopicsProgress(allTopics);
}

/**
 * Compute overall progress summary across all subjects in Study Hub.
 */
export function calculateOverallStudyProgress(
  subjects: readonly Subject[],
): ProgressSummary {
  const allTopics = subjects.flatMap((subject) =>
    subject.chapters.flatMap((chapter) => chapter.topics),
  );
  return calculateTopicsProgress(allTopics);
}
