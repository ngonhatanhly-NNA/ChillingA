import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryDocumentRepository } from '../parser/documentStorage';
import { StudyHubShell } from './StudyHubShell';

describe('StudyHub Documents & AI Helper Integration', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('uploads a .md file into a chapter, views parsed content, copies AI prompt, and runs mock analysis', async () => {
    const repo = new MemoryDocumentRepository();
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    const { unmount } = render(<StudyHubShell documentRepository={repo} />);

    // Upload a Markdown file to the default selected chapter (ch_dsa_1)
    const fileInput = screen.getByLabelText('Tải tài liệu lên chương ch_dsa_1');
    const mdFile = new File(
      [
        '# Ghi chú Two Pointers\n\nDùng hai con trỏ trên mảng đã sắp xếp để tối ưu O(n).',
      ],
      'two-pointers-guide.md',
      { type: 'text/markdown' },
    );

    fireEvent.change(fileInput, { target: { files: [mdFile] } });

    await waitFor(() => {
      expect(screen.getByText('two-pointers-guide.md')).toBeInTheDocument();
    });

    // Open document viewer and verify rendered Markdown heading
    fireEvent.click(screen.getByRole('button', { name: 'Xem' }));
    expect(
      screen.getByRole('region', {
        name: 'Trình đọc tài liệu two-pointers-guide.md',
      }),
    ).toBeInTheDocument();
    expect(screen.getByText('Ghi chú Two Pointers')).toBeInTheDocument();

    // Open AI analysis panel for a topic in this chapter alongside the Document Reader
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Phân tích dạng bài Kỹ thuật Two Pointers trên mảng đã sắp xếp',
      }),
    );

    expect(
      screen.getByLabelText('Split-Pane Reading và AI Studio'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('group', { name: 'Tùy chỉnh kiểu chữ trình đọc' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('region', {
        name: 'Trình đọc tài liệu two-pointers-guide.md',
      }),
    ).toBeInTheDocument();

    // Copy prompt and verify it contains uploaded doc text
    fireEvent.click(screen.getByRole('button', { name: 'Copy Prompt' }));
    await waitFor(() => {
      expect(writeTextMock).toHaveBeenCalledTimes(1);
    });
    const copiedPrompt = writeTextMock.mock.calls[0][0] as string;
    expect(copiedPrompt).toContain('two-pointers-guide.md');
    expect(copiedPrompt).toContain('Dùng hai con trỏ trên mảng đã sắp xếp');

    // Run local mock analysis and verify result & matched excerpt
    fireEvent.click(screen.getByRole('button', { name: 'Phân tích ngay' }));
    await waitFor(() => {
      expect(screen.getByTestId('topic-analysis-result')).toBeInTheDocument();
    });
    expect(
      screen.getByText(/\[two-pointers-guide\.md\] Dùng hai con trỏ/i),
    ).toBeInTheDocument();

    // Remount with the same repository to verify persistence
    unmount();
    render(<StudyHubShell documentRepository={repo} />);

    await waitFor(() => {
      expect(screen.getByText('two-pointers-guide.md')).toBeInTheDocument();
    });
  });
});
