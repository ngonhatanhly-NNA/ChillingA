import { useState, type FormEvent, type MouseEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, Check, Layers, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  SUBJECT_ACCENT_OPTIONS,
  type Subject,
  type SubjectAccent,
} from '../models/studyTypes';
import { calculateSubjectProgress } from '../state/studyProgress';
import { ProgressBar } from './ProgressBar';
import { STUDY_SPRING, SUBJECT_ACCENT_STYLES } from './studyTheme';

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

interface TiltCardProps {
  subject: Subject;
  isSelected: boolean;
  isConfirmingDelete: boolean;
  onSelect: () => void;
  onStartEdit: () => void;
  onRequestDelete: () => void;
  onConfirmDelete: () => void;
  onCancelDelete: () => void;
}

function SubjectTiltCard({
  subject,
  isSelected,
  isConfirmingDelete,
  onSelect,
  onStartEdit,
  onRequestDelete,
  onConfirmDelete,
  onCancelDelete,
}: TiltCardProps) {
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, glowX: 50, glowY: 50 });
  const progress = calculateSubjectProgress(subject);
  const accentStyle = SUBJECT_ACCENT_STYLES[subject.accent];

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) {
      return;
    }
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    setTilt({
      rotateX: (0.5 - py) * 7,
      rotateY: (px - 0.5) * 9,
      glowX: Math.round(px * 100),
      glowY: Math.round(py * 100),
    });
  };

  const resetTilt = () => {
    setTilt({ rotateX: 0, rotateY: 0, glowX: 50, glowY: 50 });
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{
        opacity: 1,
        y: 0,
        rotateX: tilt.rotateX,
        rotateY: tilt.rotateY,
      }}
      whileHover={{ y: -2, scale: 1.01 }}
      transition={STUDY_SPRING}
      onMouseMove={handleMouseMove}
      onMouseLeave={resetTilt}
      style={{ transformStyle: 'preserve-3d' }}
      className={`group relative overflow-hidden rounded-2xl border p-4 transition-colors duration-200 ${
        isSelected
          ? accentStyle.borderActive
          : `glass-card ${accentStyle.cardGlow}`
      }`}
    >
      {/* Pointer-tracked ambient specular sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: `radial-gradient(220px circle at ${tilt.glowX}% ${tilt.glowY}%, ${accentStyle.softGlowBg}, transparent 70%)`,
        }}
      />

      <div className="relative z-10 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onSelect}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          <ProgressBar
            variant="arc"
            size="sm"
            percent={progress.percent}
            accent={subject.accent}
            label={`Tiến độ ${subject.name}`}
          />

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${accentStyle.dot}`}
              />
              <span className="truncate text-sm font-semibold text-slate-100">
                {subject.name}
              </span>
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1">
                <Layers className="h-3 w-3 text-slate-500" />
                {subject.chapters.length} chương
              </span>
              <span>·</span>
              <span>
                {progress.masteredCount}/{progress.totalTopics} đã vững
              </span>
            </div>
          </div>
        </button>

        <div className="relative z-10 flex shrink-0 items-center gap-1">
          {isConfirmingDelete ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onConfirmDelete}
                className="rounded-lg bg-rose-500/90 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm hover:bg-rose-500"
              >
                Xác nhận
              </button>
              <button
                type="button"
                onClick={onCancelDelete}
                className="rounded-lg bg-white/10 px-2 py-1 text-[11px] text-slate-200 hover:bg-white/15"
              >
                Hủy
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-0.5 opacity-80 transition group-hover:opacity-100">
              <button
                type="button"
                onClick={onStartEdit}
                aria-label={`Sửa môn ${subject.name}`}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-slate-100"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onRequestDelete}
                aria-label={`Xóa môn ${subject.name}`}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {subject.description && (
        <p className="relative z-10 mt-2.5 line-clamp-2 border-t border-white/[0.06] pt-2 text-[11px] leading-relaxed text-slate-400">
          {subject.description}
        </p>
      )}
    </motion.div>
  );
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
      className="flex flex-col rounded-3xl glass-panel p-5"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-400/12 text-cyan-200">
            <BookOpen className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-100">Môn học</h3>
            <p className="text-[11px] text-slate-400">
              {subjects.length} môn đang theo dõi
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsCreating((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/30 bg-cyan-400/12 px-3 py-1.5 text-xs font-medium text-cyan-100 transition hover:bg-cyan-400/22"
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

      <AnimatePresence>
        {isCreating && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18 }}
            onSubmit={handleCreateSubmit}
            className="mb-4 space-y-3 overflow-hidden rounded-2xl border border-white/[0.1] bg-[#07090F]/65 p-3.5"
          >
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Tên môn học (vd: Mạng máy tính)"
              aria-label="Tên môn học mới"
              className="glass-input w-full px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="Mô tả ngắn (tùy chọn)"
              aria-label="Mô tả môn học mới"
              className="glass-input w-full px-3 py-2 text-xs"
            />
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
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
                        ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#07090F]'
                        : 'opacity-55 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
              <button
                type="submit"
                disabled={!newName.trim()}
                className="rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Lưu môn
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {subjects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/[0.1] bg-white/[0.02] p-6 text-center text-xs text-slate-400">
          Chưa có môn học nào. Bấm <strong>Thêm môn</strong> để khởi tạo không gian học.
        </div>
      ) : (
        <div className="space-y-3 [perspective:1000px]">
          {subjects.map((subject) => {
            const isSelected = subject.id === selectedSubjectId;
            const isEditing = editingId === subject.id;
            const isConfirmingDelete = confirmDeleteId === subject.id;

            if (isEditing) {
              return (
                <form
                  key={subject.id}
                  onSubmit={(e) => handleEditSubmit(e, subject.id)}
                  className="space-y-2.5 rounded-2xl border border-cyan-400/35 bg-[#07090F]/75 p-3.5"
                >
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    aria-label="Sửa tên môn học"
                    className="glass-input w-full px-3 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    placeholder="Mô tả ngắn"
                    aria-label="Sửa mô tả môn học"
                    className="glass-input w-full px-3 py-1.5 text-xs"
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
                              ? 'ring-2 ring-white ring-offset-1 ring-offset-[#07090F]'
                              : 'opacity-50 hover:opacity-100'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-lg px-2.5 py-1 text-xs text-slate-400 hover:bg-white/10 hover:text-slate-200"
                      >
                        Hủy
                      </button>
                      <button
                        type="submit"
                        disabled={!editName.trim()}
                        className="inline-flex items-center gap-1 rounded-lg bg-cyan-400 px-3 py-1 text-xs font-bold text-slate-950 hover:bg-cyan-300 disabled:opacity-40"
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
              <SubjectTiltCard
                key={subject.id}
                subject={subject}
                isSelected={isSelected}
                isConfirmingDelete={isConfirmingDelete}
                onSelect={() => onSelectSubject(subject.id)}
                onStartEdit={() => startEditing(subject)}
                onRequestDelete={() => setConfirmDeleteId(subject.id)}
                onConfirmDelete={() => {
                  onDeleteSubject(subject.id);
                  setConfirmDeleteId(null);
                }}
                onCancelDelete={() => setConfirmDeleteId(null)}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
