import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '../../test/render.jsx';
import IdentifyWidget from './IdentifyWidget.jsx';
import IdentificationStage from './IdentificationStage.jsx';

const VIN_LABEL = 'VIN — 17 caractères, traité dans votre navigateur';
const PLATE_LABEL = 'Plaque française (format AA-123-AA), traitée dans votre navigateur';

function renderWidget() {
  renderWithProviders(<IdentifyWidget />);
  return screen.getByRole('form', { name: 'Identifier un véhicule' });
}

function renderWidgetAndStage() {
  renderWithProviders(
    <>
      <IdentifyWidget />
      <IdentificationStage />
    </>,
  );
  return {
    form: screen.getByRole('form', { name: 'Identifier un véhicule' }),
    section: document.getElementById('identification'),
  };
}

async function submitVin(user, value) {
  const input = screen.getByLabelText(VIN_LABEL);
  await user.clear(input);
  await user.type(input, value);
  await user.click(screen.getByRole('button', { name: 'Identifier' }));
  return input;
}

function stageValue(section, label) {
  const term = within(section).getByText(label, { selector: 'dt' });
  return term.nextElementSibling;
}

function removeMotionTokens() {
  document.documentElement.style.removeProperty('--d-reveal');
  document.documentElement.style.removeProperty('--ease-out');
}

function resultCard() {
  return document.querySelector('.res');
}

function hasSwap() {
  return resultCard().classList.contains('is-swap');
}

function clickExample(label) {
  fireEvent.click(screen.getByRole('button', { name: label }));
}

beforeEach(() => {
  document.documentElement.lang = 'fr';
  document.documentElement.style.setProperty('--d-reveal', '640ms');
  document.documentElement.style.setProperty('--ease-out', 'cubic-bezier(.16, 1, .3, 1)');
});

afterEach(() => {
  removeMotionTokens();
  vi.useRealTimers();
});

