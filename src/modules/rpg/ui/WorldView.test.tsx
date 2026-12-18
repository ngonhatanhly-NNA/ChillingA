import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { createDefaultAvatar } from '../data/customization';
import { createBioMechCreature } from '../data/pets';
import type { SaveData } from '../data/types';
import { RPG_SAVE_STORAGE_KEY, createNewSave, loadRpgSave } from '../engine/saveStore';
import { WorldView } from './WorldView';

function WorldViewHarness() {
  const initial = createNewSave(createDefaultAvatar(), 'volt_fox');
  const injuredBeetle = {
    ...createBioMechCreature('rust_beetle', { level: 2, uidSuffix: 'caught' }),
    hp: 30,
  };
  const [save, setSave] = useState<SaveData>({
    ...initial,
    bondLevel: 2,
    storyFlags: { seen_intro_bus_stop: true, kael_joined: true },
    capturedPets: [...initial.capturedPets, injuredBeetle],
  });

  return (
    <WorldView
      save={save}
      onUpdateSave={(updater) => setSave((prev) => updater(prev))}
      onLaunchEncounter={vi.fn()}
      onStartDialogue={vi.fn()}
      onUpgradeArmory={vi.fn()}
      onResetCharacter={vi.fn()}
      onReturnToTitle={vi.fn()}
    />
  );
}

describe('Phase 5 — WorldView & Slide-Out Field Menu', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('opens Field Menu via Tab/button, swaps active Bio-Mech follower, uses Med-Patch, and saves manually', () => {
    render(<WorldViewHarness />);

    expect(screen.getByLabelText(/Bản đồ Trạm Xe Buýt Cũ/i)).toBeInTheDocument();

    // Open Field Menu with Tab key
    fireEvent.keyDown(window, { key: 'Tab' });
    const dialog = screen.getByRole('dialog', { name: 'Menu Thực Địa' });
    expect(dialog).toBeInTheDocument();

    const menu = within(dialog);

    // Tổ Đội & Bond tab shows Kaelen Bond Lv.2 and perks
    expect(menu.getByText(/Kaelen.*Kael.*Vance/i)).toBeInTheDocument();
    expect(menu.getByText(/\+4% Crit · \+6% Shield/i)).toBeInTheDocument();

    // Swap active follower pet to captured Carap-B2 (Rust Beetle)
    fireEvent.click(menu.getByRole('button', { name: /Carap-B2/i }));
    expect(
      menu.getByText(/Đã chọn Carap-B2 làm đồng đội Bio-Mech đi theo/i),
    ).toBeInTheDocument();

    // Switch to Túi Đồ tab and use Med-Patch on injured Rust Beetle
    fireEvent.click(menu.getByRole('button', { name: /Túi Đồ/i }));
    expect(menu.getByText('Capture Core')).toBeInTheDocument();
    expect(menu.getByText('Volt Cell')).toBeInTheDocument();
    expect(menu.getByText('Khẩu phần Ấm')).toBeInTheDocument();

    const useButtons = menu.getAllByRole('button', { name: 'Dùng' });
    fireEvent.click(useButtons[0]); // Med-Patch
    expect(
      menu.getByText(/Đã dùng Med-Patch hồi \+70 HP cho Carap-B2/i),
    ).toBeInTheDocument();

    // Switch to Hệ Thống tab and trigger manual Save
    fireEvent.click(menu.getByRole('button', { name: /Hệ Thống/i }));
    fireEvent.click(menu.getByRole('button', { name: /Lưu Game Thủ Công/i }));
    expect(
      menu.getByText(/Đã lưu tiến trình vào bộ nhớ cục bộ/i),
    ).toBeInTheDocument();

    const saved = loadRpgSave(RPG_SAVE_STORAGE_KEY);
    expect(saved?.activePetIndex).toBe(1);
    expect(saved?.capturedPets[1].hp).toBe(100);
  });
});
