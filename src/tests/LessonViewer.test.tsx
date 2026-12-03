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
      embedUrl: 'https://example.com/ebook',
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

describe('Página LessonViewer (Sequência, Temporizador, Feedback e E-books)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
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

  it('deve redirecionar para a biblioteca ao tentar acessar aula sequencial bloqueada via URL', async () => {
    setupApiResponses({ completedIds: [], unlockedEbookIds: [] });

    renderLessonViewer('/lesson/first-step-01');
    await flushInitialLoad();

    expect(screen.getByText('Biblioteca de Aulas')).toBeInTheDocument();
  });

  it('deve exibir aviso de E-book Bloqueado com botão do WhatsApp ao tentar acessar E-book não liberado via URL', async () => {
    setupApiResponses({ completedIds: [], unlockedEbookIds: [] });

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

 it('deve abrir o visualizador de E-book quando autorizado pelo professor e permitir conclusão', async () => {
    setupApiResponses({
      completedIds: [],
      unlockedEbookIds: ['CELPIP Canada - Writing'],
    });
    vi.mocked(api.post).mockResolvedValue({ status: 200 });

    renderLessonViewer('/lesson/CELPIP%20Canada%20-%20Writing');
    await flushInitialLoad();

    expect(screen.getByText('Leitura do E-book')).toBeInTheDocument();
    expect(screen.getByText('CELPIP Canada - Writing')).toBeInTheDocument();
    expect(screen.queryByText('E-book Bloqueado')).not.toBeInTheDocument();

    advanceTimer60Seconds();

    const feedbackInput = screen.getByLabelText(/Feedback do Conteúdo/i);
    fireEvent.change(feedbackInput, {
      target: { value: 'Excelente e-book com ótimos exemplos para prática de Writing!' },
    });

    const completeButton = screen.getByRole('button', { name: /Marcar como Concluído/i });
    expect(completeButton).not.toBeDisabled();
    fireEvent.click(completeButton);

    vi.useRealTimers();

    await waitFor(() => {
      expect(screen.getByText('Concluído!')).toBeInTheDocument();
      // E-book não possui próxima aula sequencial: mantém o botão do topo + o botão de ação no rodapé
      expect(screen.getAllByRole('button', { name: /Voltar à Biblioteca/i })).toHaveLength(2);
      expect(screen.queryByRole('button', { name: /Próximo Conteúdo/i })).not.toBeInTheDocument();
    });
  });

  it('deve exigir 60s e feedback mínimo de 20 caracteres antes de concluir e liberar Próximo Conteúdo', async () => {
    setupApiResponses({ completedIds: [], unlockedEbookIds: [] });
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

    expect(api.post).toHaveBeenCalledWith(
      '/Lesson/catalog/first-step-sumario/complete',
      { feedback: validFeedback }
    );

    vi.useRealTimers();

    await waitFor(() => {
      expect(screen.getByText('Concluído!')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Próximo Conteúdo/i })).toBeInTheDocument();
    });
  });

  it('deve exibir alerta de erro e não concluir a aula se a API falhar', async () => {
    setupApiResponses({ completedIds: [], unlockedEbookIds: [] });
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
  });
});