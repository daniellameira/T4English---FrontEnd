import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SemesterReports } from '../pages/SemesterReports';
import { api } from '../api/client';

const mockUseAuth = vi.fn();

vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('../api/client', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

function renderReports() {
  return render(
    <MemoryRouter>
      <SemesterReports />
    </MemoryRouter>
  );
}

const samplePublishedReport = {
  id: 'rep-1',
  studentId: 'stu-1',
  studentName: 'Ana Clara',
  studentEmail: 'ana@email.com',
  semesterLabel: '2026.2',
  courseLevel: 'First Step',
  periodStart: '2026-07-01T00:00:00.000Z',
  periodEnd: '2026-12-15T00:00:00.000Z',
  homeworkAverage: 9.0,
  examsAverage: 9.5,
  oralParticipationGrade: 10.0,
  homeworkWeightPct: 30,
  examsWeightPct: 70,
  finalScore: 9.4,
  conceptLabel: 'Excelente' as const,
  completedLessonsCount: 15,
  totalLessonsCount: 16,
  onTimeRatePct: 95,
  speakingConcept: 'Excelente',
  listeningConcept: 'Muito Bom',
  readingConcept: 'Perfeito',
  writingConcept: 'Excelente',
  professorRemarks: 'Ótima evolução na pronúncia e participação em aula.',
  status: 'Published' as const,
  publishedAt: '2026-12-16T10:00:00.000Z',
};

describe('SemesterReports — Boletim Semestral', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  // =========================================================================
  // PROFESSOR — CAMINHO FELIZ
  // =========================================================================
  describe('Visão do Professor — Caminho Feliz', () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({
        user: { id: 'prof-1', name: 'Prof. Carlos', role: 'Professor' },
      });
    });

    it('deve listar boletins publicados e rascunhos e filtrar por busca', async () => {
      vi.mocked(api.get)
        .mockResolvedValueOnce({
          data: [
            samplePublishedReport,
            {
              ...samplePublishedReport,
              id: 'rep-2',
              studentId: 'stu-2',
              studentName: 'Bruno Lima',
              semesterLabel: '2026.1',
              finalScore: 8.4,
              conceptLabel: 'Muito Bom',
              status: 'Draft',
            },
          ],
        })
        .mockResolvedValueOnce({
          data: [
            { id: 'stu-1', name: 'Ana Clara', email: 'ana@email.com' },
            { id: 'stu-2', name: 'Bruno Lima', email: 'bruno@email.com' },
          ],
        });

      renderReports();

      expect(await screen.findByText('Ana Clara')).toBeInTheDocument();
      expect(screen.getByText('Bruno Lima')).toBeInTheDocument();
      expect(screen.getByText('Publicado')).toBeInTheDocument();
      expect(screen.getByText('Rascunho')).toBeInTheDocument();

      fireEvent.change(
        screen.getByPlaceholderText(/Buscar por semestre \(ex: 2026\.2\), conceito ou aluno/i),
        { target: { value: 'Bruno' } }
      );

      expect(screen.queryByText('Ana Clara')).not.toBeInTheDocument();
      expect(screen.getByText('Bruno Lima')).toBeInTheDocument();
    });

    it('deve puxar notas automáticas do período, calcular conceito ao vivo e publicar boletim', async () => {
      vi.mocked(api.get)
        .mockResolvedValueOnce({ data: [] })
        .mockResolvedValueOnce({
          data: [{ id: 'stu-1', name: 'Ana Clara', email: 'ana@email.com' }],
        })
        .mockResolvedValueOnce({ data: [samplePublishedReport] })
        .mockResolvedValueOnce({
          data: [{ id: 'stu-1', name: 'Ana Clara', email: 'ana@email.com' }],
        });

      vi.mocked(api.post)
        .mockResolvedValueOnce({
          data: {
            homeworkAverage: 9.0,
            examsAverage: 9.5,
            completedLessonsCount: 15,
            totalLessonsCount: 16,
            onTimeRatePct: 95,
          },
        })
        .mockResolvedValueOnce({ data: samplePublishedReport });

      renderReports();

      fireEvent.click(await screen.findByRole('button', { name: /Gerar Boletim/i }));

      // Puxar notas automáticas do backend
      fireEvent.click(screen.getByRole('button', { name: /Puxar Notas/i }));

      await waitFor(() => {
        expect(api.post).toHaveBeenCalledWith('/SemesterReport/preview', {
          studentId: 'stu-1',
          periodStart: '2026-07-01',
          periodEnd: '2026-12-15',
          homeworkWeightPct: 30,
          examsWeightPct: 70,
          oralParticipationGrade: null,
          countMissingAsZero: false,
        });
      });

      // Verifica cálculo ao vivo: (9.5 * 0.7 + 9.0 * 0.3) = 9.35 -> 9.4 (Excelente)
      expect(await screen.findByText(/Conceito Previsto: Excelente/i)).toBeInTheDocument();
      expect(screen.getByText(/Nota Final: 9,4 \/ 10/i)).toBeInTheDocument();

      fireEvent.change(
        screen.getByPlaceholderText(/Descreva os pontos fortes do aluno no semestre/i),
        { target: { value: 'Ótima evolução na pronúncia e participação em aula.' } }
      );

      fireEvent.click(screen.getByRole('button', { name: /Publicar Boletim/i }));

      await waitFor(() => {
        expect(api.post).toHaveBeenCalledWith(
          '/SemesterReport',
          expect.objectContaining({
            studentId: 'stu-1',
            semesterLabel: '2026.2',
            homeworkAverage: 9.0,
            examsAverage: 9.5,
            completedLessonsCount: 15,
            totalLessonsCount: 16,
            onTimeRatePct: 95,
            publish: true,
          })
        );
      });

      expect(await screen.findByText(/Boletim publicado para o aluno!/i)).toBeInTheDocument();
    });

    it('deve salvar boletim como rascunho sem publicar para o aluno', async () => {
      vi.mocked(api.get)
        .mockResolvedValueOnce({ data: [] })
        .mockResolvedValueOnce({
          data: [{ id: 'stu-1', name: 'Ana Clara', email: 'ana@email.com' }],
        })
        .mockResolvedValueOnce({ data: [] })
        .mockResolvedValueOnce({
          data: [{ id: 'stu-1', name: 'Ana Clara', email: 'ana@email.com' }],
        });

      vi.mocked(api.post).mockResolvedValueOnce({ data: { id: 'rep-draft' } });

      renderReports();

      fireEvent.click(await screen.findByRole('button', { name: /Gerar Boletim/i }));
      fireEvent.change(screen.getByPlaceholderText('Ex: 8.5'), { target: { value: '8.0' } });
      fireEvent.change(screen.getByPlaceholderText('Ex: 9.0'), { target: { value: '8.0' } });

      fireEvent.click(screen.getByRole('button', { name: /Salvar Rascunho/i }));

      await waitFor(() => {
        expect(api.post).toHaveBeenCalledWith(
          '/SemesterReport',
          expect.objectContaining({
            publish: false,
          })
        );
      });

      expect(await screen.findByText(/Rascunho do boletim salvo!/i)).toBeInTheDocument();
    });

    it('deve excluir boletim existente após confirmação do professor', async () => {
      vi.spyOn(window, 'confirm').mockReturnValueOnce(true);

      vi.mocked(api.get)
        .mockResolvedValueOnce({ data: [samplePublishedReport] })
        .mockResolvedValueOnce({
          data: [{ id: 'stu-1', name: 'Ana Clara', email: 'ana@email.com' }],
        });
      vi.mocked(api.delete).mockResolvedValueOnce({ data: {} });

      renderReports();

      expect(await screen.findByText('Ana Clara')).toBeInTheDocument();

      fireEvent.click(screen.getByTitle('Excluir Boletim'));

      await waitFor(() => {
        expect(api.delete).toHaveBeenCalledWith('/SemesterReport/rep-1');
      });

      expect(await screen.findByText(/Boletim excluído com sucesso\./i)).toBeInTheDocument();
      expect(screen.queryByText('Ana Clara')).not.toBeInTheDocument();
    });
  });

  // =========================================================================
  // PROFESSOR — CAMINHO RUIM (FALHAS E VALIDAÇÕES)
  // =========================================================================
  describe('Visão do Professor — Caminho Ruim', () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({
        user: { id: 'prof-1', name: 'Prof. Carlos', role: 'PROFESSOR' },
      });
    });

    it('deve exibir erro no modal se não houver aluno selecionado ou semestre vazio', async () => {
      vi.mocked(api.get)
        .mockResolvedValueOnce({ data: [] })
        .mockResolvedValueOnce({ data: [] }); // Nenhum aluno cadastrado

      renderReports();

      fireEvent.click(await screen.findByRole('button', { name: /Gerar Boletim/i }));
      fireEvent.click(screen.getByRole('button', { name: /Publicar Boletim/i }));

      expect(await screen.findByText(/Selecione um aluno\./i)).toBeInTheDocument();
      expect(api.post).not.toHaveBeenCalled();
    });

    it('deve impedir salvar quando o identificador do semestre estiver em branco', async () => {
      vi.mocked(api.get)
        .mockResolvedValueOnce({ data: [] })
        .mockResolvedValueOnce({
          data: [{ id: 'stu-1', name: 'Ana Clara', email: 'ana@email.com' }],
        });

      renderReports();

      fireEvent.click(await screen.findByRole('button', { name: /Gerar Boletim/i }));
      fireEvent.change(screen.getByPlaceholderText('Ex: 2026.2'), { target: { value: '   ' } });
      fireEvent.click(screen.getByRole('button', { name: /Salvar Rascunho/i }));

      expect(
        await screen.findByText(/Informe o identificador do semestre \(ex\.: 2026\.2\)\./i)
      ).toBeInTheDocument();
      expect(api.post).not.toHaveBeenCalled();
    });

    it('deve exibir alerta quando falhar o cálculo automático de prévia no backend', async () => {
      vi.mocked(api.get)
        .mockResolvedValueOnce({ data: [] })
        .mockResolvedValueOnce({
          data: [{ id: 'stu-1', name: 'Ana Clara', email: 'ana@email.com' }],
        });
      vi.mocked(api.post).mockRejectedValueOnce(new Error('Server Error'));

      renderReports();

      fireEvent.click(await screen.findByRole('button', { name: /Gerar Boletim/i }));
      fireEvent.click(screen.getByRole('button', { name: /Puxar Notas/i }));

      expect(
        await screen.findByText(/Não foi possível puxar os dados automáticos do período\./i)
      ).toBeInTheDocument();
    });
  });

  // =========================================================================
  // ALUNO — CAMINHO FELIZ
  // =========================================================================
  describe('Visão do Aluno — Caminho Feliz', () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({
        user: { id: 'stu-1', name: 'Ana Clara', role: 'Student' },
      });
    });

    it('deve exibir o boletim publicado sem ações de edição e abrir a folha de impressão PDF', async () => {
      const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});
      vi.mocked(api.get).mockResolvedValueOnce({ data: [samplePublishedReport] });

      renderReports();

      expect(await screen.findByText('Meu Boletim Semestral')).toBeInTheDocument();
      expect(screen.getByText('Excelente')).toBeInTheDocument();
      expect(screen.getByText('9,4/10')).toBeInTheDocument();

      // Aluno não deve ver controles administrativos do professor
      expect(screen.queryByRole('button', { name: /Gerar Boletim/i })).not.toBeInTheDocument();
      expect(screen.queryByTitle('Editar Boletim')).not.toBeInTheDocument();
      expect(screen.queryByTitle('Excluir Boletim')).not.toBeInTheDocument();

      // Abre modal visual A4
      fireEvent.click(screen.getByRole('button', { name: /Abrir Boletim \/ PDF/i }));

      expect(await screen.findByText(/T4 ENGLISH • RELATÓRIO DE DESEMPENHO/i)).toBeInTheDocument();
      expect(screen.getByText(/Desempenho por Habilidade/i)).toBeInTheDocument();
      expect(
        screen.getByText(/Ótima evolução na pronúncia e participação em aula\./i)
      ).toBeInTheDocument();

      // Dispara impressão A4
      fireEvent.click(screen.getByRole('button', { name: /Imprimir \/ Salvar PDF/i }));
      expect(printSpy).toHaveBeenCalledTimes(1);
    });
  });

  // =========================================================================
  // ALUNO — CAMINHO RUIM
  // =========================================================================
  describe('Visão do Aluno — Caminho Ruim', () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({
        user: { id: 'stu-1', name: 'Ana Clara', role: 'STUDENT' },
      });
    });

    it('deve exibir mensagem informativa quando ainda não houver boletim publicado', async () => {
      vi.mocked(api.get).mockResolvedValueOnce({ data: [] });

      renderReports();

      expect(
        await screen.findByText(
          /Seu boletim semestral aparecerá aqui assim que o professor concluir e publicar o fechamento\./i
        )
      ).toBeInTheDocument();
    });

    it('deve exibir banner de erro quando a API falhar ao carregar os boletins do aluno', async () => {
      vi.mocked(api.get).mockRejectedValueOnce(new Error('Network Error'));

      renderReports();

      expect(
        await screen.findByText(/Não foi possível carregar os boletins semestrais\./i)
      ).toBeInTheDocument();
    });
  });
});