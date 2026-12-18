export type TopicStatus = 'not_started' | 'reviewing' | 'mastered';

export type SubjectAccent = 'amber' | 'emerald' | 'sky' | 'violet' | 'rose';

export interface ProblemType {
  id: string;
  title: string;
  notes?: string;
  status: TopicStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Chapter {
  id: string;
  title: string;
  description?: string;
  topics: ProblemType[];
  createdAt: string;
  updatedAt: string;
}

export interface Subject {
  id: string;
  name: string;
  description?: string;
  accent: SubjectAccent;
  chapters: Chapter[];
  createdAt: string;
  updatedAt: string;
}

export interface StudyState {
  subjects: Subject[];
  selectedSubjectId: string | null;
  selectedChapterId: string | null;
}

export interface ProgressSummary {
  totalTopics: number;
  notStartedCount: number;
  reviewingCount: number;
  masteredCount: number;
  /** Weighted completion percentage (0-100): mastered = 100%, reviewing = 50%, not_started = 0%. */
  percent: number;
  /** Strict mastery percentage (0-100): only mastered topics count. */
  masteredPercent: number;
}

export const TOPIC_STATUS_ORDER: TopicStatus[] = [
  'not_started',
  'reviewing',
  'mastered',
];

export const TOPIC_STATUS_LABELS: Record<TopicStatus, string> = {
  not_started: 'Chưa học',
  reviewing: 'Đang ôn',
  mastered: 'Đã vững',
};

export const TOPIC_STATUS_WEIGHTS: Record<TopicStatus, number> = {
  not_started: 0,
  reviewing: 0.5,
  mastered: 1,
};

export const SUBJECT_ACCENT_OPTIONS: Array<{
  value: SubjectAccent;
  label: string;
}> = [
  { value: 'amber', label: 'Vàng ấm' },
  { value: 'emerald', label: 'Ngọc lục' },
  { value: 'sky', label: 'Xanh dịu' },
  { value: 'violet', label: 'Tím dịu' },
  { value: 'rose', label: 'Hồng ấm' },
];