describe('IdentifyWidget', () => {
  it('invalid VIN sets aria-invalid and announces the fix', async () => {
    const user = userEvent.setup();
    renderWidget();

    const input = await submitVin(user, 'VF1RJA0066851234');

    const message = 'Un VIN compte 17 caractères (16 saisis).';
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription(message);
    expect(screen.getByText(message).closest('[aria-live="polite"]')).not.toBeNull();
  });

  it('example button shows the demo result', async () => {
    const user = userEvent.setup();
    const form = renderWidget();

    await user.click(screen.getByRole('button', { name: 'VF1RJA…347' }));

    expect(within(form).getByText("VIN fictif identifié : données d'exemple.")).toBeInTheDocument();
    expect(form).toHaveTextContent('Renault');
    expect(form).toHaveTextContent(/46\s*équivalents IAM/);
    expect(form).toHaveTextContent(/4\s*familles de pièces/);
  });

  it('other plate shows the specimen-only message', async () => {
    const user = userEvent.setup();
    const form = renderWidget();

    await user.click(within(form).getByRole('radio', { name: 'Plaque' }));
    const input = screen.getByLabelText(PLATE_LABEL);
    await user.clear(input);
    await user.type(input, 'AB-123-CD');
    await user.click(screen.getByRole('button', { name: 'Identifier' }));

    expect(
      within(form).getByText("Données d'exemple : seule la plaque spécimen AA-123-AA est résolue ici."),
    ).toBeInTheDocument();
  });

  it('widget and stage show the same result', async () => {
    const user = userEvent.setup();
    const { form, section } = renderWidgetAndStage();

    await submitVin(user, 'WVWZZZ1KZ8W000017');

    expect(form).toHaveTextContent('Volkswagen');
    expect(form).toHaveTextContent(/52\s*équivalents IAM/);
    expect(stageValue(section, 'Constructeur')).toHaveTextContent('Volkswagen');
    expect(section).toHaveTextContent(/52\s*références après-vente rapprochées/);
  });

  it('result carries the demo label and live message', async () => {
    const user = userEvent.setup();
    const form = renderWidget();

    await user.click(screen.getByRole('button', { name: 'VF1RJA…347' }));

    expect(within(form).getByText("données d'exemple")).toBeInTheDocument();
    const live = form.querySelector('[aria-live="polite"]');
    expect(live).toHaveTextContent("VIN fictif identifié : données d'exemple.");
    expect(screen.getByLabelText(VIN_LABEL)).toHaveAttribute('aria-describedby', live.id);
  });

  it('full-result link scrolls to jumpTarget and focuses the result line', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('scrollY', 1000);
    vi.stubGlobal('innerHeight', 800);
    const { section } = renderWidgetAndStage();
    vi.spyOn(section, 'getBoundingClientRect').mockReturnValue({
      top: 200, bottom: 3200, left: 0, right: 0, width: 0, height: 3000, x: 0, y: 200, toJSON: () => ({}),
    });
    Object.defineProperty(section, 'offsetHeight', { configurable: true, value: 3000 });

    await user.click(screen.getByRole('link', { name: 'Voir le résultat complet' }));

    // jumpTarget(1000, 200, 3000, 800) = 1000 + 200 + 0.95 * (3000 - 800)
    expect(window.scrollTo).toHaveBeenCalledWith({ top: expect.closeTo(3290, 6), behavior: 'instant' });
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
    expect(section.querySelector('.idstatus')).toHaveFocus();
  });

  it('full-result link centres the result line when the scene is static', async () => {
    const user = userEvent.setup();
    const { section } = renderWidgetAndStage();
    section.classList.add('static');
    const status = section.querySelector('.idstatus');

    await user.click(screen.getByRole('link', { name: 'Voir le résultat complet' }));

    expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({ block: 'center', behavior: 'instant' });
    expect(Element.prototype.scrollIntoView.mock.contexts[0]).toBe(status);
    expect(window.scrollTo).not.toHaveBeenCalled();
    expect(status).toHaveFocus();
  });

  it('a new result fades in with is-swap', async () => {
    const user = userEvent.setup();
    renderWidget();

    await user.click(screen.getByRole('button', { name: 'WVWZZZ…017' }));

    expect(resultCard()).toHaveClass('is-swap');
  });

  it('first render carries no is-swap', () => {
    renderWidget();

    expect(resultCard()).not.toHaveClass('is-swap');
  });

  it('a failed identification adds no is-swap', async () => {
    const user = userEvent.setup();
    renderWidget();

    await submitVin(user, 'VF1RJA0066851234');

    expect(resultCard()).not.toHaveClass('is-swap');
  });

  it('is-swap is removed after the --d-reveal duration', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    renderWidget();

    clickExample('WVWZZZ…017');
    vi.advanceTimersByTime(639);
    const beforeEnd = hasSwap();
    vi.advanceTimersByTime(1);

    expect([beforeEnd, hasSwap()]).toEqual([true, false]);
  });

  it('no is-swap without the motion tokens', () => {
    removeMotionTokens();
    renderWidget();

    clickExample('WVWZZZ…017');

    expect(resultCard()).not.toHaveClass('is-swap');
  });

  it('a second result within the fade restarts its timer', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    renderWidget();

    clickExample('WVWZZZ…017');
    vi.advanceTimersByTime(400);
    clickExample('AA-123-AA');
    vi.advanceTimersByTime(400);
    const afterFirstFade = hasSwap();
    vi.advanceTimersByTime(240);

    expect([afterFirstFade, hasSwap()]).toEqual([true, false]);
  });

  it('unmounting during the fade leaves no timer', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const { unmount } = renderWithProviders(<IdentifyWidget />);
    const before = vi.getTimerCount();

    clickExample('WVWZZZ…017');
    unmount();

    expect(vi.getTimerCount()).toBe(before);
  });
});
