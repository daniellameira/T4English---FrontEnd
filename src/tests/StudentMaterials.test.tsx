import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { StudentMaterials } from '../pages/StudentMaterials';
import { api } from '../api/client';

vi.mock('../api/client', () => ({
  api: {
    get: vi.fn(),
  },
}));

vi.mock('../data/courseCatalog', () => {
  const mockCatalog = [
    {
      id: 'first-step-sumario',
      title: 'Sumário — First Step',
      theme: 'Visão Geral do Módulo 1',
      category: 'Módulo 1: Básico',
      embedUrl: 'https://example.com/sumario',
      order: 1,
      isSequential: true,
    },
    {
      id: 'first-step-01',
      title: 'First Step Lesson 01#',
      theme: 'Introdução e Alfabeto',
      category: 'Módulo 1: Básico',
      embedUrl: 'https://example.com/lesson-01',
      order: 2,
      isSequential: true,
    },
    {
      id: 'first-step-02',
      title: 'First Step Lesson 02#',
      theme: 'Verbo To Be e Cumprimentos',
      category: 'Módulo 1: Básico',
      embedUrl: 'https://example.com/lesson-02',
      order: 3,
      isSequential: true,
    },
    {
      id: 'CELPIP Canada - Writing',
      title: 'CELPIP Canada - Writing',
      theme: 'Writing',
      category: 'E-books',
      embedUrl: 'https://example.com/ebook-writing',
      isSequential: false,
    },
    {
      id: 'CELPIP Canada - Speaking',
      title: 'CELPIP Canada - Speaking',
      theme: 'Speaking',
      category: 'E-books',
      embedUrl: 'https://example.com/ebook-speaking',
      isSequential: false,
    },
  ];

  const getSorted = (category: string) =>
    mockCatalog
      .filter((item) => item.category === category && item.isSequential)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  return {
    COURSE_CATALOG: mockCatalog,
    getLessonAccessInfo: (lesson: (typeof mockCatalog)[number], completedIds: string[]) => {
      if (!lesson.isSequential) return { isLocked: false };
      const sorted = getSorted(lesson.category);
      const idx = sorted.findIndex((i) => i.id === lesson.id);
      if (idx <= 0) return { isLocked: false };
      const prev = sorted[idx - 1];
      return {
        isLocked: !completedIds.includes(prev.id),
        prerequisiteTitle: prev.title,
      };
    },
    getNextSequentialLesson: (currentLesson: (typeof mockCatalog)[number]) => {
      if (!currentLesson.isSequential) return null;
      const sorted = getSorted(currentLesson.category);
      const idx = sorted.findIndex((i) => i.id === currentLesson.id);
      return idx >= 0 && idx < sorted.length - 1 ? sorted[idx + 1] : null;
    },
  };
});

