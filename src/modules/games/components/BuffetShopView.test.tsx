import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import {
  BUFFET_STARTING_COINS,
  BUFFET_STORAGE_KEY,
  loadBuffetSaveData,
} from '../buffet_shop/buffetEngine';
import { TOPPING_CATALOG } from '../buffet_shop/buffetCatalog';
import { ArcadeLoungeShell } from './ArcadeLoungeShell';
import { BuffetShopView } from './BuffetShopView';

describe('BuffetShopView & ArcadeLounge Integration', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('starts Day 1 story modal, opens stall, drops toppings into fryer, and persists coins', () => {
    render(<BuffetShopView rng={() => 0.6} />);

    expect(
      screen.getByLabelText('Quầy Tiệm Buffet Viên'),
    ).toBeInTheDocument();
    expect(screen.getByTestId('buffet-story-modal')).toBeInTheDocument();
    expect(screen.getByTestId('buffet-coins')).toHaveTextContent(
      `Quỹ: ${BUFFET_STARTING_COINS}k`,
    );

    // Dismiss story intro to start Day 1 shift
    fireEvent.click(
      screen.getByRole('button', { name: 'Bắt đầu mở quán!' }),
    );
    expect(screen.queryByTestId('buffet-story-modal')).not.toBeInTheDocument();

    // Drop Cá viên into Fryer 1
    fireEvent.click(screen.getByRole('button', { name: /Cá viên/i }));
    expect(screen.getByTestId('buffet-coins')).toHaveTextContent(
      `Quỹ: ${BUFFET_STARTING_COINS - TOPPING_CATALOG.fish_ball.cost}k`,
    );
    expect(loadBuffetSaveData(BUFFET_STORAGE_KEY).day).toBe(1);
  });

  it('switches cleanly across Cozy Farm, Pocket Map, and Tiệm Buffet Viên in ArcadeLoungeShell', () => {
    render(<ArcadeLoungeShell />);

    expect(
      screen.getByLabelText('Sân nông trại Cozy Farm'),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Pocket Map/i }));
    expect(screen.getByLabelText('Bản đồ Pocket Map')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Tiệm Buffet Viên/i }));
    expect(
      screen.getByLabelText('Quầy Tiệm Buffet Viên'),
    ).toBeInTheDocument();
  });
});
