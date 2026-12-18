import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { App } from './App';

describe('App Shell', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('launches immediately into Ashes of Aether RPG and switches cleanly across Study Hub and Break Lounge', async () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { name: 'Ashes of Aether' }),
    ).toBeInTheDocument();

    // Switch to Study Hub
    fireEvent.click(screen.getByRole('button', { name: /Study Hub/i }));
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Study Hub' }),
      ).toBeInTheDocument();
    });

    // Switch to Break Lounge
    fireEvent.click(screen.getByRole('button', { name: /Break Lounge/i }));
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Arcade Lounge' }),
      ).toBeInTheDocument();
    });
    expect(screen.getByText('Cozy Farm')).toBeInTheDocument();
    expect(screen.getByText('Pocket Map')).toBeInTheDocument();
    expect(screen.getByText('Tiệm Buffet Viên')).toBeInTheDocument();

    // Return to Ashes of Aether
    fireEvent.click(screen.getByRole('button', { name: 'Về Ashes of Aether' }));
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Ashes of Aether' }),
      ).toBeInTheDocument();
    });
  });

  it('supports collapsing and expanding the floating navigation rail', () => {
    render(<App />);

    const collapseBtn = screen.getByRole('button', {
      name: 'Thu gọn thanh điều hướng',
    });
    fireEvent.click(collapseBtn);

    expect(
      screen.getByRole('button', { name: 'Mở rộng thanh điều hướng' }),
    ).toBeInTheDocument();
  });

  it('controls the Floating Focus Capsule presets, soundscape toggles, and start/pause', () => {
    render(<App />);

    expect(screen.getByTestId('pomodoro-time')).toHaveTextContent('25:00');

    // Expand Focus Capsule popover
    fireEvent.click(
      screen.getByRole('button', { name: 'Mở bảng điều khiển Pomodoro' }),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Nghỉ ngắn' }));
    expect(screen.getByTestId('pomodoro-time')).toHaveTextContent('05:00');

    fireEvent.click(screen.getByRole('button', { name: 'Tập trung' }));
    fireEvent.click(screen.getByRole('button', { name: '45 / 10m' }));
    expect(screen.getByTestId('pomodoro-time')).toHaveTextContent('45:00');

    const rainBtn = screen.getByRole('button', { name: 'Mưa nhẹ' });
    fireEvent.click(rainBtn);
    expect(rainBtn).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu' }));
    expect(
      screen.getByRole('button', { name: 'Tạm dừng' }),
    ).toBeInTheDocument();
  });
});
