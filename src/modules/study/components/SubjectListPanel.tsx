import { useState, type FormEvent } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  SUBJECT_ACCENT_OPTIONS,
  type Subject,
  type SubjectAccent,
} from '../models/studyTypes';
import { calculateSubjectProgress } from '../state/studyProgress';
import { ProgressBar } from './ProgressBar';
import { SUBJECT_ACCENT_STYLES } from './studyTheme';

interface SubjectListPanelProps {
  subjects: Subject[];
  selectedSubjectId: string | null;
  onSelectSubject: (subjectId: string) => void;
  onAddSubject: (input: {
    name: string;
    description?: string;
    accent: SubjectAccent;
  }) => void;
  onUpdateSubject: (
    subjectId: string,
    patch: { name: string; description?: string; accent: SubjectAccent },
  ) => void;
  onDeleteSubject: (subjectId: string) => void;
}

export function SubjectListPanel({
  subjects,
  selectedSubjectId,
  onSelectSubject,
  onAddSubject,
  onUpdateSubject,
  onDeleteSubject,
}: SubjectListPanelProps) {
  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newAccent, setNewAccent] = useState<SubjectAccent>('amber');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editAccent, setEditAccent] = useState<SubjectAccent>('amber');

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleCreateSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!newName.trim()) {
      return;
    }
    onAddSubject({
      name: newName,
      description: newDescription,
      accent: newAccent,
    });
    setNewName('');
    setNewDescription('');
    setNewAccent('amber');
    setIsCreating(false);
  };

  const startEditing = (subject: Subject) => {
    setEditingId(subject.id);
    setEditName(subject.name);
    setEditDescription(subject.description ?? '');
    setEditAccent(subject.accent);
    setConfirmDeleteId(null);
  };

  const handleEditSubmit = (event: FormEvent, subjectId: string) => {
    event.preventDefault();
    if (!editName.trim()) {
      return;
    }
    onUpdateSubject(subjectId, {
      name: editName,
      description: editDescription,
      accent: editAccent,
    });
    setEditingId(null);
  };

  return (
    <section
      aria-label="Danh sách môn học"
      className="flex flex-col rounded-2xl border border-white/8 bg-[#151a24] p-4"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">Môn học</h3>
          <p className="text-xs text-slate-400">
            {subjects.length} môn đang theo dõi
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsCreating((prev) => !prev)}
          className="inline-flex items-center gap-1 rounded-xl border border-amber-400/30 bg-amber-400/15 px-2.5 py-1.5 text-xs font-medium text-amber-200 transition hover:bg-amber-400/25"
        >
          {isCreating ? (
            <>
              <X className="h-3.5 w-3.5" />
              Đóng
            </>
          ) : (
            <>
              <Plus className="h-3.5 w-3.5" />
              Thêm môn
            </>
          )}
        </button>
      </div>

      {isCreating && (
        <form
          onSubmit={handleCreateSubmit}
          className="mb-3 space-y-2.5 rounded-xl border border-white/10 bg-[#0e1219] p-3"
        >
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Tên môn học (vd: Mạng máy tính)"
            aria-label="Tên môn học mới"
            className="w-full rounded-lg border border-white/10 bg-[#151a24] px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400/50 focus:outline-none"
          />
          <input
            type="text"
            value={newDescription}
            onChange={(e) => setNewDescription(e.target.value)}
            placeholder="Mô tả ngắn (tùy chọn)"
            aria-label="Mô tả môn học mới"
            className="w-full rounded-lg border border-white/10 bg-[#151a24] px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400/50 focus:outline-none"
          />
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {SUBJECT_ACCENT_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  title={option.label}
                  aria-label={`Chọn màu ${option.label}`}
                  onClick={() => setNewAccent(option.value)}
                  className={`h-5 w-5 rounded-full transition ${
                    SUBJECT_ACCENT_STYLES[option.value].dot
                  } ${
                    newAccent === option.value
                      ? 'ring-2 ring-white ring-offset-2 ring-offset-[#0e1219]'
                      : 'opacity-55 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
            <button
              type="submit"
              disabled={!newName.trim()}
              className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Lưu môn
            </button>
          </div>
        </form>
      )}

      {subjects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/10 bg-[#10141c] p-5 text-center text-xs text-slate-400">
          Chưa có môn học nào. Bấm <strong>Thêm môn</strong> để bắt đầu.
        </div>
      ) : (
        <div className="space-y-2">
          {subjects.map((subject) => {
            const isSelected = subject.id === selectedSubjectId;
            const isEditing = editingId === subject.id;
            const isConfirmingDelete = confirmDeleteId === subject.id;
            const progress = calculateSubjectProgress(subject);
            const accentStyle = SUBJECT_ACCENT_STYLES[subject.accent];

            if (isEditing) {
              return (
                <form
                  key={subject.id}
                  onSubmit={(e) => handleEditSubmit(e, subject.id)}
                  className="space-y-2 rounded-xl border border-amber-400/35 bg-[#10141c] p-3"
                >
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    aria-label="Sửa tên môn học"
                    className="w-full rounded-lg border border-white/10 bg-[#151a24] px-2.5 py-1.5 text-xs text-slate-100 focus:border-amber-400/50 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    placeholder="Mô tả ngắn"
                    aria-label="Sửa mô tả môn học"
                    className="w-full rounded-lg border border-white/10 bg-[#151a24] px-2.5 py-1.5 text-xs text-slate-100 focus:border-amber-400/50 focus:outline-none"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {SUBJECT_ACCENT_OPTIONS.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          title={option.label}
                          onClick={() => setEditAccent(option.value)}
                          className={`h-4 w-4 rounded-full ${
                            SUBJECT_ACCENT_STYLES[option.value].dot
                          } ${
                            editAccent === option.value
                              ? 'ring-2 ring-white ring-offset-1 ring-offset-[#10141c]'
                              : 'opacity-50 hover:opacity-100'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-lg px-2 py-1 text-xs text-slate-400 hover:bg-white/8 hover:text-slate-200"
                      >
                        Hủy
                      </button>
                      <button
                        type="submit"
                        disabled={!editName.trim()}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-40"
                      >
                        <Check className="h-3 w-3" />
                        Lưu
                      </button>
                    </div>
                  </div>
                </form>
              );
            }

            return (
              <div
                key={subject.id}
                className={`group rounded-xl border p-3 transition ${
                  isSelected
                    ? accentStyle.borderActive
                    : 'border-white/6 bg-[#111620] hover:border-white/15'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectSubject(subject.id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-2.5 w-2.5 shrink-0 rounded-full ${accentStyle.dot}`}
                      />
                      <span className="truncate text-sm font-semibold text-slate-100">
                        {subject.name}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-400">
                      <span>{subject.chapters.length} chương</span>
                      <span>·</span>
                      <span>{progress.totalTopics} dạng bài</span>
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-1">
                    {isConfirmingDelete ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteSubject(subject.id);
                            setConfirmDeleteId(null);
                          }}
                          className="rounded-md bg-rose-500/85 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-rose-500"
                        >
                          Xác nhận
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-md bg-white/8 px-1.5 py-0.5 text-[11px] text-slate-300 hover:bg-white/15"
                        >
                          Hủy
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => startEditing(subject)}
                          aria-label={`Sửa môn ${subject.name}`}
                          className="rounded-lg p-1 text-slate-400 hover:bg-white/8 hover:text-slate-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(subject.id)}
                          aria-label={`Xóa môn ${subject.name}`}
                          className="rounded-lg p-1 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="mt-2.5">
                  <ProgressBar
                    percent={progress.percent}
                    accent={subject.accent}
                    size="sm"
                    label={`${progress.masteredCount}/${progress.totalTopics} đã vững`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
