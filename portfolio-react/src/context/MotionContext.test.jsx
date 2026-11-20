import { describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setMedia } from '../../test/media.js';
import { MotionProvider, useMotion } from './MotionContext.jsx';

function MotionProbe() {
  const { reduced, systemReduce, toggleMotion } = useMotion();
  return (
    <button type="button" aria-pressed={reduced} disabled={systemReduce} onClick={toggleMotion}>
      motion
    </button>
  );
}

function renderMotion() {
  render(
    <MotionProvider>
      <MotionProbe />
    </MotionProvider>,
  );
  return screen.getByRole('button', { name: 'motion' });
}

function hasRm() {
  return document.documentElement.classList.contains('rm');
}

function blockStorageWrites() {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Storage is disabled', 'SecurityError');
  });
}

describe('MotionProvider', () => {
  it('system reduce sets rm whatever the stored value', () => {
    localStorage.setItem('motion', 'on');
    setMedia({ reduce: true });

    renderMotion();

    expect(document.documentElement).toHaveClass('rm');
  });

  it('toggle inverts and stores off', async () => {
    const user = userEvent.setup();
    const toggle = renderMotion();

    await user.click(toggle);

    expect(localStorage.getItem('motion')).toBe('off');
  });

  it('toggle inverts and stores on', async () => {
    const user = userEvent.setup();
    localStorage.setItem('motion', 'off');
    const toggle = renderMotion();

    await user.click(toggle);

    expect(localStorage.getItem('motion')).toBe('on');
  });

  it('stored choice returns when system reduce ends', () => {
    localStorage.setItem('motion', 'on');
    setMedia({ reduce: true });
    renderMotion();
    const states = [hasRm()];

    act(() => setMedia({ reduce: false }));
    states.push(hasRm());

    expect(states).toEqual([true, false]);
  });

  it('keeps the state for the visit when setItem throws', async () => {
    const user = userEvent.setup();
    blockStorageWrites();
    const toggle = renderMotion();

    await user.click(toggle);

    expect(toggle).toHaveAttribute('aria-pressed', 'true');
  });
});
