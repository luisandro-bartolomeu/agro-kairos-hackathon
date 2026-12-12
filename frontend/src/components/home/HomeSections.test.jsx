import { describe, expect, it } from 'vitest';
import { ExplorerSelectionProvider } from '../../contexts/ExplorerSelectionContext.jsx';
import { fireEvent, render, screen } from '../../test/render.jsx';
import SiteHeader from '../layout/SiteHeader.jsx';
import HomePage from '../../pages/HomePage.jsx';

describe('HomePage — secções inspiradas no SpaceGenes+', () => {
  it('renderiza "Para quem é?", carrossel de cenários reais, card de 4 pilares e ligações no menu', () => {
    render(
      <ExplorerSelectionProvider>
        <SiteHeader currentPath="/" />
        <HomePage />
      </ExplorerSelectionProvider>,
    );

    expect(screen.getByRole('link', { name: 'Para quem é' })).toHaveAttribute('href', '/#para-quem');
    expect(screen.getByRole('link', { name: 'Cenários' })).toHaveAttribute('href', '/#cenarios');
    expect(screen.getByRole('link', { name: 'Descobertas' })).toHaveAttribute('href', '/#descobertas');
    expect(document.getElementById('para-quem')).toBeInTheDocument();
    expect(document.getElementById('cenarios')).toBeInTheDocument();
    expect(document.getElementById('descobertas')).toBeInTheDocument();

    expect(screen.getByRole('heading', { name: /Para quem é o AgroKairos\?/i })).toBeInTheDocument();
    expect(screen.getByText('Agricultores e Cooperativas')).toBeInTheDocument();
    expect(screen.getByText('Técnicos de Extensão Rural')).toBeInTheDocument();
    expect(screen.getByText('Planeadores e Projectos Agrícolas')).toBeInTheDocument();

    // Real Scenarios carousel starts on Case 1 and navigates to Case 2
    expect(screen.getByText(/Caso 1 · 1 \/ 3/)).toBeInTheDocument();
    expect(screen.getByText(/Milho na Caála/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Próximo cenário' }));
    expect(screen.getByText(/Caso 2 · 2 \/ 3/)).toBeInTheDocument();
    expect(screen.getByText(/Feijão no Kuito/i)).toBeInTheDocument();

    // Key Insights 4-column card
    expect(screen.getByText('Principais Pilares do AgroKairos')).toBeInTheDocument();
    expect(screen.getByText('25 Anos NASA POWER')).toBeInTheDocument();
    expect(screen.getByText('Risco de Falsa Partida')).toBeInTheDocument();
    expect(screen.getByText('Escala Municipal')).toBeInTheDocument();
    expect(screen.getByText('Acessível por Voz (IA)')).toBeInTheDocument();
  });

  it('Hero substitui "Como funciona" pelo modal de vídeo demo e exibe o radar interactivo de Angola', () => {
    render(
      <ExplorerSelectionProvider>
        <HomePage />
      </ExplorerSelectionProvider>,
    );

    expect(screen.getByRole('img', { name: /Mapa interactivo das províncias piloto de Angola/i })).toBeInTheDocument();
    expect(screen.getByText(/Huambo · Milho/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Bié' }));
    expect(screen.getByText(/Bié · Feijão/i)).toBeInTheDocument();
    expect(screen.getByText(/152,9 mm/i)).toBeInTheDocument();
    expect(screen.getByText('30%')).toBeInTheDocument();

    const docLinks = screen.getAllByRole('link', { name: /estudo|caderno/i });
    expect(docLinks.length).toBeGreaterThanOrEqual(2);
    docLinks.forEach((link) => {
      expect(link).toHaveAttribute('href', '/doc/paper_agrokairos_leitor_FINAL.html');
    });

    const mapLink = screen.getByRole('link', { name: /Abrir mapa e satélite/i });
    expect(mapLink).toHaveAttribute('href', '/mapa');

    fireEvent.click(screen.getByRole('button', { name: /Ver vídeo demo/i }));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog.querySelector('iframe')).toHaveAttribute(
      'src',
      'https://www.youtube.com/embed/ZNj6ia1qK0s?autoplay=1&rel=0',
    );

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
