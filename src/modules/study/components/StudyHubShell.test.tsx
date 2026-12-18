import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { StudyHubShell } from './StudyHubShell';

describe('StudyHubShell UI & persistence', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('creates a subject, chapter, and topic, updates status & progress, and persists across reload', () => {
    const { unmount } = render(<StudyHubShell />);

    // Add a new Subject
    fireEvent.click(screen.getByRole('button', { name: 'Thêm môn' }));
    fireEvent.change(screen.getByLabelText('Tên môn học mới'), {
      target: { value: 'Mạng máy tính' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu môn' }));

    expect(
      screen.getByRole('heading', { name: 'Mạng máy tính' }),
    ).toBeInTheDocument();

    // Add a Chapter
    fireEvent.click(screen.getByRole('button', { name: 'Thêm chương' }));
    fireEvent.change(screen.getByLabelText('Tên chương mới'), {
      target: { value: 'Chương 1: Tầng Giao vận' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Tạo chương' }));

    expect(
      screen.getByRole('heading', { name: 'Chương 1: Tầng Giao vận' }),
    ).toBeInTheDocument();

    // Add a Problem Type (Dạng bài)
    fireEvent.click(screen.getByRole('button', { name: 'Thêm dạng bài' }));
    fireEvent.change(screen.getByLabelText('Tên dạng bài mới'), {
      target: { value: 'Cơ chế bắt tay 3 bước TCP' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu dạng bài' }));

    expect(screen.getByText('Cơ chế bắt tay 3 bước TCP')).toBeInTheDocument();

    // Change topic status to "Đã vững" -> subject & chapter progress becomes 100%
    const topicStatusGroup = screen.getByRole('group', {
      name: 'Trạng thái của Cơ chế bắt tay 3 bước TCP',
    });
    const masteredBtn = Array.from(
      topicStatusGroup.querySelectorAll('button'),
    ).find((btn) => btn.textContent?.includes('Đã vững'));
    expect(masteredBtn).toBeDefined();
    fireEvent.click(masteredBtn!);

    expect(
      screen.getByRole('progressbar', {
        name: 'Tiến độ hoàn thành môn học',
      }),
    ).toHaveAttribute('aria-valuenow', '100');

    // Unmount and remount to verify localStorage persistence
    unmount();
    render(<StudyHubShell />);

    expect(
      screen.getByRole('heading', { name: 'Mạng máy tính' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Cơ chế bắt tay 3 bước TCP')).toBeInTheDocument();
    expect(
      screen.getByRole('progressbar', {
        name: 'Tiến độ hoàn thành môn học',
      }),
    ).toHaveAttribute('aria-valuenow', '100');

    // Toggle ambient constellation backdrop & check Quick Resume widget
    const backdropBtn = screen.getByRole('button', { name: /Chòm sao:/i });
    expect(backdropBtn).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(backdropBtn);
    expect(backdropBtn).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText('Tiếp tục nhanh')).toBeInTheDocument();
  });
});
