import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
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

beforeEach(() => {
  document.documentElement.lang = 'fr';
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
});
