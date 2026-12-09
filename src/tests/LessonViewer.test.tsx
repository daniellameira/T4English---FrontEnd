import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { LessonViewer } from '../pages/LessonViewer';
import { api } from '../api/client';

vi.mock('../api/client', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

vi.mock('../data/courseCatalog', () => {
  // 4 aulas no Módulo 1 para permitir testar marcos exatos de 25% (1/4), 50% (2/4) e 100% (4/4)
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
      id: 'first-step-03',
      title: 'First Step Lesson 03#',
      theme: 'Números e Cores',
      category: 'Módulo 1: First Step',
      embedUrl: 'https://example.com/lesson-03',
      order: 4,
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
      embedUrl:
        '<div style="position:relative"><iframe src="https://www.canva.com/design/example/view?embed"></iframe></div>',
      isSequential: false,
    },
  ];

  const LEVEL_MAP: Record<string, number> = {
    'Módulo 1: First Step': 1,
    'Módulo 2: Basic 02': 2,
  };

  const isCategoryUnlocked = (category: string, maxUnlockedModuleLevel: number) => {
    const level = LEVEL_MAP[category];
    if (level === undefined) return true;
    return level <= maxUnlockedModuleLevel;
  };

  const getSorted = (category: string) =>
    mockCatalog
      .filter((item) => item.category === category && item.isSequential)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const getModuleProgressStats = (category: string, completedIds: string[]) => {
    const lessons = getSorted(category);
    const total = lessons.length;
    const completedSet = new Set(completedIds);
    const completed = lessons.filter((l) => completedSet.has(l.id)).length;
    const percentage = total > 0 ? Math.floor((completed / total) * 100) : 0;
    return { total, completed, percentage };
  };

  return {
    COURSE_CATALOG: mockCatalog,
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
    getModuleProgressStats,
    checkReachedMilestone: (
      category: string,
      previousCompletedIds: string[],
      updatedCompletedIds: string[]
    ) => {
      const before = getModuleProgressStats(category, previousCompletedIds);
      const after = getModuleProgressStats(category, updatedCompletedIds);
      if (after.total === 0 || after.completed <= before.completed) return null;
      for (const milestone of [100, 50, 25] as const) {
        if (before.percentage < milestone && after.percentage >= milestone) {
          return milestone;
        }
      }
      return null;
    },
  };
});

