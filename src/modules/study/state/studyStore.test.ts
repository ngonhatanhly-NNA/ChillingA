import { beforeEach, describe, expect, it } from 'vitest';
import {
  STUDY_STORAGE_KEY,
  addChapter,
  addSubject,
  addTopic,
  createEmptyStudyState,
  cycleTopicStatus,
  deleteChapter,
  deleteSubject,
  deleteTopic,
  loadStudyState,
  saveStudyState,
  setTopicStatus,
  updateChapter,
  updateSubject,
  updateTopic,
} from './studyStore';

describe('studyStore CRUD & localStorage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('performs full Subject -> Chapter -> Topic CRUD and keeps selection consistent', () => {
    let state = createEmptyStudyState();

    // Add Subject (ignores blank names)
    state = addSubject(state, { name: '   ' });
    expect(state.subjects).toHaveLength(0);

    state = addSubject(state, {
      name: 'Hệ điều hành',
      description: 'Tiến trình & bộ nhớ ảo',
      accent: 'emerald',
    });
    expect(state.subjects).toHaveLength(1);
    const subjectId = state.subjects[0].id;
    expect(state.selectedSubjectId).toBe(subjectId);

    // Update Subject
    state = updateSubject(state, subjectId, {
      name: 'Hệ điều hành nâng cao',
      accent: 'sky',
    });
    expect(state.subjects[0].name).toBe('Hệ điều hành nâng cao');
    expect(state.subjects[0].accent).toBe('sky');

    // Add & Update Chapter
    state = addChapter(state, subjectId, {
      title: 'Chương 1: Scheduling',
      description: 'CPU scheduling algorithms',
    });
    expect(state.subjects[0].chapters).toHaveLength(1);
    const chapterId = state.subjects[0].chapters[0].id;
    expect(state.selectedChapterId).toBe(chapterId);

    state = updateChapter(state, subjectId, chapterId, {
      title: 'Chương 1: Lập lịch CPU',
    });
    expect(state.subjects[0].chapters[0].title).toBe('Chương 1: Lập lịch CPU');

    // Add, Update, Status Change & Cycle Topic
    state = addTopic(state, subjectId, chapterId, {
      title: 'Round Robin',
      notes: 'Chú ý time quantum q',
    });
    expect(state.subjects[0].chapters[0].topics).toHaveLength(1);
    const topicId = state.subjects[0].chapters[0].topics[0].id;
    expect(state.subjects[0].chapters[0].topics[0].status).toBe('not_started');

    state = cycleTopicStatus(state, subjectId, chapterId, topicId);
    expect(state.subjects[0].chapters[0].topics[0].status).toBe('reviewing');

    state = setTopicStatus(state, subjectId, chapterId, topicId, 'mastered');
    expect(state.subjects[0].chapters[0].topics[0].status).toBe('mastered');

    state = updateTopic(state, subjectId, chapterId, topicId, {
      title: 'Round Robin (RR)',
    });
    expect(state.subjects[0].chapters[0].topics[0].title).toBe(
      'Round Robin (RR)',
    );

    // Delete Topic -> Chapter -> Subject
    state = deleteTopic(state, subjectId, chapterId, topicId);
    expect(state.subjects[0].chapters[0].topics).toHaveLength(0);

    state = deleteChapter(state, subjectId, chapterId);
    expect(state.subjects[0].chapters).toHaveLength(0);
    expect(state.selectedChapterId).toBeNull();

    state = deleteSubject(state, subjectId);
    expect(state.subjects).toHaveLength(0);
    expect(state.selectedSubjectId).toBeNull();
  });

  it('persists state to localStorage and preserves intentionally empty state', () => {
    // First load when missing returns starter sample state
    const initial = loadStudyState();
    expect(initial.subjects.length).toBeGreaterThan(0);

    // Save custom state
    let custom = addSubject(createEmptyStudyState(), { name: 'Vật lý đại cương' });
    const subId = custom.subjects[0].id;
    custom = addChapter(custom, subId, { title: 'Chương 1: Động học' });
    const chId = custom.subjects[0].chapters[0].id;
    custom = addTopic(custom, subId, chId, {
      title: 'Chuyển động ném xiên',
      status: 'reviewing',
    });

    expect(saveStudyState(custom)).toBe(true);

    const reloaded = loadStudyState();
    expect(reloaded.subjects).toHaveLength(1);
    expect(reloaded.subjects[0].name).toBe('Vật lý đại cương');
    expect(reloaded.subjects[0].chapters[0].topics[0].status).toBe('reviewing');

    // Saving empty subjects keeps empty array on reload
    saveStudyState(createEmptyStudyState());
    const emptyReloaded = loadStudyState();
    expect(emptyReloaded.subjects).toEqual([]);
  });

  it('falls back safely when localStorage holds corrupt JSON', () => {
    window.localStorage.setItem(STUDY_STORAGE_KEY, '{invalid-json');
    const recovered = loadStudyState();
    expect(recovered.subjects.length).toBeGreaterThan(0);
  });
});
