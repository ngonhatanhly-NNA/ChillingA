import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { createDefaultAvatar } from '../data/customization';
import { CHAPTER_01_STORY_NODES } from '../data/story/chapter01_ashes_and_bond';
import { AnimePortrait } from './AnimePortrait';
import { DialogueOverlay } from './DialogueOverlay';

describe('Phase 4 — AnimePortrait & Campfire BL Bond Visual Novel', () => {
  it('renders cel-shaded Anime SVG fallback portraits for player and Kaelen emotions', () => {
    const avatar = createDefaultAvatar();
    const { rerender } = render(
      <AnimePortrait character="kaelen" emotion="blush" size={180} />,
    );
    expect(
      screen.getByLabelText(/Chân dung Anime Kaelen \(blush\)/i),
    ).toBeInTheDocument();

    rerender(
      <AnimePortrait
        character="player"
        emotion="soft_smile"
        avatar={avatar}
        size={180}
      />,
    );
    expect(
      screen.getByLabelText(/Chân dung Anime Kaelen \(soft_smile\)/i),
    ).toBeInTheDocument();
  });

  it('plays campfire_bond_01 choices, triggers +Bond toast, and passes bondGain on choice', async () => {
    vi.useFakeTimers();
    const onCompleteNode = vi.fn();
    const avatar = { ...createDefaultAvatar(), name: 'Sora' };
    const node = CHAPTER_01_STORY_NODES.campfire_bond_01;

    render(
      <DialogueOverlay
        node={node}
        avatar={avatar}
        petId="volt_fox"
        onCompleteNode={onCompleteNode}
      />,
    );

    expect(
      screen.getByRole('heading', { name: 'Đêm Đầu Tiên Bên Lửa Trại Nhà Kính' }),
    ).toBeInTheDocument();

    // Advance through all 3 lines quickly
    for (let i = 0; i < 6; i += 1) {
      const btn = screen.queryByRole('button', { name: /Hiện nhanh|Tiếp tục/i });
      if (!btn) {
        break;
      }
      fireEvent.click(btn);
    }

    // All 3 Campfire BL Bond choices should appear
    const tendBtn = screen.getByRole('button', {
      name: /Ân cần băng bó lại vết thương cho anh/i,
    });
    expect(
      screen.getByRole('button', {
        name: /Trêu nhẹ chuyện anh hay chắn trước mặt mình/i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: /Giữ khoảng cách, chỉ bàn kế hoạch ngày mai/i,
      }),
    ).toBeInTheDocument();

    fireEvent.click(tendBtn);
    expect(screen.getByText(/\+2 ♥ Bond với Kaelen/i)).toBeInTheDocument();

    vi.advanceTimersByTime(700);
    expect(onCompleteNode).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'tend_wound',
        bondGain: 2,
        kaelenEmotion: 'blush',
      }),
    );
    vi.useRealTimers();
  });
});