describe('Página LessonViewer (Módulos, Sequência, Temporizador, Feedback, Marcos e E-books)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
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

  const renderLessonViewer = (initialRoute = '/lesson/first-step-sumario') => {
    return render(
      <MemoryRouter initialEntries={[initialRoute]}>
        <Routes>
          <Route path="/lesson/:lessonId" element={<LessonViewer />} />
          <Route path="/study-materials" element={<div>Biblioteca de Aulas</div>} />
        </Routes>
      </MemoryRouter>
    );
  };

  const flushInitialLoad = async () => {
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
  };

  const advanceTimer60Seconds = () => {
    for (let i = 0; i < 60; i++) {
      act(() => {
        vi.advanceTimersByTime(1000);
      });
    }
  };

  // ==================== CAMINHOS TRISTES / BLOQUEIOS ====================

  it('deve exibir "Conteúdo não encontrado!" quando o lessonId da URL não existir', async () => {
    renderLessonViewer('/lesson/aula-inexistente-999');
    await flushInitialLoad();

    expect(screen.getByText('Conteúdo não encontrado!')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Voltar à Biblioteca/i }));
    expect(screen.getByText('Biblioteca de Aulas')).toBeInTheDocument();
  });

  it('deve redirecionar para a biblioteca ao tentar acessar aula sequencial bloqueada via URL', async () => {
    setupApiResponses({
      completedIds: [],
      unlockedEbookIds: [],
      maxUnlockedModuleLevel: 1,
    });

    renderLessonViewer('/lesson/first-step-01');
    await flushInitialLoad();

    expect(screen.getByText('Biblioteca de Aulas')).toBeInTheDocument();
  });

  it('deve redirecionar para a biblioteca ao tentar acessar via URL uma aula de módulo futuro bloqueado', async () => {
    setupApiResponses({
      completedIds: ['first-step-sumario', 'first-step-01', 'first-step-02', 'first-step-03'],
      unlockedEbookIds: [],
      maxUnlockedModuleLevel: 1, // Aluno concluiu Módulo 1, mas professor ainda não liberou Módulo 2
    });

    renderLessonViewer('/lesson/basic02-sumario');
    await flushInitialLoad();

    expect(screen.getByText('Biblioteca de Aulas')).toBeInTheDocument();
  });

  it('deve exibir aviso de E-book Bloqueado com botão do WhatsApp ao tentar acessar E-book não liberado via URL', async () => {
    setupApiResponses({
      completedIds: [],
      unlockedEbookIds: [],
      maxUnlockedModuleLevel: 1,
    });

    renderLessonViewer('/lesson/CELPIP%20Canada%20-%20Writing');
    await flushInitialLoad();

    expect(screen.getByText('E-book Bloqueado')).toBeInTheDocument();
    expect(screen.getByText('CELPIP Canada - Writing')).toBeInTheDocument();

    const whatsappLink = screen.getByRole('link', {
      name: /Comprar Material pelo WhatsApp/i,
    });
    expect(whatsappLink).toHaveAttribute(
      'href',
      expect.stringContaining('https://wa.me/5561998246030')
    );

    fireEvent.click(screen.getByRole('button', { name: /Voltar para a Biblioteca/i }));
    expect(screen.getByText('Biblioteca de Aulas')).toBeInTheDocument();
  });

  it('deve exibir alerta de erro e não concluir a aula nem abrir modal de conquista se a API falhar', async () => {
    setupApiResponses({
      completedIds: [],
      unlockedEbookIds: [],
      maxUnlockedModuleLevel: 1,
    });
    vi.mocked(api.post).mockRejectedValue(new Error('Erro de rede'));

    renderLessonViewer('/lesson/first-step-sumario');
    await flushInitialLoad();

    advanceTimer60Seconds();

    const feedbackInput = screen.getByLabelText(/Feedback do Conteúdo/i);
    fireEvent.change(feedbackInput, {
      target: { value: 'Feedback válido com mais de vinte caracteres para o teste.' },
    });

    const completeButton = screen.getByRole('button', { name: /Marcar como Concluído/i });
    fireEvent.click(completeButton);

    vi.useRealTimers();

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Não foi possível guardar/i);
    });

    expect(screen.queryByText('Concluído!')).not.toBeInTheDocument();
    expect(screen.queryByText('25% Concluído!')).not.toBeInTheDocument();
  });

  // ==================== CAMINHOS FELIZES ====================

  it('deve exigir 60s e feedback mínimo de 20 caracteres, concluir a aula e abrir modal de 25% do módulo', async () => {
    setupApiResponses({
      completedIds: [], // 0/4 concluídas -> concluir a 1ª atinge exatamente 25%
      unlockedEbookIds: [],
      maxUnlockedModuleLevel: 1,
    });
    vi.mocked(api.post).mockResolvedValue({ status: 200 });

    renderLessonViewer('/lesson/first-step-sumario');
    await flushInitialLoad();

    const timerButton = screen.getByRole('button', { name: /Disponível em/i });
    expect(timerButton).toBeDisabled();

    advanceTimer60Seconds();

    const feedbackInput = screen.getByLabelText(/Feedback do Conteúdo/i);
    fireEvent.change(feedbackInput, { target: { value: 'Aula muito boa!' } });

    const pendingFeedbackButton = screen.getByRole('button', { name: /Preencha o feedback/i });
    expect(pendingFeedbackButton).toBeDisabled();

    const validFeedback = 'Excelente introdução ao módulo, explicação bem objetiva!';
    fireEvent.change(feedbackInput, { target: { value: validFeedback } });

    const completeButton = screen.getByRole('button', { name: /Marcar como Concluído/i });
    expect(completeButton).not.toBeDisabled();

    fireEvent.click(completeButton);

    expect(api.post).toHaveBeenCalledWith('/Lesson/catalog/first-step-sumario/complete', {
      feedback: validFeedback,
    });

    vi.useRealTimers();

    // Deve exibir a janela de celebração de 25%
    await waitFor(() => {
      expect(screen.getByText('25% Concluído!')).toBeInTheDocument();
      expect(screen.getByText('Ótimo começo!')).toBeInTheDocument();
      expect(screen.getByText('Módulo 1: First Step (1/4 aulas)')).toBeInTheDocument();
    });

    // Fecha o modal de conquista e valida os botões de conclusão e próximo conteúdo
    fireEvent.click(screen.getByRole('button', { name: /Continuar Estudos/i }));

    await waitFor(() => {
      expect(screen.queryByText('25% Concluído!')).not.toBeInTheDocument();
      expect(screen.getByText('Concluído!')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Próximo Conteúdo/i })).toBeInTheDocument();
    });
  });

  it('deve exibir modal de celebração de 50% ao concluir a metade do módulo', async () => {
    setupApiResponses({
      completedIds: ['first-step-sumario'], // 1/4 (25%) -> concluir a 2ª atinge 50%
      unlockedEbookIds: [],
      maxUnlockedModuleLevel: 1,
    });
    vi.mocked(api.post).mockResolvedValue({ status: 200 });

    renderLessonViewer('/lesson/first-step-01');
    await flushInitialLoad();

    advanceTimer60Seconds();

    fireEvent.change(screen.getByLabelText(/Feedback do Conteúdo/i), {
      target: { value: 'Aprendi bastante sobre o alfabeto e pronúncia básica!' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Marcar como Concluído/i }));

    vi.useRealTimers();

    await waitFor(() => {
      expect(screen.getByText('50% Concluído!')).toBeInTheDocument();
      expect(screen.getByText('Metade do caminho vencida!')).toBeInTheDocument();
      expect(screen.getByText('Módulo 1: First Step (2/4 aulas)')).toBeInTheDocument();
    });
  });

  it('deve exibir modal de celebração de 100% ao concluir a última aula do módulo', async () => {
    setupApiResponses({
      completedIds: ['first-step-sumario', 'first-step-01', 'first-step-02'], // 3/4 (75%) -> concluir a 4ª atinge 100%
      unlockedEbookIds: [],
      maxUnlockedModuleLevel: 1,
    });
    vi.mocked(api.post).mockResolvedValue({ status: 200 });

    renderLessonViewer('/lesson/first-step-03');
    await flushInitialLoad();

    advanceTimer60Seconds();

    fireEvent.change(screen.getByLabelText(/Feedback do Conteúdo/i), {
      target: { value: 'Concluindo o Módulo 1 com ótimo aproveitamento nas aulas!' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Marcar como Concluído/i }));

    vi.useRealTimers();

    await waitFor(() => {
      expect(screen.getByText('100% Concluído!')).toBeInTheDocument();
      expect(screen.getByText('Módulo Finalizado!')).toBeInTheDocument();
      expect(screen.getByText('Módulo 1: First Step (4/4 aulas)')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Continuar Estudos/i }));

    // Como é a última aula do módulo, exibe "Voltar à Biblioteca" em vez de "Próximo Conteúdo"
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /Próximo Conteúdo/i })).not.toBeInTheDocument();
      expect(screen.getAllByRole('button', { name: /Voltar à Biblioteca/i })).toHaveLength(2);
    });
  });

  it('deve permitir acesso direto via URL a aula de módulo futuro quando liberado pelo professor', async () => {
    setupApiResponses({
      completedIds: [],
      unlockedEbookIds: [],
      maxUnlockedModuleLevel: 2,
    });

    renderLessonViewer('/lesson/basic02-sumario');
    await flushInitialLoad();

    expect(screen.getByText('Sumário — Basic 02')).toBeInTheDocument();
    expect(screen.queryByText('Biblioteca de Aulas')).not.toBeInTheDocument();
  });

  it('deve abrir o visualizador de E-book quando autorizado pelo professor e permitir conclusão sem disparar modal de módulo', async () => {
    setupApiResponses({
      completedIds: [],
      unlockedEbookIds: ['CELPIP Canada - Writing'],
      maxUnlockedModuleLevel: 1,
    });
    vi.mocked(api.post).mockResolvedValue({ status: 200 });

    renderLessonViewer('/lesson/CELPIP%20Canada%20-%20Writing');
    await flushInitialLoad();

    expect(screen.getByText('Leitura do E-book')).toBeInTheDocument();
    expect(screen.getByText('CELPIP Canada - Writing')).toBeInTheDocument();
    expect(screen.queryByText('E-book Bloqueado')).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Feedback do Conteúdo/i)).not.toBeInTheDocument();
    expect(screen.getByTitle('CELPIP Canada - Writing')).toHaveAttribute(
      'src',
      'https://www.canva.com/design/example/view?embed'
    );

    fireEvent.click(screen.getByRole('button', { name: /Ampliar leitura do e-book/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Fechar leitura ampliada/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const completeButton = screen.getByRole('button', { name: /Marcar como Lido/i });
    expect(completeButton.disabled).toBe(false);
    fireEvent.click(completeButton);

    expect(api.post).toHaveBeenCalledWith(
      '/Lesson/catalog/CELPIP%20Canada%20-%20Writing/complete',
      { feedback: '' }
    );

    vi.useRealTimers();

    await waitFor(() => {
      expect(screen.getByText('Concluído!')).toBeInTheDocument();
      expect(screen.getAllByRole('button', { name: /Voltar à Biblioteca/i })).toHaveLength(2);
      expect(screen.queryByRole('button', { name: /Próximo Conteúdo/i })).not.toBeInTheDocument();
      expect(screen.queryByText(/Concluído!$/)).toBeInTheDocument();
    });
  });
});