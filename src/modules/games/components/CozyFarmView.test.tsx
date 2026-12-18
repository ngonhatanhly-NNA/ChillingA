import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { FARM_STORAGE_KEY, loadFarmState } from '../farm/farmLogic';
import { CozyFarmView } from './CozyFarmView';

describe('CozyFarmView', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('mounts the Cozy Farm canvas, switches tools/seeds, and persists state to localStorage', () => {
    render(<CozyFarmView />);

    expect(
      screen.getByLabelText('Sân nông trại Cozy Farm'),
    ).toBeInTheDocument();
    expect(screen.getByTestId('farm-coins')).toHaveTextContent('40 xu');

    // Select strawberry seed and switch tool to water
    fireEvent.click(screen.getByRole('button', { name: /Dâu tây/i }));
    expect(loadFarmState(FARM_STORAGE_KEY).selectedSeed).toBe('strawberry');

    fireEvent.click(screen.getByRole('button', { name: /Tưới nước/i }));
    expect(loadFarmState(FARM_STORAGE_KEY).selectedTool).toBe('water');

    fireEvent.click(screen.getByRole('button', { name: 'Tưới tất cả' }));
    expect(screen.getByTestId('farm-feedback')).toHaveTextContent(
      'Không có cây đang lớn nào cần tưới thêm nước.',
    );
  });

  it('shows story intro dialog, quest tracker, and building shop tab', () => {
    render(<CozyFarmView />);

    // Story intro modal & Quest tracker appear on start
    expect(screen.getByTestId('farm-story-modal')).toBeInTheDocument();
    expect(screen.getByTestId('farm-quest-card')).toHaveTextContent(
      'Thu hoạch 3 Cà rốt đầu mùa',
    );

    fireEvent.click(
      screen.getByRole('button', { name: 'Bắt đầu khôi phục!' }),
    );
    expect(screen.queryByTestId('farm-story-modal')).not.toBeInTheDocument();
    expect(loadFarmState(FARM_STORAGE_KEY).story.hasSeenIntro).toBe(true);

    // Switch to Buildings shop tab and select Sprinkler
    fireEvent.click(screen.getByRole('button', { name: /Công trình \(7\)/i }));
    fireEvent.click(screen.getByRole('button', { name: /Vòi phun nước/i }));
    expect(loadFarmState(FARM_STORAGE_KEY).selectedTool).toBe('build');
    expect(loadFarmState(FARM_STORAGE_KEY).selectedBuilding).toBe('sprinkler');
  });
});
