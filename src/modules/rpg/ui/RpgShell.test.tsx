import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { RPG_SAVE_STORAGE_KEY, loadRpgSave } from '../engine/saveStore';
import { RpgShell } from './RpgShell';

describe('RpgShell — Ashes of Aether Integration', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('runs Title Screen -> Character Creator -> Day 01 Dialogue -> Choice -> Battle & persists save', async () => {
    const { unmount } = render(<RpgShell />);

    // Title screen
    expect(
      screen.getByRole('heading', { name: 'Ashes of Aether' }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: /Bắt đầu Hành trình Mới/i }),
    );

    // Character Creator
    const nameInput = screen.getByLabelText(/Tên hiệu/i);
    fireEvent.change(nameInput, { target: { value: 'Lyra-09' } });
    fireEvent.click(screen.getByRole('button', { name: /Scrap Tinker/i }));
    fireEvent.click(screen.getByRole('button', { name: /Pyre-X2/i }));
    fireEvent.click(
      screen.getByRole('button', { name: /Khởi động Hành trình · Day 01/i }),
    );

    // Save created
    const saved = loadRpgSave(RPG_SAVE_STORAGE_KEY);
    expect(saved?.avatar.name).toBe('Lyra-09');
    expect(saved?.avatar.originId).toBe('scrap_tinker');
    expect(saved?.petId).toBe('ember_hound');

    // Day 01 Awakening dialogue (3 lines)
    expect(
      screen.getByRole('heading', { name: 'Tỉnh giấc dưới vòm tro' }),
    ).toBeInTheDocument();

    for (let i = 0; i < 6; i += 1) {
      const nextBtn = screen.queryByRole('button', {
        name: /Hiện nhanh|Tiếp tục|Tiếp theo/i,
      });
      if (!nextBtn) {
        break;
      }
      fireEvent.click(nextBtn);
    }

    // Pet Bond node
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Giao ước Bio-Mech' }),
      ).toBeInTheDocument();
    });

    for (let i = 0; i < 5; i += 1) {
      const nextBtn = screen.queryByRole('button', {
        name: /Hiện nhanh|Tiếp tục|Tiếp theo/i,
      });
      if (!nextBtn) {
        break;
      }
      fireEvent.click(nextBtn);
    }

    // Sector 01 Exploration choice node
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Ngã ba Sector 01' }),
      ).toBeInTheDocument();
    });

    for (let i = 0; i < 4; i += 1) {
      const salvageChoice = screen.queryByRole('button', {
        name: /Thu hồi hộp linh kiện/i,
      });
      if (salvageChoice) {
        fireEvent.click(salvageChoice);
        break;
      }
      const nextBtn = screen.queryByRole('button', {
        name: /Hiện nhanh|Tiếp tục/i,
      });
      if (nextBtn) {
        fireEvent.click(nextBtn);
      }
    }

    // Patrol skirmish intro dialogue -> battle
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Đụng độ đội tuần tra' }),
      ).toBeInTheDocument();
    });

    for (let i = 0; i < 5; i += 1) {
      const battleBtn = screen.queryByRole('button', {
        name: /Vào chiến đấu/i,
      });
      if (battleBtn) {
        fireEvent.click(battleBtn);
        break;
      }
      const nextBtn = screen.queryByRole('button', {
        name: /Hiện nhanh|Tiếp tục/i,
      });
      if (nextBtn) {
        fireEvent.click(nextBtn);
      }
    }

    // Battle scene mounted with AP gauge
    await waitFor(() => {
      expect(screen.getByTestId('battle-ap-gauge')).toBeInTheDocument();
    });
    expect(screen.getByTestId('battle-ap-gauge')).toHaveTextContent('AP 3/5');

    // Remount confirms persisted save state appears on Title Screen
    unmount();
    render(<RpgShell />);
    expect(
      screen.getByRole('button', { name: /Tiếp tục Hành trình/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Lyra-09/)).toBeInTheDocument();
  });
});
