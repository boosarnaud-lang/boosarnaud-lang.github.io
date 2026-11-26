import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import Icon from './Icon.jsx';

const classOf = (ui) => render(ui).container.querySelector('svg').getAttribute('class');

describe('Icon', () => {
  it('class is ico alone without a modifier', () => {
    expect(classOf(<Icon name="arrow" />)).toBe('ico');
  });

  it('class is ico plus the modifier with one', () => {
    expect(classOf(<Icon name="arrow" className="ico--arrow" />)).toBe('ico ico--arrow');
  });
});
