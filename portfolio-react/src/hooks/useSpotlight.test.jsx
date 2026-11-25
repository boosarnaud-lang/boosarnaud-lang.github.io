import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { useSpotlight } from './useSpotlight.js';

function SpotPage({ reduced }) {
  useSpotlight(reduced);
  return (
    <>
      <article data-spot data-testid="spot">
        <p>inside</p>
      </article>
      <article data-testid="plain">plain</article>
    </>
  );
}

const stubRect = (element) => vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({ left: 100, top: 40 });

const position = (element) => [element.style.getPropertyValue('--mx'), element.style.getPropertyValue('--my')];

describe('useSpotlight', () => {
  it('writes the pointer position relative to the spot element', () => {
    render(<SpotPage reduced={false} />);
    const spot = screen.getByTestId('spot');
    stubRect(spot);

    fireEvent.pointerMove(spot, { clientX: 130, clientY: 95 });

    expect(position(spot)).toEqual(['30px', '55px']);
  });

  it('a move over a child positions its data-spot ancestor', () => {
    render(<SpotPage reduced={false} />);
    const spot = screen.getByTestId('spot');
    const child = screen.getByText('inside');
    stubRect(spot);

    fireEvent.pointerMove(child, { clientX: 130, clientY: 95 });

    expect({ spot: position(spot), child: position(child) }).toEqual({
      spot: ['30px', '55px'],
      child: ['', ''],
    });
  });

  it('a move outside any data-spot element writes nothing and raises no error', () => {
    render(<SpotPage reduced={false} />);
    const spot = screen.getByTestId('spot');
    const plain = screen.getByTestId('plain');
    stubRect(spot);
    let errors = 0;
    const onError = () => {
      errors += 1;
    };
    window.addEventListener('error', onError);

    try {
      fireEvent.pointerMove(plain, { clientX: 130, clientY: 95 });
    } finally {
      window.removeEventListener('error', onError);
    }

    expect({ plain: position(plain), spot: position(spot), errors }).toEqual({
      plain: ['', ''],
      spot: ['', ''],
      errors: 0,
    });
  });

  it('writes nothing under reduced motion', () => {
    render(<SpotPage reduced />);
    const spot = screen.getByTestId('spot');
    stubRect(spot);

    fireEvent.pointerMove(spot, { clientX: 130, clientY: 95 });

    expect(position(spot)).toEqual(['', '']);
  });

  it('turning motion off stops the following', () => {
    const { rerender } = render(<SpotPage reduced={false} />);
    const spot = screen.getByTestId('spot');
    stubRect(spot);

    fireEvent.pointerMove(spot, { clientX: 130, clientY: 95 });
    rerender(<SpotPage reduced />);
    fireEvent.pointerMove(spot, { clientX: 150, clientY: 100 });

    expect(position(spot)).toEqual(['30px', '55px']);
  });

  it('removes its listener on unmount', () => {
    const div = document.createElement('div');
    div.setAttribute('data-spot', '');
    document.body.append(div);
    stubRect(div);

    try {
      const { unmount } = render(<SpotPage reduced={false} />);
      unmount();
      fireEvent.pointerMove(div, { clientX: 130, clientY: 95 });

      expect(position(div)).toEqual(['', '']);
    } finally {
      div.remove();
    }
  });
});
