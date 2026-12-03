import { render, screen, waitFor, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Assignments } from '../pages/Assignments';
import { api } from '../api/client';
import { useAuth } from '../contexts/AuthContext';
import { prepareAssignmentAttachment } from '../utils/assignmentAttachment';

vi.mock('../api/client', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock('../contexts/AuthContext', () => ({
  useAuth: vi.fn(),
}));

vi.mock('../data/courseCatalog', () => ({
  COURSE_CATALOG: [
    {
      id: 'lesson-01',
      title: 'Lesson 01 — Greetings & Verb To Be',
      theme: 'Introductions',
      isSequential: true,
      order: 1,
    },
    {
      id: 'lesson-02',
      title: 'Lesson 02 — Daily Routines',
      theme: 'Simple Present',
      isSequential: true,
      order: 2,
    },
  ],
}));

vi.mock('../utils/assignmentAttachment', () => ({
  formatFileSize: vi.fn((bytes: number) => `${Math.round(bytes / 1024)} KB`),
  prepareAssignmentAttachment: vi.fn(async (file: File) => ({
    file,
    wasCompressed: false,
    originalSizeBytes: file.size,
    finalSizeBytes: file.size,
  })),
}));

const mockedApi = vi.mocked(api);
const mockedUseAuth = vi.mocked(useAuth);
const mockedPrepareAttachment = vi.mocked(prepareAssignmentAttachment);

const mockStudents = [
  { id: 'stu-1', name: 'Larissa Franco', email: 'larissa@email.com', isActive: true, subLevelId: 'sub-basic-1' },
  { id: 'stu-2', name: 'Rafael Silva', email: 'rafael@email.com', isActive: true, subLevelId: 'sub-inter-1' },
  { id: 'stu-inactive', name: 'João Inativo', email: 'joao@email.com', isActive: false, subLevelId: 'sub-basic-1' },
];

const mockLevels = [
  {
    id: 'lvl-basic',
    name: 'Basic',
    subLevels: [
      { id: 'sub-basic-1', name: 'Basic 1' },
      { id: 'sub-basic-2', name: 'Basic 2' },
    ],
  },
  {
    id: 'lvl-inter',
    name: 'Intermediate',
    subLevels: [{ id: 'sub-inter-1', name: 'Intermediate 1' }],
  },
];

function setProfessorAuth() {
  mockedUseAuth.mockReturnValue({
    user: {
      id: 'prof-1',
      name: 'Prof. Daniel',
      email: 'daniel@t4english.com',
      role: 'PROFESSOR',
    },
    token: 'fake-token',
    isAuthenticated: true,
    login: vi.fn(),
    logout: vi.fn(),
  } as unknown as ReturnType<typeof useAuth>);
}

function setStudentAuth(overrides?: { id?: string; subLevelId?: string | null }) {
  mockedUseAuth.mockReturnValue({
    user: {
      id: overrides?.id ?? 'stu-1',
      name: 'Larissa Franco',
      email: 'larissa@email.com',
      role: 'STUDENT',
      subLevelId: overrides?.subLevelId !== undefined ? overrides.subLevelId : 'sub-basic-1',
    },
    token: 'fake-token',
    isAuthenticated: true,
    login: vi.fn(),
    logout: vi.fn(),
  } as unknown as ReturnType<typeof useAuth>);
}

function renderAssignments() {
  return render(
    <MemoryRouter>
      <Assignments />
    </MemoryRouter>
  );
}

describe('Assignments Page — Cenários Completos', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.URL.createObjectURL = vi.fn(() => 'blob:http://localhost/fake-blob');
    window.URL.revokeObjectURL = vi.fn();
    window.open = vi.fn(() => ({} as Window));
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    vi.spyOn(window, 'alert').mockImplementation(() => {});
  });

  // =========================================================================
  // 1. VISÃO DO PROFESSOR: LISTAGEM, DESTINATÁRIOS, MATERIAIS E FILTROS
  // =========================================================================
  describe('Visão do Professor — Listagem e Badges', () => {
    it('exibe tarefas para todos, turma específica e aluno específico com contadores de visto', async () => {
      setProfessorAuth();

      mockedApi.get.mockImplementation(async (url: string) => {
        if (url === '/Assignment') {
          return {
            data: [
              {
                id: 'task-all',
                title: 'Homework Geral',
                instructions: 'Faça os exercícios 1 a 5.',
                dueDate: '2026-12-20T23:59:59Z',
                catalogLessonId: 'lesson-01',
                targetType: 'all',
                submissionsCount: 3,
                pendingGradingCount: 1,
              },
              {
                id: 'task-class',
                title: 'Homework Turma Basic 1',
                description: 'Leia o texto anexo e responda.',
                dueDate: '2026-12-22T23:59:59Z',
                catalogLessonId: 'lesson-01',
                subLevelId: 'sub-basic-1',
                professorAttachmentFileName: 'reading-basic1.docx',
                submissionsCount: 2,
                pendingGradingCount: 0,
              },
              {
                id: 'task-student',
                title: 'Reforço Individual',
                description: 'Pratique pronúncia dos verbos.',
                dueDate: '2026-12-25T23:59:59Z',
                catalogLessonId: 'lesson-02',
                studentId: 'stu-1',
                submissionsCount: 1,
                pendingGradingCount: 1,
              },
            ],
          };
        }
        if (url === '/Student') return { data: mockStudents };
        if (url === '/Level') return { data: mockLevels };
        return { data: [] };
      });

      renderAssignments();

      expect(await screen.findByText('Gerenciamento de Tarefas')).toBeInTheDocument();

      // Badges de destinatários
      expect(screen.getByText('Todos os alunos')).toBeInTheDocument();
      expect(screen.getByText('Turma: Basic - Basic 1')).toBeInTheDocument();
      expect(screen.getByText('Aluno: Larissa Franco')).toBeInTheDocument();

      // Instruções (lidas tanto de `instructions` quanto de `description`)
      expect(screen.getByText('Faça os exercícios 1 a 5.')).toBeInTheDocument();
      expect(screen.getByText('Leia o texto anexo e responda.')).toBeInTheDocument();

      // Material anexado pelo professor
      expect(screen.getByText('reading-basic1.docx')).toBeInTheDocument();

      // Contadores de entregas com e sem visto
      expect(screen.getByText('Entregas (3) • 1 sem visto')).toBeInTheDocument();
      expect(screen.getByText('Entregas (2)')).toBeInTheDocument();
      expect(screen.getByText('Entregas (1) • 1 sem visto')).toBeInTheDocument();
    });

    it('filtra tarefas por busca textual e por aula vinculada', async () => {
      const user = userEvent.setup();
      setProfessorAuth();

      mockedApi.get.mockImplementation(async (url: string) => {
        if (url === '/Assignment') {
          return {
            data: [
              {
                id: 't1',
                title: 'Verb To Be Practice',
                description: 'Completar frases',
                catalogLessonId: 'lesson-01',
                dueDate: '2026-12-20T23:59:59Z',
              },
              {
                id: 't2',
                title: 'Simple Present Routine',
                description: 'Escrever rotina diária',
                catalogLessonId: 'lesson-02',
                dueDate: '2026-12-21T23:59:59Z',
              },
            ],
          };
        }
        if (url === '/Student') return { data: mockStudents };
        if (url === '/Level') return { data: mockLevels };
        return { data: [] };
      });

      renderAssignments();
      await screen.findByText('Verb To Be Practice');

      // Filtro por texto
      const searchInput = screen.getByPlaceholderText(/buscar tarefa por título ou instrução/i);
      await user.type(searchInput, 'Simple Present');

      expect(screen.queryByText('Verb To Be Practice')).not.toBeInTheDocument();
      expect(screen.getByText('Simple Present Routine')).toBeInTheDocument();

      // Limpa busca e filtra por aula
      await user.clear(searchInput);
      const lessonSelect = screen.getByLabelText('Filtrar tarefas por aula');
      await user.selectOptions(lessonSelect, 'lesson-01');

      expect(screen.getByText('Verb To Be Practice')).toBeInTheDocument();
      expect(screen.queryByText('Simple Present Routine')).not.toBeInTheDocument();
    });
  });

  // =========================================================================
  // 2. VISÃO DO PROFESSOR: CRIAÇÃO, DESTINATÁRIOS E ANEXO DOCX/PDF
  // =========================================================================
  describe('Visão do Professor — Criação e Edição de Tarefas', () => {
    beforeEach(() => {
      setProfessorAuth();
      mockedApi.get.mockImplementation(async (url: string) => {
        if (url === '/Assignment') return { data: [] };
        if (url === '/Student') return { data: mockStudents };
        if (url === '/Level') return { data: mockLevels };
        return { data: [] };
      });
      mockedApi.post.mockResolvedValue({ data: { id: 'new-task-1' } });
    });

    it('cria tarefa para TODOS os alunos com anexo DOCX e instruções', async () => {
      const user = userEvent.setup();
      const { container } = renderAssignments();

      await user.click(await screen.findByRole('button', { name: /nova tarefa/i }));

      await user.type(
        screen.getByPlaceholderText(/Homework — Verb To Be/i),
        'Atividade Geral DOCX'
      );
      await user.type(
        screen.getByPlaceholderText(/Descreva o exercício/i),
        'Baixe o DOCX, preencha e envie em PDF.'
      );

      const docxFile = new File(['conteudo docx'], 'lista-exercicios.docx', {
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      });
      const fileInput = container.querySelector('#professor-material-file') as HTMLInputElement;
      await user.upload(fileInput, docxFile);

      expect(screen.getByText(/lista-exercicios\.docx/i)).toBeInTheDocument();

      const dateInput = container.querySelector('input[type="date"]') as HTMLInputElement;
      fireEvent.change(dateInput, { target: { value: '2026-12-15' } });

      await user.click(screen.getByRole('button', { name: /salvar tarefa/i }));

      await waitFor(() => {
        expect(mockedApi.post).toHaveBeenCalledTimes(1);
      });

      const [endpoint, formData] = mockedApi.post.mock.calls[0];
      expect(endpoint).toBe('/Assignment');
      expect(formData).toBeInstanceOf(FormData);

      const fd = formData as FormData;
      expect(fd.get('title')).toBe('Atividade Geral DOCX');
      expect(fd.get('description')).toBe('Baixe o DOCX, preencha e envie em PDF.');
      expect(fd.get('instructions')).toBe('Baixe o DOCX, preencha e envie em PDF.');
      expect(fd.get('targetType')).toBe('all');
      expect(fd.get('studentId')).toBeNull();
      expect(fd.get('subLevelId')).toBeNull();
      expect((fd.get('file') as File).name).toBe('lista-exercicios.docx');
    });

    it('cria tarefa direcionada a uma TURMA / NÍVEL específico com anexo PDF', async () => {
      const user = userEvent.setup();
      const { container } = renderAssignments();

      await user.click(await screen.findByRole('button', { name: /nova tarefa/i }));

      await user.type(
        screen.getByPlaceholderText(/Homework — Verb To Be/i),
        'Tarefa Exclusiva Basic 1'
      );

      // Seleciona "Turma / Nível"
      await user.click(screen.getByRole('button', { name: 'Turma / Nível' }));

      const subLevelSelect = screen.getByDisplayValue('Selecione a turma / nível...');
      await user.selectOptions(subLevelSelect, 'sub-basic-1');

      await user.type(
        screen.getByPlaceholderText(/Descreva o exercício/i),
        'Exercício focado na turma Basic 1.'
      );

      const pdfFile = new File(['%PDF-1.4'], 'guia-turma.pdf', { type: 'application/pdf' });
      const fileInput = container.querySelector('#professor-material-file') as HTMLInputElement;
      await user.upload(fileInput, pdfFile);

      const dateInput = container.querySelector('input[type="date"]') as HTMLInputElement;
      fireEvent.change(dateInput, { target: { value: '2026-12-18' } });

      await user.click(screen.getByRole('button', { name: /salvar tarefa/i }));

      await waitFor(() => {
        expect(mockedApi.post).toHaveBeenCalledTimes(1);
      });

      const fd = mockedApi.post.mock.calls[0][1] as FormData;
      expect(fd.get('targetType')).toBe('subLevel');
      expect(fd.get('subLevelId')).toBe('sub-basic-1');
      expect(fd.get('studentId')).toBeNull();
      expect((fd.get('file') as File).name).toBe('guia-turma.pdf');
    });

    it('cria tarefa direcionada a um ALUNO ESPECÍFICO e não lista alunos inativos', async () => {
      const user = userEvent.setup();
      const { container } = renderAssignments();

      await user.click(await screen.findByRole('button', { name: /nova tarefa/i }));

      await user.type(
        screen.getByPlaceholderText(/Homework — Verb To Be/i),
        'Reforço Personalizado Larissa'
      );

      // Seleciona "Aluno Específico"
      await user.click(screen.getByRole('button', { name: 'Aluno Específico' }));

      const studentSelect = screen.getByDisplayValue('Selecione o aluno...');
      // Aluno inativo não deve aparecer
      expect(within(studentSelect).queryByText(/João Inativo/i)).not.toBeInTheDocument();

      await user.selectOptions(studentSelect, 'stu-1');

      await user.type(
        screen.getByPlaceholderText(/Descreva o exercício/i),
        'Revisar irregular verbs.'
      );

      const dateInput = container.querySelector('input[type="date"]') as HTMLInputElement;
      fireEvent.change(dateInput, { target: { value: '2026-12-19' } });

      await user.click(screen.getByRole('button', { name: /salvar tarefa/i }));

      await waitFor(() => {
        expect(mockedApi.post).toHaveBeenCalledTimes(1);
      });

      const fd = mockedApi.post.mock.calls[0][1] as FormData;
      expect(fd.get('targetType')).toBe('student');
      expect(fd.get('studentId')).toBe('stu-1');
      expect(fd.get('subLevelId')).toBeNull();
    });

    it('bloqueia arquivos inválidos (ex: imagem ou > 10MB) no anexo do professor', async () => {
      const user = userEvent.setup();
      const { container } = renderAssignments();

      await user.click(await screen.findByRole('button', { name: /nova tarefa/i }));

      const fileInput = container.querySelector('#professor-material-file') as HTMLInputElement;

      // 1. Extensão não permitida (.png)
      const invalidImage = new File(['img'], 'foto.png', { type: 'image/png' });
      fireEvent.change(fileInput, { target: { files: [invalidImage] } });

      expect(
        await screen.findByText(/Formato inválido\. Selecione apenas arquivos DOCX, DOC ou PDF\./i)
      ).toBeInTheDocument();

      // 2. Arquivo maior que 10 MB
      const oversizedPdf = new File(['x'], 'gigante.pdf', { type: 'application/pdf' });
      Object.defineProperty(oversizedPdf, 'size', { value: 11 * 1024 * 1024 });
      fireEvent.change(fileInput, { target: { files: [oversizedPdf] } });

      expect(
        await screen.findByText(/O arquivo excede o tamanho máximo permitido de 10 MB\./i)
      ).toBeInTheDocument();
    });

    it('permite editar tarefa existente, remover anexo do professor e excluir tarefa', async () => {
      const user = userEvent.setup();

      mockedApi.get.mockImplementation(async (url: string) => {
        if (url === '/Assignment') {
          return {
            data: [
              {
                id: 'task-edit-1',
                title: 'Tarefa Original',
                description: 'Instrução original',
                dueDate: '2026-12-20T23:59:59Z',
                catalogLessonId: 'lesson-01',
                studentId: 'stu-1',
                professorAttachmentFileName: 'apostila-antiga.pdf',
                submissionsCount: 0,
                pendingGradingCount: 0,
              },
            ],
          };
        }
        if (url === '/Student') return { data: mockStudents };
        if (url === '/Level') return { data: mockLevels };
        return { data: [] };
      });
      mockedApi.put.mockResolvedValue({ data: {} });
      mockedApi.delete.mockResolvedValue({ data: {} });

      renderAssignments();

      expect(await screen.findByText('Tarefa Original')).toBeInTheDocument();

      // Abre edição
      await user.click(screen.getByTitle('Editar Tarefa'));
      expect(screen.getByText(/Arquivo atual: apostila-antiga\.pdf/i)).toBeInTheDocument();

      // Remove arquivo anexado e altera título
      await user.click(screen.getByRole('button', { name: /remover arquivo anexado/i }));
      const titleInput = screen.getByDisplayValue('Tarefa Original');
      await user.clear(titleInput);
      await user.type(titleInput, 'Tarefa Editada');

      await user.click(screen.getByRole('button', { name: /salvar tarefa/i }));

      await waitFor(() => {
        expect(mockedApi.put).toHaveBeenCalledTimes(1);
      });

      const [putUrl, putData] = mockedApi.put.mock.calls[0];
      expect(putUrl).toBe('/Assignment/task-edit-1');
      expect((putData as FormData).get('title')).toBe('Tarefa Editada');
      expect((putData as FormData).get('removeAttachment')).toBe('true');

      // Exclui tarefa
      await user.click(screen.getByTitle('Excluir Tarefa'));
      await waitFor(() => {
        expect(mockedApi.delete).toHaveBeenCalledWith('/Assignment/task-edit-1');
      });
    });
  });

  // =========================================================================
  // 3. VISÃO DO PROFESSOR: ENTREGAS COM VISTO E SEM VISTO (SEM NOTA)
  // =========================================================================
  describe('Visão do Professor — Sistema de Visto (Sem Nota)', () => {
    it('lista entregas com visto e sem visto, oculta campos de nota e registra visto', async () => {
      const user = userEvent.setup();
      setProfessorAuth();

      mockedApi.get.mockImplementation(async (url: string) => {
        if (url === '/Assignment') {
          return {
            data: [
              {
                id: 'task-visto-1',
                title: 'Writing Task 01',
                description: 'Escreva um parágrafo sobre sua rotina.',
                dueDate: '2026-12-20T23:59:59Z',
                catalogLessonId: 'lesson-01',
                submissionsCount: 2,
                pendingGradingCount: 1,
              },
            ],
          };
        }
        if (url === '/Student') return { data: mockStudents };
        if (url === '/Level') return { data: mockLevels };
        if (url === '/Assignment/task-visto-1/submissions') {
          return {
            data: [
              {
                id: 'sub-pending',
                studentId: 'stu-1',
                studentName: 'Larissa Franco',
                studentEmail: 'larissa@email.com',
                answerText: 'I wake up at 7 AM every day.',
                attachmentFileName: 'redacao-larissa.pdf',
                isSeen: false,
                professorFeedback: null,
              },
              {
                id: 'sub-seen',
                studentId: 'stu-2',
                studentName: 'Rafael Silva',
                studentEmail: 'rafael@email.com',
                answerText: 'I work from home.',
                attachmentFileName: null,
                isSeen: true,
                professorFeedback: 'Excelente estrutura!',
              },
            ],
          };
        }
        if (url === '/Assignment/submissions/sub-pending/file') {
          return { data: new Blob(['pdf-content'], { type: 'application/pdf' }) };
        }
        return { data: [] };
      });

      mockedApi.post.mockResolvedValue({ data: {} });

      renderAssignments();

      await user.click(await screen.findByRole('button', { name: /Entregas \(2\) • 1 sem visto/i }));

      expect(await screen.findByText('Entregas — Writing Task 01')).toBeInTheDocument();

      // Garante que NÃO existe nenhum input numérico de nota (0-10)
      expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument();
      expect(screen.queryByPlaceholderText(/nota/i)).not.toBeInTheDocument();

      // Verifica status "Aguardando Visto" (Larissa) e "Visto ✓" (Rafael)
      expect(screen.getByText('Aguardando Visto')).toBeInTheDocument();
      expect(screen.getByText('Visto ✓')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Dar Visto/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Atualizar Visto/i })).toBeInTheDocument();

      // Abre anexo enviado pelo aluno
      await user.click(
        screen.getByRole('button', { name: /Visualizar \/ Baixar: redacao-larissa\.pdf/i })
      );
      await waitFor(() => {
        expect(mockedApi.get).toHaveBeenCalledWith(
          '/Assignment/submissions/sub-pending/file',
          { responseType: 'blob' }
        );
      });

      // Preenche observação opcional e clica em "Dar Visto" para Larissa
      const feedbackInput = screen.getByLabelText('Observação para Larissa Franco');
      await user.type(feedbackInput, 'Muito bem, visto conferido!');
      await user.click(screen.getByRole('button', { name: /Dar Visto/i }));

      await waitFor(() => {
        expect(mockedApi.post).toHaveBeenCalledWith(
          '/Assignment/submissions/sub-pending/grade',
          {
            isSeen: true,
            seen: true,
            grade: 10,
            professorFeedback: 'Muito bem, visto conferido!',
          }
        );
      });

      expect(await screen.findByText('Visto registrado com sucesso!')).toBeInTheDocument();
      expect(screen.queryByText('Aguardando Visto')).not.toBeInTheDocument();
    });

    it('exibe mensagem informativa quando nenhum aluno entregou a tarefa', async () => {
      const user = userEvent.setup();
      setProfessorAuth();

      mockedApi.get.mockImplementation(async (url: string) => {
        if (url === '/Assignment') {
          return {
            data: [
              {
                id: 'task-empty',
                title: 'Tarefa Sem Entregas',
                description: 'Aguardando envios.',
                dueDate: '2026-12-20T23:59:59Z',
                catalogLessonId: 'lesson-01',
                submissionsCount: 0,
                pendingGradingCount: 0,
              },
            ],
          };
        }
        if (url === '/Student') return { data: [] };
        if (url === '/Level') return { data: [] };
        if (url === '/Assignment/task-empty/submissions') return { data: [] };
        return { data: [] };
      });

      renderAssignments();

      await user.click(await screen.findByRole('button', { name: /Entregas \(0\)/i }));
      expect(await screen.findByText('Nenhum aluno enviou esta tarefa ainda.')).toBeInTheDocument();
    });
  });

  // =========================================================================
  // 4. VISÃO DO ALUNO: SEGMENTAÇÃO DE PÚBLICO, INSTRUÇÕES, DOWNLOAD E ENVIO
  // =========================================================================
  describe('Visão do Aluno — Segmentação, Instruções, Download e Entrega', () => {
    it('exibe apenas tarefas de todos, da turma do aluno ou individuais do aluno', async () => {
      setStudentAuth({ id: 'stu-1', subLevelId: 'sub-basic-1' });

      mockedApi.get.mockResolvedValue({
        data: [
          {
            id: 't-all',
            title: 'Tarefa Para Todos',
            instructions: 'Instrução geral visível para todos.',
            status: 'Pending',
            catalogLessonId: 'lesson-01',
          },
          {
            id: 't-my-class',
            title: 'Tarefa Minha Turma Basic 1',
            description: 'Instrução exclusiva da Basic 1.',
            subLevelId: 'sub-basic-1',
            status: 'Pending',
            catalogLessonId: 'lesson-01',
          },
          {
            id: 't-other-class',
            title: 'Tarefa Outra Turma Intermediate',
            description: 'Não deve aparecer para Basic 1.',
            subLevelId: 'sub-inter-1',
            status: 'Pending',
            catalogLessonId: 'lesson-02',
          },
          {
            id: 't-my-individual',
            title: 'Tarefa Individual Larissa',
            description: 'Instrução individual da Larissa.',
            studentId: 'stu-1',
            status: 'Submitted',
            answerText: 'Minha resposta enviada.',
            catalogLessonId: 'lesson-01',
          },
          {
            id: 't-other-student',
            title: 'Tarefa Individual Outro Aluno',
            description: 'Não deve aparecer para Larissa.',
            studentId: 'stu-2',
            status: 'Pending',
            catalogLessonId: 'lesson-01',
          },
        ],
      });

      renderAssignments();

      expect(await screen.findByText('Minhas Tarefas')).toBeInTheDocument();

      // Visíveis
      expect(screen.getByText('Tarefa Para Todos')).toBeInTheDocument();
      expect(screen.getByText('Tarefa Minha Turma Basic 1')).toBeInTheDocument();
      expect(screen.getByText('Tarefa Individual Larissa')).toBeInTheDocument();

      // Ocultas (outra turma / outro aluno)
      expect(screen.queryByText('Tarefa Outra Turma Intermediate')).not.toBeInTheDocument();
      expect(screen.queryByText('Tarefa Individual Outro Aluno')).not.toBeInTheDocument();

      // Instruções renderizadas nos cards
      expect(screen.getByText('Instrução geral visível para todos.')).toBeInTheDocument();
      expect(screen.getByText('Instrução exclusiva da Basic 1.')).toBeInTheDocument();
      expect(screen.getByText('Instrução individual da Larissa.')).toBeInTheDocument();
    });

    it('filtra abas do aluno (Pendentes, Entregues sem visto, Com Visto) e exibe observação do professor', async () => {
      const user = userEvent.setup();
      setStudentAuth();

      mockedApi.get.mockResolvedValue({
        data: [
          {
            id: 't-pend',
            title: 'Atividade Pendente',
            description: 'Resolver até sexta.',
            status: 'Pending',
            catalogLessonId: 'lesson-01',
          },
          {
            id: 't-sub',
            title: 'Atividade Entregue Sem Visto',
            description: 'Enviada aguardando professor.',
            status: 'Submitted',
            answerText: 'Resposta enviada.',
            catalogLessonId: 'lesson-01',
          },
          {
            id: 't-seen',
            title: 'Atividade Já Vistada',
            description: 'Conferida pelo professor.',
            status: 'Seen',
            isSeen: true,
            answerText: 'Resposta final.',
            professorFeedback: 'Ótimo trabalho, visto dado!',
            catalogLessonId: 'lesson-02',
          },
        ],
      });

      renderAssignments();

      await screen.findByText('Atividade Pendente');

      // Verifica badges
      expect(screen.getByText('Pendente')).toBeInTheDocument();
      expect(screen.getByText('Aguardando Visto')).toBeInTheDocument();
      expect(screen.getByText('Visto ✓')).toBeInTheDocument();
      expect(screen.getByText(/Ótimo trabalho, visto dado!/i)).toBeInTheDocument();

      // Aba Pendentes
      await user.click(screen.getByRole('button', { name: 'Pendentes (1)' }));
      expect(screen.getByText('Atividade Pendente')).toBeInTheDocument();
      expect(screen.queryByText('Atividade Entregue Sem Visto')).not.toBeInTheDocument();
      expect(screen.queryByText('Atividade Já Vistada')).not.toBeInTheDocument();

      // Aba Entregues (sem visto)
      await user.click(screen.getByRole('button', { name: 'Entregues (1)' }));
      expect(screen.getByText('Atividade Entregue Sem Visto')).toBeInTheDocument();
      expect(screen.queryByText('Atividade Pendente')).not.toBeInTheDocument();

      // Aba Com Visto
      await user.click(screen.getByRole('button', { name: 'Com Visto (1)' }));
      expect(screen.getByText('Atividade Já Vistada')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Reenviar \/ Atualizar/i })).toBeInTheDocument();
    });

    it('permite baixar DOCX/PDF do professor, exibe instruções no modal e envia resposta do aluno', async () => {
      const user = userEvent.setup();
      setStudentAuth();

      mockedApi.get.mockImplementation(async (url: string) => {
        if (url === '/Assignment') {
          return {
            data: [
              {
                id: 't-download-1',
                title: 'Exercício com Apostila DOCX',
                instructions: '1. Baixe o arquivo.\n2. Complete os exercícios.\n3. Envie aqui.',
                professorAttachmentFileName: 'worksheet-lesson01.docx',
                status: 'Pending',
                catalogLessonId: 'lesson-01',
                dueDate: '2026-12-30T23:59:59Z',
              },
            ],
          };
        }
        if (url === '/Assignment/t-download-1/file') {
          return {
            data: new Blob(['docx-binary'], {
              type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            }),
          };
        }
        return { data: [] };
      });

      mockedApi.post.mockResolvedValue({ data: {} });

      const { container } = renderAssignments();

      // Download direto pelo card
      const cardDownloadBtn = await screen.findByRole('button', {
        name: /worksheet-lesson01\.docx/i,
      });
      await user.click(cardDownloadBtn);

      await waitFor(() => {
        expect(mockedApi.get).toHaveBeenCalledWith('/Assignment/t-download-1/file', {
          responseType: 'blob',
        });
      });

      // Abre modal de resposta
      await user.click(screen.getByRole('button', { name: /Responder Tarefa/i }));

      // Confirma que instruções e botão de download aparecem dentro do modal
      expect(
        screen.getByRole('button', { name: /Baixar material: worksheet-lesson01\.docx/i })
      ).toBeInTheDocument();
      expect(screen.getAllByText(/1\. Baixe o arquivo\./i).length).toBeGreaterThanOrEqual(2);

      // Tenta enviar vazio -> exibe validação
      await user.click(screen.getByRole('button', { name: /Enviar Tarefa/i }));
      expect(
        await screen.findByText(/Escreva uma resposta ou anexe um arquivo PDF\/Foto antes de enviar\./i)
      ).toBeInTheDocument();

      // Preenche texto + anexa PDF da resolução
      await user.type(
        screen.getByLabelText(/Sua resposta ou link de apoio/i),
        'Segue minha atividade respondida em anexo.'
      );

      const studentPdf = new File(['%PDF'], 'minha-resolucao.pdf', { type: 'application/pdf' });
      const studentFileInput = container.querySelector(
        '#student-attachment-file'
      ) as HTMLInputElement;
      await user.upload(studentFileInput, studentPdf);

      await waitFor(() => {
        expect(mockedPrepareAttachment).toHaveBeenCalledWith(studentPdf);
      });

      await user.click(screen.getByRole('button', { name: /Enviar Tarefa/i }));

      await waitFor(() => {
        expect(mockedApi.post).toHaveBeenCalledTimes(1);
      });

      const [submitUrl, submitFormData] = mockedApi.post.mock.calls[0];
      expect(submitUrl).toBe('/Assignment/t-download-1/submit');
      const fd = submitFormData as FormData;
      expect(fd.get('answerText')).toBe('Segue minha atividade respondida em anexo.');
      expect((fd.get('file') as File).name).toBe('minha-resolucao.pdf');

      expect(await screen.findByText('Tarefa enviada com sucesso!')).toBeInTheDocument();
    });
  });
});