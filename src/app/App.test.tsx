import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { App } from './App';

describe('App Shell', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders Study Hub by default and switches cleanly to Arcade Lounge', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { name: 'Study Hub' }),
    ).toBeInTheDocument();

    const arcadeButton = screen.getByRole('button', {
      name: /Arcade Lounge/i,
    });
    fireEvent.click(arcadeButton);

    expect(
      screen.getByRole('heading', { name: 'Arcade Lounge' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Cozy Farm')).toBeInTheDocument();
    expect(screen.getByText('Pocket Map')).toBeInTheDocument();
    expect(screen.getByText('Tiệm Buffet Viên')).toBeInTheDocument();
  });

  it('controls Pomodoro timer mode switching and start/pause toggle', () => {
    render(<App />);

    expect(screen.getByTestId('pomodoro-time')).toHaveTextContent('25:00');

    fireEvent.click(screen.getByRole('button', { name: 'Nghỉ ngắn' }));
    expect(screen.getByTestId('pomodoro-time')).toHaveTextContent('05:00');

    const startBtn = screen.getByRole('button', { name: 'Bắt đầu' });
    fireEvent.click(startBtn);
    expect(
      screen.getByRole('button', { name: 'Tạm dừng' }),
    ).toBeInTheDocument();
  });
});
