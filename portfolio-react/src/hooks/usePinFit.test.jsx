import { describe, expect, it, vi } from 'vitest';
import { useRef } from 'react';
import { screen } from '@testing-library/react';
import { renderWithProviders } from '../../test/render.jsx';
import { usePinFit } from './usePinFit.js';

function PinnedScene() {
  const ref = useRef(null);
  usePinFit(ref);
  return (
    <section ref={ref} id="identification" className="pin" data-pin aria-label="scene">
      <div className="pin__stage">
        <div className="pin__inner">content</div>
      </div>
    </section>
  );
}

describe('usePinFit', () => {
  it('makes the scene static at 540 px height', () => {
    vi.stubGlobal('innerHeight', 540);

    renderWithProviders(<PinnedScene />);

    expect(screen.getByRole('region', { name: 'scene' })).toHaveClass('static');
  });
});
