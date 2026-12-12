import { afterEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '../../test/render.jsx';
import ConsultationModeTabs from '../layout/ConsultationModeTabs.jsx';

afterEach(() => {
  window.localStorage?.clear();
  Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 1024 });
  Object.defineProperty(window, 'innerHeight', { writable: true, configurable: true, value: 768 });
});

describe('GuidedTour — Spotlight Onboarding', () => {
  it('abre automaticamente na primeira visita, navega entre passos e grava preferência ao concluir', () => {
    render(<ConsultationModeTabs activeTab="map" />);

    expect(screen.getByRole('region', { name: 'Guia interactivo da plataforma' })).toBeInTheDocument();
    expect(screen.getByText('Passo 1 de 4')).toBeInTheDocument();
    expect(screen.getByText('Alterne entre os três modos')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Seguinte' }));
    expect(screen.getByText('Passo 2 de 4')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Anterior' }));
    expect(screen.getByText('Passo 1 de 4')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Pular guia' }));
    expect(
      screen.queryByRole('region', { name: 'Guia interactivo da plataforma' }),
    ).not.toBeInTheDocument();
    expect(window.localStorage.getItem('agrokairos.tourSeen.v1')).toBe('true');

    // Reopen via "Guia rápido" button
    fireEvent.click(screen.getByRole('button', { name: /Abrir guia interactivo/i }));
    expect(screen.getByRole('region', { name: 'Guia interactivo da plataforma' })).toBeInTheDocument();

    // Escape closes the tour
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(
      screen.queryByRole('region', { name: 'Guia interactivo da plataforma' }),
    ).not.toBeInTheDocument();
  });

  it('não abre automaticamente quando o utilizador já viu o guia', () => {
    window.localStorage.setItem('agrokairos.tourSeen.v1', 'true');
    render(<ConsultationModeTabs activeTab="cycle" />);

    expect(
      screen.queryByRole('region', { name: 'Guia interactivo da plataforma' }),
    ).not.toBeInTheDocument();
  });

  it('no ecrã móvel (375x667) fixa o cartão dentro da viewport sem cortar', () => {
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 375 });
    Object.defineProperty(window, 'innerHeight', { writable: true, configurable: true, value: 667 });

    render(<ConsultationModeTabs activeTab="map" />);
    const dialog = screen.getByRole('region', { name: 'Guia interactivo da plataforma' });
    expect(dialog.style.left).toBe('12px');
    expect(dialog.style.right).toBe('12px');
    expect(dialog.style.bottom).toBe('12px');
  });
});
