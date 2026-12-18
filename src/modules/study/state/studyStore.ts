import {
  readFromStorage,
  writeToStorage,
} from '../../../shared/storage/localStorage';
import {
  TOPIC_STATUS_ORDER,
  type Chapter,
  type ProblemType,
  type StudyState,
  type Subject,
  type SubjectAccent,
  type TopicStatus,
} from '../models/studyTypes';

export const STUDY_STORAGE_KEY = 'chillinga:study_state:v1';

const VALID_ACCENTS = new Set<SubjectAccent>([
  'amber',
  'emerald',
  'sky',
  'violet',
  'rose',
]);

const VALID_STATUSES = new Set<TopicStatus>(TOPIC_STATUS_ORDER);

export function createStudyId(prefix: string): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

function normalizeOptionalText(text?: string): string | undefined {
  const trimmed = text?.trim();
  return trimmed ? trimmed : undefined;
}

/**
 * Create a completely empty Study Hub state.
 */
export function createEmptyStudyState(): StudyState {
  return {
    subjects: [],
    selectedSubjectId: null,
    selectedChapterId: null,
  };
}

/**
 * Create a starter Study Hub dataset to demonstrate subjects, chapters, and problem types.
 */
export function createSampleStudyState(): StudyState {
  const timestamp = '2026-12-17T12:00:00.000Z';

  const subjects: Subject[] = [
    {
      id: 'sub_dsa',
      name: 'Cấu trúc dữ liệu & Giải thuật',
      description: 'Ôn tập nền tảng thuật toán, cây, đồ thị và quy hoạch động.',
      accent: 'amber',
      createdAt: timestamp,
      updatedAt: timestamp,
      chapters: [
        {
          id: 'ch_dsa_1',
          title: 'Chương 1: Mảng, Hai con trỏ & Sliding Window',
          description: 'Kỹ thuật tối ưu vòng lặp O(n^2) xuống O(n).',
          createdAt: timestamp,
          updatedAt: timestamp,
          topics: [
            {
              id: 'top_dsa_1',
              title: 'Kỹ thuật Two Pointers trên mảng đã sắp xếp',
              notes: 'Nhớ kiểm tra điều kiện l < r và loại bỏ phần tử trùng.',
              status: 'mastered',
              createdAt: timestamp,
              updatedAt: timestamp,
            },
            {
              id: 'top_dsa_2',
              title: 'Cửa sổ trượt độ dài thay đổi',
              notes: 'Mở rộng r, thu hẹp l khi vi phạm điều kiện.',
              status: 'reviewing',
              createdAt: timestamp,
              updatedAt: timestamp,
            },
            {
              id: 'top_dsa_3',
              title: 'Prefix Sum kết hợp HashMap',
              status: 'not_started',
              createdAt: timestamp,
              updatedAt: timestamp,
            },
          ],
        },
        {
          id: 'ch_dsa_2',
          title: 'Chương 2: Cây & Duyệt đồ thị (BFS / DFS)',
          description: 'Các bài toán tìm đường đi ngắn nhất và thành phần liên thông.',
          createdAt: timestamp,
          updatedAt: timestamp,
          topics: [
            {
              id: 'top_dsa_4',
              title: 'BFS tìm đường đi ngắn nhất trên lưới 2D',
              status: 'mastered',
              createdAt: timestamp,
              updatedAt: timestamp,
            },
            {
              id: 'top_dsa_5',
              title: 'Topological Sort (Kahn & DFS)',
              status: 'not_started',
              createdAt: timestamp,
              updatedAt: timestamp,
            },
          ],
        },
      ],
    },
    {
      id: 'sub_calc',
      name: 'Giải tích 1',
      description: 'Giới hạn, đạo hàm và ứng dụng tích phân.',
      accent: 'sky',
      createdAt: timestamp,
      updatedAt: timestamp,
      chapters: [
        {
          id: 'ch_calc_1',
          title: 'Chương 1: Giới hạn & Liên tục',
          description: 'Khử dạng vô định và khai triển Taylor cơ bản.',
          createdAt: timestamp,
          updatedAt: timestamp,
          topics: [
            {
              id: 'top_calc_1',
              title: 'Quy tắc L’Hôpital cho dạng 0/0 và ∞/∞',
              status: 'reviewing',
              createdAt: timestamp,
              updatedAt: timestamp,
            },
            {
              id: 'top_calc_2',
              title: 'Xét tính liên tục tại điểm ghép hàm',
              status: 'not_started',
              createdAt: timestamp,
              updatedAt: timestamp,
            },
          ],
        },
      ],
    },
  ];

  return {
    subjects,
    selectedSubjectId: subjects[0].id,
    selectedChapterId: subjects[0].chapters[0].id,
  };
}

