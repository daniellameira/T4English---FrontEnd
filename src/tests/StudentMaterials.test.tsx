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
      category: 'Módulo 1: First Step',
      embedUrl: 'https://example.com/sumario',
      order: 1,
      isSequential: true,
    },
    {
      id: 'first-step-01',
      title: 'First Step Lesson 01#',
      theme: 'Introdução e Alfabeto',
      category: 'Módulo 1: First Step',
      embedUrl: 'https://example.com/lesson-01',
      order: 2,
      isSequential: true,
    },
    {
      id: 'first-step-02',
      title: 'First Step Lesson 02#',
      theme: 'Verbo To Be e Cumprimentos',
      category: 'Módulo 1: First Step',
      embedUrl: 'https://example.com/lesson-02',
      order: 3,
      isSequential: true,
    },
    {
      id: 'basic02-sumario',
      title: 'Sumário — Basic 02',
      theme: 'Visão Geral do Módulo 2',
      category: 'Módulo 2: Basic 02',
      embedUrl: 'https://example.com/basic02-sumario',
      order: 1,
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

  const LEVEL_MAP: Record<string, number> = {
    'Módulo 1: First Step': 1,
    'Módulo 2: Basic 02': 2,
  };

  const getModuleLevel = (category: string) => LEVEL_MAP[category] ?? null;

  const isCategoryUnlocked = (category: string, maxUnlockedModuleLevel: number) => {
    const level = getModuleLevel(category);
    if (level === null) return true;
    return level <= maxUnlockedModuleLevel;
  };

  const getSorted = (category: string) =>
    mockCatalog
      .filter((item) => item.category === category && item.isSequential)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  return {
    COURSE_CATALOG: mockCatalog,
    getModuleLevel,
    isCategoryUnlocked,
    getLessonAccessInfo: (
      lesson: (typeof mockCatalog)[number],
      completedIds: string[],
      maxUnlockedModuleLevel = 1
    ) => {
      if (!isCategoryUnlocked(lesson.category, maxUnlockedModuleLevel)) {
        return { isLocked: true, lockReason: 'module' as const };
      }
      if (!lesson.isSequential) return { isLocked: false };
      const sorted = getSorted(lesson.category);
      const idx = sorted.findIndex((i) => i.id === lesson.id);
      if (idx <= 0) return { isLocked: false };
      const prev = sorted[idx - 1];
      const locked = !completedIds.includes(prev.id);
      return {
        isLocked: locked,
        lockReason: locked ? ('sequence' as const) : undefined,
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

describe('Página StudentMaterials (Módulos, Sequência, E-books e Fallbacks)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const setupApiResponses = ({
    completedIds = [],
    unlockedEbookIds = [],
    maxUnlockedModuleLevel = 1,
  }: {
    completedIds?: string[];
    unlockedEbookIds?: string[];
    maxUnlockedModuleLevel?: number;
  } = {}) => {
    vi.mocked(api.get).mockImplementation(async (url: string) => {
      if (url === '/Ebook/access/me') {
        return { data: unlockedEbookIds };
      }
      if (url === '/Lesson/progress/me') {
        return { data: completedIds };
      }
      if (url === '/Module/access/me') {
        return { data: { maxUnlockedModuleLevel } };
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

  // ==================== CAMINHOS FELIZES ====================

  it('deve abrir no Módulo 1 por padrão, sem botão "Todos", liberando apenas o Sumário inicialmente', async () => {
    setupApiResponses({
      completedIds: [],
      unlockedEbookIds: [],
      maxUnlockedModuleLevel: 1,
    });

    renderStudentMaterials();

    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: /Estudar Aula/i })).toHaveLength(1);
    });

    // Filtro "Todos" não deve existir
    expect(screen.queryByRole('button', { name: /^Todos$/i })).not.toBeInTheDocument();

    // 2 aulas sequenciais seguintes bloqueadas (disabled)
    const lockedLessonButtons = screen.getAllByRole('button', { name: /Aula Bloqueada/i });
    expect(lockedLessonButtons).toHaveLength(2);
    lockedLessonButtons.forEach((btn) => expect(btn).toBeDisabled());
  });

  it('deve abrir automaticamente no módulo mais alto liberado para o aluno (ex: Módulo 2)', async () => {
    setupApiResponses({
      completedIds: [],
      unlockedEbookIds: [],
      maxUnlockedModuleLevel: 2,
    });

    renderStudentMaterials();

    await waitFor(() => {
      expect(screen.getByText('Sumário — Basic 02')).toBeInTheDocument();
    });

    // Não exibe banner de módulo bloqueado pois o Módulo 2 está liberado
    expect(
      screen.queryByText('Módulo Bloqueado para o seu Nível Atual')
    ).not.toBeInTheDocument();

    const studyBtn = screen.getByRole('button', { name: /Estudar Aula/i });
    expect(studyBtn).not.toBeDisabled();
  });

  it('deve desbloquear a Aula 01 e marcar o Sumário como Revisar Aula quando o Sumário estiver concluído', async () => {
    setupApiResponses({
      completedIds: ['first-step-sumario'],
      unlockedEbookIds: [],
      maxUnlockedModuleLevel: 1,
    });

    renderStudentMaterials();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Revisar Aula/i })).toBeInTheDocument();
    });

    expect(screen.getAllByRole('button', { name: /Estudar Aula/i })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: /Aula Bloqueada/i })).toHaveLength(1);
  });

  it('deve liberar E-book autorizado individualmente e suportar acesso total (*)', async () => {
    setupApiResponses({
      completedIds: [],
      unlockedEbookIds: ['CELPIP Canada - Writing'],
      maxUnlockedModuleLevel: 1,
    });

    const { unmount } = renderStudentMaterials();

    await waitFor(() => {
      expect(screen.getByText('Sumário — First Step')).toBeInTheDocument();
    });

    // Navega para a aba E-books
    fireEvent.click(screen.getByRole('button', { name: 'E-books' }));

    expect(screen.getAllByRole('button', { name: /Acessar E-book/i })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: /Adquirir com o Professor/i })).toHaveLength(1);

    unmount();

    // Testa wildcard '*' liberando todos os E-books
    setupApiResponses({
      completedIds: [],
      unlockedEbookIds: ['*'],
      maxUnlockedModuleLevel: 1,
    });

    renderStudentMaterials();

    await waitFor(() => {
      expect(screen.getByText('Sumário — First Step')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'E-books' }));

    expect(screen.getAllByRole('button', { name: /Acessar E-book/i })).toHaveLength(2);
    expect(
      screen.queryByRole('button', { name: /Adquirir com o Professor/i })
    ).not.toBeInTheDocument();
  });

  it('deve filtrar os conteúdos dentro do módulo ativo usando a barra de pesquisa', async () => {
    setupApiResponses({
      completedIds: [],
      unlockedEbookIds: [],
      maxUnlockedModuleLevel: 1,
    });

    renderStudentMaterials();

    await waitFor(() => {
      expect(screen.getByText('Sumário — First Step')).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText(/Pesquisar em Módulo 1: First Step/i);
    fireEvent.change(searchInput, { target: { value: 'To Be' } });

    expect(screen.getByText('First Step Lesson 02#')).toBeInTheDocument();
    expect(screen.queryByText('Sumário — First Step')).not.toBeInTheDocument();
  });

  // ==================== CAMINHOS TRISTES / BLOQUEIOS ====================

  it('deve exibir banner de aviso e botões desabilitados ao clicar em um módulo futuro bloqueado', async () => {
    setupApiResponses({
      completedIds: [],
      unlockedEbookIds: [],
      maxUnlockedModuleLevel: 1,
    });

    renderStudentMaterials();

    await waitFor(() => {
      expect(screen.getByText('Sumário — First Step')).toBeInTheDocument();
    });

    // Clica na aba do Módulo 2 (ainda bloqueado para o aluno de nível 1)
    fireEvent.click(screen.getByRole('button', { name: /Módulo 2: Basic 02/i }));

    expect(
      screen.getByText('Módulo Bloqueado para o seu Nível Atual')
    ).toBeInTheDocument();
    expect(screen.getByText('Sumário — Basic 02')).toBeInTheDocument();

    const blockedModuleBtn = screen.getByRole('button', { name: /Módulo Bloqueado/i });
    expect(blockedModuleBtn).toBeDisabled();
  });

  it('deve abrir o modal de compra via WhatsApp ao clicar em um E-book bloqueado e permitir fechá-lo', async () => {
    setupApiResponses({
      completedIds: [],
      unlockedEbookIds: [],
      maxUnlockedModuleLevel: 1,
    });

    renderStudentMaterials();

    await waitFor(() => {
      expect(screen.getByText('Sumário — First Step')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'E-books' }));

    const purchaseButtons = screen.getAllByRole('button', {
      name: /Adquirir com o Professor/i,
    });
    expect(purchaseButtons).toHaveLength(2);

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

  it('deve exibir estado vazio quando a busca não encontrar nenhuma aula', async () => {
    setupApiResponses({
      completedIds: [],
      unlockedEbookIds: [],
      maxUnlockedModuleLevel: 1,
    });

    renderStudentMaterials();

    await waitFor(() => {
      expect(screen.getByText('Sumário — First Step')).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText(/Pesquisar em Módulo 1: First Step/i);
    fireEvent.change(searchInput, { target: { value: 'termo-inexistente-xyz' } });

    expect(screen.getByText('Nenhuma aula encontrada')).toBeInTheDocument();
  });

  it('deve manter o fallback seguro (Módulo 1 liberado e módulos futuros bloqueados) se a API falhar', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(api.get).mockRejectedValue(new Error('Falha de rede simulada'));

    renderStudentMaterials();

    await waitFor(() => {
      expect(screen.getByText('Sumário — First Step')).toBeInTheDocument();
    });

    // Módulo 1 continua acessível por fallback nível 1
    expect(screen.getAllByRole('button', { name: /Estudar Aula/i })).toHaveLength(1);

    // Módulo 2 continua bloqueado
    fireEvent.click(screen.getByRole('button', { name: /Módulo 2: Basic 02/i }));
    expect(screen.getByText('Módulo Bloqueado para o seu Nível Atual')).toBeInTheDocument();

    consoleErrorSpy.mockRestore();
  });
});