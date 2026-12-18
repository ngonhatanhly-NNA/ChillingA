import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { PocketMapView } from './PocketMapView';

describe('PocketMapView', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('handles keyboard WASD movement, triggers encounter in tall grass, collects creature, and persists', () => {
    const { unmount } = render(<PocketMapView rng={() => 0.1} />);

    expect(screen.getByLabelText('Bản đồ Pocket Map')).toBeInTheDocument();
    expect(screen.getByTestId('pocket-steps')).toHaveTextContent('0 bước');
    expect(screen.getByTestId('pocket-bag')).toHaveTextContent(
      'Bóng: 10 · Bánh: 5',
    );

    // Step down twice via KeyS: (4, 5) -> (4, 6) path -> (4, 7) tall_grass
    fireEvent.keyDown(window, { code: 'KeyS', key: 's' });
    fireEvent.keyUp(window, { code: 'KeyS', key: 's' });
    fireEvent.keyDown(window, { code: 'KeyS', key: 's' });
    fireEvent.keyUp(window, { code: 'KeyS', key: 's' });

    expect(screen.getByTestId('pocket-steps')).toHaveTextContent('2 bước');
    expect(screen.getByTestId('pocket-encounter-panel')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Ném bóng bắt' }));
    expect(screen.getByTestId('pocket-dex-count')).toHaveTextContent(
      'Bộ sưu tập: 1/10',
    );

    // Reload view and verify saved steps, bag, and collection persist
    unmount();
    render(<PocketMapView rng={() => 0.1} />);

    expect(screen.getByTestId('pocket-steps')).toHaveTextContent('2 bước');
    expect(screen.getByTestId('pocket-dex-count')).toHaveTextContent(
      'Bộ sưu tập: 1/10',
    );
    expect(screen.getByTestId('pocket-bag')).toHaveTextContent(
      'Bóng: 9 · Bánh: 5',
    );
  });
});