function sanitizeTopic(raw: unknown): ProblemType | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const obj = raw as Record<string, unknown>;
  const id = typeof obj.id === 'string' && obj.id ? obj.id : createStudyId('top');
  const title = typeof obj.title === 'string' ? obj.title.trim() : '';
  if (!title) {
    return null;
  }
  const status =
    typeof obj.status === 'string' && VALID_STATUSES.has(obj.status as TopicStatus)
      ? (obj.status as TopicStatus)
      : 'not_started';
  const notes = typeof obj.notes === 'string' ? normalizeOptionalText(obj.notes) : undefined;
  const createdAt = typeof obj.createdAt === 'string' ? obj.createdAt : nowIso();
  const updatedAt = typeof obj.updatedAt === 'string' ? obj.updatedAt : createdAt;

  return { id, title, notes, status, createdAt, updatedAt };
}

function sanitizeChapter(raw: unknown): Chapter | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const obj = raw as Record<string, unknown>;
  const id = typeof obj.id === 'string' && obj.id ? obj.id : createStudyId('ch');
  const title = typeof obj.title === 'string' ? obj.title.trim() : '';
  if (!title) {
    return null;
  }
  const description =
    typeof obj.description === 'string'
      ? normalizeOptionalText(obj.description)
      : undefined;
  const rawTopics = Array.isArray(obj.topics) ? obj.topics : [];
  const topics = rawTopics
    .map(sanitizeTopic)
    .filter((topic): topic is ProblemType => topic !== null);
  const createdAt = typeof obj.createdAt === 'string' ? obj.createdAt : nowIso();
  const updatedAt = typeof obj.updatedAt === 'string' ? obj.updatedAt : createdAt;

  return { id, title, description, topics, createdAt, updatedAt };
}

function sanitizeSubject(raw: unknown): Subject | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const obj = raw as Record<string, unknown>;
  const id = typeof obj.id === 'string' && obj.id ? obj.id : createStudyId('sub');
  const name = typeof obj.name === 'string' ? obj.name.trim() : '';
  if (!name) {
    return null;
  }
  const description =
    typeof obj.description === 'string'
      ? normalizeOptionalText(obj.description)
      : undefined;
  const accent =
    typeof obj.accent === 'string' && VALID_ACCENTS.has(obj.accent as SubjectAccent)
      ? (obj.accent as SubjectAccent)
      : 'amber';
  const rawChapters = Array.isArray(obj.chapters) ? obj.chapters : [];
  const chapters = rawChapters
    .map(sanitizeChapter)
    .filter((ch): ch is Chapter => ch !== null);
  const createdAt = typeof obj.createdAt === 'string' ? obj.createdAt : nowIso();
  const updatedAt = typeof obj.updatedAt === 'string' ? obj.updatedAt : createdAt;

  return { id, name, description, accent, chapters, createdAt, updatedAt };
}

/**
 * Ensure selectedSubjectId and selectedChapterId point to valid items when available.
 */
export function reconcileSelection(state: StudyState): StudyState {
  if (state.subjects.length === 0) {
    return {
      ...state,
      selectedSubjectId: null,
      selectedChapterId: null,
    };
  }

  const activeSubject =
    state.subjects.find((subject) => subject.id === state.selectedSubjectId) ??
    state.subjects[0];

  const activeChapter =
    activeSubject.chapters.find(
      (chapter) => chapter.id === state.selectedChapterId,
    ) ??
    activeSubject.chapters[0] ??
    null;

  return {
    ...state,
    selectedSubjectId: activeSubject.id,
    selectedChapterId: activeChapter ? activeChapter.id : null,
  };
}

/**
 * Load Study Hub state from localStorage, falling back to starter sample data on first run.
 */
export function loadStudyState(storageKey: string = STUDY_STORAGE_KEY): StudyState {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (raw === null) {
      return createSampleStudyState();
    }
  } catch {
    return createSampleStudyState();
  }

  const parsed = readFromStorage<Partial<StudyState> | null>(storageKey, null);
  if (!parsed || !Array.isArray(parsed.subjects)) {
    return createSampleStudyState();
  }

  const subjects = parsed.subjects
    .map(sanitizeSubject)
    .filter((subject): subject is Subject => subject !== null);

  return reconcileSelection({
    subjects,
    selectedSubjectId:
      typeof parsed.selectedSubjectId === 'string'
        ? parsed.selectedSubjectId
        : null,
    selectedChapterId:
      typeof parsed.selectedChapterId === 'string'
        ? parsed.selectedChapterId
        : null,
  });
}

/**
 * Persist Study Hub state into localStorage.
 */
export function saveStudyState(
  state: StudyState,
  storageKey: string = STUDY_STORAGE_KEY,
): boolean {
  return writeToStorage(storageKey, state);
}