describe('Página StudentMaterials (Biblioteca, Sequência e E-books)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const setupApiResponses = ({
    completedIds = [],
    unlockedEbookIds = [],
  }: {
    completedIds?: string[];
    unlockedEbookIds?: string[];
  } = {}) => {
    vi.mocked(api.get).mockImplementation(async (url: string) => {
      if (url === '/Ebook/access/me') {
        return { data: unlockedEbookIds };
      }
      if (url === '/Lesson/progress/me') {
        return { data: completedIds };
      }
      return { data: [] };
    });
  };

  const renderStudentMaterials = () => {
    return render(
      <MemoryRouter>
        <StudentMaterials />
      </MemoryRouter>
    );
  };

  it('deve liberar apenas o Sumário inicialmente, mantendo aulas seguintes e E-books bloqueados por padrão', async () => {
    setupApiResponses({ completedIds: [], unlockedEbookIds: [] });

    renderStudentMaterials();

    await waitFor(() => {
      const studyButtons = screen.getAllByRole('button', { name: /Estudar Aula/i });
      expect(studyButtons).toHaveLength(1);
    });

    // 2 aulas sequenciais bloqueadas (disabled)
    const lockedLessonButtons = screen.getAllByRole('button', { name: /Aula Bloqueada/i });
    expect(lockedLessonButtons).toHaveLength(2);
    lockedLessonButtons.forEach((btn) => expect(btn).toBeDisabled());

    // 2 E-books bloqueados (clicáveis para abrir o modal de aquisição)
    const lockedEbookButtons = screen.getAllByRole('button', {
      name: /Adquirir com o Professor/i,
    });
    expect(lockedEbookButtons).toHaveLength(2);
    lockedEbookButtons.forEach((btn) => expect(btn).not.toBeDisabled());
  });

  it('deve abrir o modal de compra via WhatsApp ao clicar em um E-book bloqueado', async () => {
    setupApiResponses({ completedIds: [], unlockedEbookIds: [] });

    renderStudentMaterials();

    const purchaseButtons = await screen.findAllByRole('button', {
      name: /Adquirir com o Professor/i,
    });
    fireEvent.click(purchaseButtons[0]);

    expect(
      await screen.findByText('Adquira este E-book com o Professor')
    ).toBeInTheDocument();
    expect(screen.getAllByText('CELPIP Canada - Writing').length).toBeGreaterThanOrEqual(2);

    const whatsappLink = screen.getByRole('link', { name: /Comprar E-book pelo WhatsApp/i });
    expect(whatsappLink).toHaveAttribute(
      'href',
      expect.stringContaining('https://wa.me/5561998246030')
    );

    // Fecha o modal
    fireEvent.click(screen.getByRole('button', { name: /Voltar para a Biblioteca/i }));
    await waitFor(() => {
      expect(
        screen.queryByText('Adquira este E-book com o Professor')
      ).not.toBeInTheDocument();
    });
  });

  it('deve liberar apenas o E-book autorizado pelo professor e suportar acesso total (*)', async () => {
    setupApiResponses({
      completedIds: [],
      unlockedEbookIds: ['CELPIP Canada - Writing'],
    });

    const { unmount } = renderStudentMaterials();

    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: /Acessar E-book/i })).toHaveLength(1);
    });
    expect(screen.getAllByRole('button', { name: /Adquirir com o Professor/i })).toHaveLength(1);

    unmount();

    // Testa wildcard '*' liberando todos os E-books
    setupApiResponses({
      completedIds: [],
      unlockedEbookIds: ['*'],
    });

    renderStudentMaterials();

    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: /Acessar E-book/i })).toHaveLength(2);
    });
    expect(screen.queryByRole('button', { name: /Adquirir com o Professor/i })).not.toBeInTheDocument();
  });

  it('deve desbloquear a Aula 01 e marcar o Sumário como Revisar Aula quando o Sumário estiver concluído', async () => {
    setupApiResponses({
      completedIds: ['first-step-sumario'],
      unlockedEbookIds: ['CELPIP Canada - Writing'],
    });

    renderStudentMaterials();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Revisar Aula/i })).toBeInTheDocument();
    });

    expect(screen.getAllByRole('button', { name: /Estudar Aula/i })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: /Acessar E-book/i })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: /Aula Bloqueada/i })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: /Adquirir com o Professor/i })).toHaveLength(1);
  });

  it('deve filtrar os conteúdos corretamente ao usar a barra de pesquisa e os filtros de módulo', async () => {
    setupApiResponses({
      completedIds: [],
      unlockedEbookIds: ['CELPIP Canada - Writing'],
    });

    renderStudentMaterials();

    await waitFor(() => {
      expect(screen.getByText('Sumário — First Step')).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText(/Pesquisar por título ou tema da aula/i);
    fireEvent.change(searchInput, { target: { value: 'CELPIP' } });

    expect(screen.getByText('CELPIP Canada - Writing')).toBeInTheDocument();
    expect(screen.getByText('CELPIP Canada - Speaking')).toBeInTheDocument();
    expect(screen.queryByText('Sumário — First Step')).not.toBeInTheDocument();

    // Limpa busca e filtra pelo botão de categoria "E-books"
    fireEvent.change(searchInput, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'E-books' }));

    expect(screen.getByText('CELPIP Canada - Writing')).toBeInTheDocument();
    expect(screen.queryByText('First Step Lesson 01#')).not.toBeInTheDocument();
  });
});