export function getSelectedSubject(state: StudyState): Subject | null {
  if (!state.selectedSubjectId) {
    return state.subjects[0] ?? null;
  }
  return (
    state.subjects.find((subject) => subject.id === state.selectedSubjectId) ??
    state.subjects[0] ??
    null
  );
}

export function getSelectedChapter(state: StudyState): Chapter | null {
  const subject = getSelectedSubject(state);
  if (!subject) {
    return null;
  }
  if (!state.selectedChapterId) {
    return subject.chapters[0] ?? null;
  }
  return (
    subject.chapters.find((chapter) => chapter.id === state.selectedChapterId) ??
    subject.chapters[0] ??
    null
  );
}

// --- Subject CRUD ---

export function selectSubject(
  state: StudyState,
  subjectId: string | null,
): StudyState {
  if (subjectId === null) {
    return {
      ...state,
      selectedSubjectId: null,
      selectedChapterId: null,
    };
  }
  const target = state.subjects.find((subject) => subject.id === subjectId);
  if (!target) {
    return state;
  }
  return {
    ...state,
    selectedSubjectId: target.id,
    selectedChapterId: target.chapters[0]?.id ?? null,
  };
}

export function addSubject(
  state: StudyState,
  input: { name: string; description?: string; accent?: SubjectAccent },
): StudyState {
  const name = input.name.trim();
  if (!name) {
    return state;
  }

  const timestamp = nowIso();
  const newSubject: Subject = {
    id: createStudyId('sub'),
    name,
    description: normalizeOptionalText(input.description),
    accent: input.accent ?? 'amber',
    chapters: [],
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  return {
    subjects: [...state.subjects, newSubject],
    selectedSubjectId: newSubject.id,
    selectedChapterId: null,
  };
}

export function updateSubject(
  state: StudyState,
  subjectId: string,
  patch: { name?: string; description?: string; accent?: SubjectAccent },
): StudyState {
  const nextSubjects = state.subjects.map((subject) => {
    if (subject.id !== subjectId) {
      return subject;
    }
    const nextName =
      patch.name !== undefined ? patch.name.trim() : subject.name;
    if (!nextName) {
      return subject;
    }

    return {
      ...subject,
      name: nextName,
      description:
        patch.description !== undefined
          ? normalizeOptionalText(patch.description)
          : subject.description,
      accent: patch.accent ?? subject.accent,
      updatedAt: nowIso(),
    };
  });

  return {
    ...state,
    subjects: nextSubjects,
  };
}

export function deleteSubject(state: StudyState, subjectId: string): StudyState {
  const nextSubjects = state.subjects.filter(
    (subject) => subject.id !== subjectId,
  );
  if (nextSubjects.length === state.subjects.length) {
    return state;
  }

  return reconcileSelection({
    ...state,
    subjects: nextSubjects,
  });
}

// --- Chapter CRUD ---

export function selectChapter(
  state: StudyState,
  chapterId: string | null,
): StudyState {
  if (chapterId === null) {
    return { ...state, selectedChapterId: null };
  }
  const owner = state.subjects.find((subject) =>
    subject.chapters.some((chapter) => chapter.id === chapterId),
  );
  if (!owner) {
    return state;
  }
  return {
    ...state,
    selectedSubjectId: owner.id,
    selectedChapterId: chapterId,
  };
}

export function addChapter(
  state: StudyState,
  subjectId: string,
  input: { title: string; description?: string },
): StudyState {
  const title = input.title.trim();
  if (!title) {
    return state;
  }

  const timestamp = nowIso();
  const newChapter: Chapter = {
    id: createStudyId('ch'),
    title,
    description: normalizeOptionalText(input.description),
    topics: [],
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  let created = false;
  const nextSubjects = state.subjects.map((subject) => {
    if (subject.id !== subjectId) {
      return subject;
    }
    created = true;
    return {
      ...subject,
      chapters: [...subject.chapters, newChapter],
      updatedAt: timestamp,
    };
  });

  if (!created) {
    return state;
  }

  return {
    subjects: nextSubjects,
    selectedSubjectId: subjectId,
    selectedChapterId: newChapter.id,
  };
}

export function updateChapter(
  state: StudyState,
  subjectId: string,
  chapterId: string,
  patch: { title?: string; description?: string },
): StudyState {
  const timestamp = nowIso();
  const nextSubjects = state.subjects.map((subject) => {
    if (subject.id !== subjectId) {
      return subject;
    }
    return {
      ...subject,
      updatedAt: timestamp,
      chapters: subject.chapters.map((chapter) => {
        if (chapter.id !== chapterId) {
          return chapter;
        }
        const nextTitle =
          patch.title !== undefined ? patch.title.trim() : chapter.title;
        if (!nextTitle) {
          return chapter;
        }
        return {
          ...chapter,
          title: nextTitle,
          description:
            patch.description !== undefined
              ? normalizeOptionalText(patch.description)
              : chapter.description,
          updatedAt: timestamp,
        };
      }),
    };
  });

  return {
    ...state,
    subjects: nextSubjects,
  };
}

export function deleteChapter(
  state: StudyState,
  subjectId: string,
  chapterId: string,
): StudyState {
  const timestamp = nowIso();
  let removed = false;
  const nextSubjects = state.subjects.map((subject) => {
    if (subject.id !== subjectId) {
      return subject;
    }
    const filtered = subject.chapters.filter(
      (chapter) => chapter.id !== chapterId,
    );
    if (filtered.length !== subject.chapters.length) {
      removed = true;
    }
    return {
      ...subject,
      chapters: filtered,
      updatedAt: timestamp,
    };
  });

  if (!removed) {
    return state;
  }

  return reconcileSelection({
    ...state,
    subjects: nextSubjects,
  });
}

// --- Topic / ProblemType CRUD ---

export function addTopic(
  state: StudyState,
  subjectId: string,
  chapterId: string,
  input: { title: string; notes?: string; status?: TopicStatus },
): StudyState {
  const title = input.title.trim();
  if (!title) {
    return state;
  }

  const timestamp = nowIso();
  const newTopic: ProblemType = {
    id: createStudyId('top'),
    title,
    notes: normalizeOptionalText(input.notes),
    status: input.status ?? 'not_started',
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  let added = false;
  const nextSubjects = state.subjects.map((subject) => {
    if (subject.id !== subjectId) {
      return subject;
    }
    return {
      ...subject,
      updatedAt: timestamp,
      chapters: subject.chapters.map((chapter) => {
        if (chapter.id !== chapterId) {
          return chapter;
        }
        added = true;
        return {
          ...chapter,
          topics: [...chapter.topics, newTopic],
          updatedAt: timestamp,
        };
      }),
    };
  });

  return added ? { ...state, subjects: nextSubjects } : state;
}

export function updateTopic(
  state: StudyState,
  subjectId: string,
  chapterId: string,
  topicId: string,
  patch: { title?: string; notes?: string; status?: TopicStatus },
): StudyState {
  const timestamp = nowIso();
  const nextSubjects = state.subjects.map((subject) => {
    if (subject.id !== subjectId) {
      return subject;
    }
    return {
      ...subject,
      updatedAt: timestamp,
      chapters: subject.chapters.map((chapter) => {
        if (chapter.id !== chapterId) {
          return chapter;
        }
        return {
          ...chapter,
          updatedAt: timestamp,
          topics: chapter.topics.map((topic) => {
            if (topic.id !== topicId) {
              return topic;
            }
            const nextTitle =
              patch.title !== undefined ? patch.title.trim() : topic.title;
            if (!nextTitle) {
              return topic;
            }
            return {
              ...topic,
              title: nextTitle,
              notes:
                patch.notes !== undefined
                  ? normalizeOptionalText(patch.notes)
                  : topic.notes,
              status: patch.status ?? topic.status,
              updatedAt: timestamp,
            };
          }),
        };
      }),
    };
  });

  return {
    ...state,
    subjects: nextSubjects,
  };
}

export function setTopicStatus(
  state: StudyState,
  subjectId: string,
  chapterId: string,
  topicId: string,
  status: TopicStatus,
): StudyState {
  return updateTopic(state, subjectId, chapterId, topicId, { status });
}

export function cycleTopicStatus(
  state: StudyState,
  subjectId: string,
  chapterId: string,
  topicId: string,
): StudyState {
  const subject = state.subjects.find((item) => item.id === subjectId);
  const chapter = subject?.chapters.find((item) => item.id === chapterId);
  const topic = chapter?.topics.find((item) => item.id === topicId);
  if (!topic) {
    return state;
  }

  const currentIndex = TOPIC_STATUS_ORDER.indexOf(topic.status);
  const nextStatus =
    TOPIC_STATUS_ORDER[(currentIndex + 1) % TOPIC_STATUS_ORDER.length];
  return setTopicStatus(state, subjectId, chapterId, topicId, nextStatus);
}

export function deleteTopic(
  state: StudyState,
  subjectId: string,
  chapterId: string,
  topicId: string,
): StudyState {
  const timestamp = nowIso();
  let removed = false;
  const nextSubjects = state.subjects.map((subject) => {
    if (subject.id !== subjectId) {
      return subject;
    }
    return {
      ...subject,
      updatedAt: timestamp,
      chapters: subject.chapters.map((chapter) => {
        if (chapter.id !== chapterId) {
          return chapter;
        }
        const filtered = chapter.topics.filter((topic) => topic.id !== topicId);
        if (filtered.length !== chapter.topics.length) {
          removed = true;
        }
        return {
          ...chapter,
          topics: filtered,
          updatedAt: timestamp,
        };
      }),
    };
  });

  return removed ? { ...state, subjects: nextSubjects } : state;
}
