import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { isAxiosError } from 'axios';
import {
  PlusCircle,
  CheckCircle,
  Calendar,
  Edit3,
  Trash2,
  X,
  Upload,
  FileText,
  Clock,
  AlertCircle,
  Send,
  Users,
  User,
  BookOpen,
  ExternalLink,
  Search,
  Download,
  Eye,
  Paperclip,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../contexts/AuthContext';
import { COURSE_CATALOG } from '../data/courseCatalog';
import {
  formatFileSize,
  prepareAssignmentAttachment,
} from '../utils/assignmentAttachment';

type SubmissionStatus = 'Pending' | 'Submitted' | 'Seen';
type StudentTabFilter = 'all' | 'pending' | 'submitted' | 'seen';
type TargetAudienceType = 'all' | 'subLevel' | 'student';

interface AssignmentItem {
  id: string;
  title: string;
  description: string;
  dueDate: string | null;
  type?: string;
  catalogLessonId: string | null;
  lessonId: string | null;
  // Anexo enviado pelo professor (DOCX/PDF para download do aluno)
  professorAttachmentFileName: string | null;
  professorAttachmentUrl: string | null;
  // Destinatário (Todos, Turma/Nível ou Aluno específico)
  targetType: TargetAudienceType;
  targetStudentId: string | null;
  targetStudentName: string | null;
  targetSubLevelId: string | null;
  targetSubLevelName: string | null;
  // Dados da entrega do aluno logado
  submissionId: string | null;
  status: SubmissionStatus;
  answerText: string | null;
  attachmentFileName: string | null;
  submittedAt: string | null;
  isSeen: boolean;
  professorFeedback: string | null;
  // Contadores para o professor
  submissionsCount: number;
  pendingGradingCount: number;
}

interface StudentSubmissionItem {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  answerText: string | null;
  attachmentFileName: string | null;
  submittedAt: string | null;
  isSeen: boolean;
  professorFeedback: string | null;
}

interface StudentOption {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  subLevelId?: string | null;
}

interface LevelOption {
  id: string;
  name: string;
  subLevels?: LevelOption[];
}

interface ErrorPayload {
  message?: string;
}

const MAX_PROFESSOR_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_PROFESSOR_EXTENSIONS = ['.pdf', '.doc', '.docx'];

function getField(obj: Record<string, unknown>, keyName: string): unknown {
  const match = Object.keys(obj).find((k) => k.toLowerCase() === keyName.toLowerCase());
  return match === undefined ? undefined : obj[match];
}

function normalizeStatus(
  rawStatus: unknown,
  isCompleted: unknown,
  isSeen: boolean
): SubmissionStatus {
  if (isSeen) return 'Seen';
  if (typeof rawStatus === 'string') {
    const normalized = rawStatus.trim().toLowerCase();
    if (normalized === 'graded' || normalized === 'seen' || normalized === 'reviewed') {
      return 'Seen';
    }
    if (normalized === 'submitted') return 'Submitted';
    if (normalized === 'pending') return 'Pending';
  }
  if (isCompleted === true) return 'Submitted';
  return 'Pending';
}

function normalizeAssignment(value: unknown): AssignmentItem | null {
  if (typeof value !== 'object' || value === null) return null;
  const item = value as Record<string, unknown>;

  const id = getField(item, 'id');
  const title = getField(item, 'title');
  if (typeof id !== 'string' || typeof title !== 'string') return null;

  // Garante leitura independente do nome do campo retornado pela API (description ou instructions)
  const rawDescription =
    getField(item, 'description') ??
    getField(item, 'instructions') ??
    getField(item, 'instruction') ??
    getField(item, 'details');

  const dueDate = getField(item, 'dueDate');
  const rawType = getField(item, 'type');
  const catalogLessonId = getField(item, 'catalogLessonId');
  const lessonId = getField(item, 'lessonId');
  const submissionId = getField(item, 'submissionId');
  const rawStatus = getField(item, 'status');
  const isCompleted = getField(item, 'isCompleted');
  const answerText = getField(item, 'answerText');
  const submittedAt = getField(item, 'submittedAt');
  const rawGrade = getField(item, 'grade');
  const rawIsSeen = getField(item, 'isSeen') ?? getField(item, 'seen');
  const professorFeedback = getField(item, 'professorFeedback');
  const submissionsCount = getField(item, 'submissionsCount');
  const pendingGradingCount = getField(item, 'pendingGradingCount');

  // Anexo do professor (material de apoio DOCX/PDF)
  const profFileName =
    getField(item, 'professorAttachmentFileName') ??
    getField(item, 'materialFileName') ??
    getField(item, 'taskFileName') ??
    getField(item, 'attachmentUrlFileName');
  const profFileUrl =
    getField(item, 'professorAttachmentUrl') ??
    getField(item, 'materialUrl') ??
    getField(item, 'fileUrl');

  // Anexo enviado pelo aluno na entrega
  const studentFileName =
    getField(item, 'submissionAttachmentFileName') ??
    getField(item, 'studentAttachmentFileName') ??
    getField(item, 'attachmentFileName');

  // Destinatários (Aluno específico ou Turma/SubLevel)
  const rawStudentId = getField(item, 'studentId') ?? getField(item, 'targetStudentId');
  const rawStudentName = getField(item, 'studentName') ?? getField(item, 'targetStudentName');
  const rawSubLevelId = getField(item, 'subLevelId') ?? getField(item, 'targetSubLevelId');
  const rawSubLevelName = getField(item, 'subLevelName') ?? getField(item, 'targetSubLevelName');

  const targetStudentId =
    typeof rawStudentId === 'string' && rawStudentId.trim() ? rawStudentId.trim() : null;
  const targetSubLevelId =
    typeof rawSubLevelId === 'string' && rawSubLevelId.trim() ? rawSubLevelId.trim() : null;

  let targetType: TargetAudienceType = 'all';
  if (targetStudentId) {
    targetType = 'student';
  } else if (targetSubLevelId) {
    targetType = 'subLevel';
  }

  const normalizedStatusStr =
    typeof rawStatus === 'string' ? rawStatus.trim().toLowerCase() : '';
  const isSeen =
    rawIsSeen === true ||
    typeof rawGrade === 'number' ||
    normalizedStatusStr === 'graded' ||
    normalizedStatusStr === 'seen';

  return {
    id,
    title,
    description: typeof rawDescription === 'string' ? rawDescription : '',
    dueDate: typeof dueDate === 'string' ? dueDate : null,
    type: typeof rawType === 'string' && rawType.trim() ? rawType.trim() : 'Homework',
    catalogLessonId:
      typeof catalogLessonId === 'string' && catalogLessonId.trim() ? catalogLessonId : null,
    lessonId: typeof lessonId === 'string' && lessonId.trim() ? lessonId : null,
    professorAttachmentFileName:
      typeof profFileName === 'string' && profFileName.trim() ? profFileName : null,
    professorAttachmentUrl:
      typeof profFileUrl === 'string' && profFileUrl.trim() ? profFileUrl : null,
    targetType,
    targetStudentId,
    targetStudentName:
      typeof rawStudentName === 'string' && rawStudentName.trim() ? rawStudentName : null,
    targetSubLevelId,
    targetSubLevelName:
      typeof rawSubLevelName === 'string' && rawSubLevelName.trim() ? rawSubLevelName : null,
    submissionId: typeof submissionId === 'string' && submissionId.trim() ? submissionId : null,
    status: normalizeStatus(rawStatus, isCompleted, isSeen),
    answerText: typeof answerText === 'string' ? answerText : null,
    attachmentFileName:
      typeof studentFileName === 'string' && studentFileName.trim() ? studentFileName : null,
    submittedAt: typeof submittedAt === 'string' ? submittedAt : null,
    isSeen,
    professorFeedback: typeof professorFeedback === 'string' ? professorFeedback : null,
    submissionsCount: typeof submissionsCount === 'number' ? submissionsCount : 0,
    pendingGradingCount: typeof pendingGradingCount === 'number' ? pendingGradingCount : 0,
  };
}

function normalizeSubmission(value: unknown, index: number): StudentSubmissionItem | null {
  if (typeof value !== 'object' || value === null) return null;
  const item = value as Record<string, unknown>;

  const rawId = getField(item, 'id') ?? getField(item, 'submissionId');
  const studentId = getField(item, 'studentId');
  const studentName = getField(item, 'studentName');
  const studentEmail = getField(item, 'studentEmail');
  const answerText = getField(item, 'answerText');
  const attachmentFileName = getField(item, 'attachmentFileName');
  const submittedAt = getField(item, 'submittedAt');
  const rawGrade = getField(item, 'grade');
  const rawIsSeen = getField(item, 'isSeen') ?? getField(item, 'seen');
  const professorFeedback = getField(item, 'professorFeedback');

  if (typeof studentId !== 'string') return null;

  const isSeen = rawIsSeen === true || typeof rawGrade === 'number';

  return {
    id: typeof rawId === 'string' && rawId.trim() ? rawId : `sub-${studentId}-${index}`,
    studentId,
    studentName: typeof studentName === 'string' && studentName.trim() ? studentName : 'Aluno',
    studentEmail: typeof studentEmail === 'string' ? studentEmail : '',
    answerText: typeof answerText === 'string' ? answerText : null,
    attachmentFileName: typeof attachmentFileName === 'string' ? attachmentFileName : null,
    submittedAt: typeof submittedAt === 'string' ? submittedAt : null,
    isSeen,
    professorFeedback: typeof professorFeedback === 'string' ? professorFeedback : null,
  };
}

function formatDateBr(isoDate: string | null): string {
  if (!isoDate) return 'Sem prazo definido';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'Sem prazo definido';
  return date.toLocaleDateString('pt-BR');
}

function isOverdue(assignment: AssignmentItem): boolean {
  if (assignment.status !== 'Pending' || !assignment.dueDate) return false;
  const due = new Date(assignment.dueDate);
  if (Number.isNaN(due.getTime())) return false;
  return due.getTime() < Date.now();
}

export function Assignments() {
  const { user } = useAuth();
  const isProfessor = user?.role?.toUpperCase() === 'PROFESSOR';

  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [studentsList, setStudentsList] = useState<StudentOption[]>([]);
  const [subLevelsList, setSubLevelsList] = useState<LevelOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [bannerSuccess, setBannerSuccess] = useState('');

  // Filtros
  const [activeTab, setActiveTab] = useState<StudentTabFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [lessonFilter, setLessonFilter] = useState('all');

  // Modal Criar/Editar Tarefa (Professor)
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingLegacyLessonId, setEditingLegacyLessonId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [catalogLessonId, setCatalogLessonId] = useState('');
  const [targetType, setTargetType] = useState<TargetAudienceType>('all');
  const [targetStudentId, setTargetStudentId] = useState('');
  const [targetSubLevelId, setTargetSubLevelId] = useState('');
  const [professorMaterialFile, setProfessorMaterialFile] = useState<File | null>(null);
  const [existingMaterialName, setExistingMaterialName] = useState<string | null>(null);
  const [removeExistingMaterial, setRemoveExistingMaterial] = useState(false);
  const [formError, setFormError] = useState('');
  const [isSavingForm, setIsSavingForm] = useState(false);

  // Modal Responder Tarefa (Aluno)
  const [submittingAssignment, setSubmittingAssignment] = useState<AssignmentItem | null>(null);
  const [answerText, setAnswerText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [attachmentInfo, setAttachmentInfo] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [isSubmittingWork, setIsSubmittingWork] = useState(false);

  // Modal Ver Entregas e Dar Visto (Professor)
  const [gradingAssignment, setGradingAssignment] = useState<AssignmentItem | null>(null);
  const [submissions, setSubmissions] = useState<StudentSubmissionItem[]>([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);
  const [feedbackDrafts, setFeedbackDrafts] = useState<Record<string, string>>({});
  const [savingSeenId, setSavingSeenId] = useState<string | null>(null);
  const [gradingMessage, setGradingMessage] = useState('');

  // Estado de abertura/download de anexo
  const [openingFileId, setOpeningFileId] = useState<string | null>(null);

  const lessonsById = useMemo(
    () => new Map(COURSE_CATALOG.map((lesson) => [lesson.id, lesson])),
    []
  );

  const sequentialLessons = useMemo(
    () =>
      COURSE_CATALOG.filter((l) => l.isSequential).sort(
        (a, b) => (a.order ?? 0) - (b.order ?? 0)
      ),
    []
  );

  const studentsById = useMemo(
    () => new Map(studentsList.map((s) => [s.id, s])),
    [studentsList]
  );

  const subLevelsById = useMemo(
    () => new Map(subLevelsList.map((lvl) => [lvl.id, lvl])),
    [subLevelsList]
  );

  const loadAssignments = async () => {
    setLoadError('');
    try {
      const [assignmentsRes, studentsRes, levelsRes] = await Promise.all([
        api.get<unknown>('/Assignment'),
        isProfessor ? api.get<unknown>('/Student').catch(() => null) : Promise.resolve(null),
        isProfessor ? api.get<LevelOption[]>('/Level').catch(() => null) : Promise.resolve(null),
      ]);

      if (!Array.isArray(assignmentsRes.data)) {
        throw new Error('Formato de resposta inválido');
      }

      const normalized = assignmentsRes.data
        .map(normalizeAssignment)
        .filter(
          (item): item is AssignmentItem =>
            item !== null && (item.type ?? 'Homework').toLowerCase() !== 'exam'
        );
      setAssignments(normalized);

      if (studentsRes?.data && Array.isArray(studentsRes.data)) {
        const parsedStudents: StudentOption[] = [];
        for (const raw of studentsRes.data) {
          if (typeof raw === 'object' && raw !== null) {
            const obj = raw as Record<string, unknown>;
            const id = getField(obj, 'id');
            const name = getField(obj, 'name');
            const email = getField(obj, 'email');
            const isActive = getField(obj, 'isActive');
            const subLevelId = getField(obj, 'subLevelId');
            if (typeof id === 'string' && typeof name === 'string') {
              parsedStudents.push({
                id,
                name,
                email: typeof email === 'string' ? email : '',
                isActive: typeof isActive === 'boolean' ? isActive : true,
                subLevelId: typeof subLevelId === 'string' ? subLevelId : null,
              });
            }
          }
        }
        setStudentsList(parsedStudents.filter((s) => s.isActive));
      }

      if (levelsRes?.data && Array.isArray(levelsRes.data)) {
        const extracted: LevelOption[] = [];
        levelsRes.data.forEach((lvl) => {
          if (lvl.subLevels && Array.isArray(lvl.subLevels) && lvl.subLevels.length > 0) {
            lvl.subLevels.forEach((sub) => {
              extracted.push({ id: sub.id, name: `${lvl.name} - ${sub.name}` });
            });
          } else {
            extracted.push({ id: lvl.id, name: lvl.name });
          }
        });
        setSubLevelsList(extracted);
      }
    } catch (err) {
      console.error('Erro ao carregar tarefas:', err);
      setLoadError('Não foi possível carregar as tarefas no momento.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAssignments();
  }, [isProfessor]);

  // Filtro defensivo para o aluno caso o backend ainda retorne tarefas segmentadas
  const visibleAssignments = useMemo(() => {
    if (isProfessor) return assignments;

    const currentUserId = user?.id;
    const currentUserSubLevelId = (user as { subLevelId?: string | null } | null)?.subLevelId;

    return assignments.filter((item) => {
      if (item.targetType === 'student' && item.targetStudentId && currentUserId) {
        return item.targetStudentId === currentUserId;
      }
      if (item.targetType === 'subLevel' && item.targetSubLevelId && currentUserSubLevelId) {
        return item.targetSubLevelId === currentUserSubLevelId;
      }
      return true;
    });
  }, [assignments, isProfessor, user]);

  const counts = useMemo(() => {
    return {
      all: visibleAssignments.length,
      pending: visibleAssignments.filter((a) => a.status === 'Pending').length,
      submitted: visibleAssignments.filter((a) => a.status === 'Submitted').length,
      seen: visibleAssignments.filter((a) => a.status === 'Seen').length,
    };
  }, [visibleAssignments]);

  const filteredAssignments = useMemo(() => {
    const query = searchTerm.toLowerCase();

    return visibleAssignments.filter((item) => {
      if (!isProfessor) {
        if (activeTab === 'pending' && item.status !== 'Pending') return false;
        if (activeTab === 'submitted' && item.status !== 'Submitted') return false;
        if (activeTab === 'seen' && item.status !== 'Seen') return false;
      }

      if (lessonFilter !== 'all' && item.catalogLessonId !== lessonFilter) {
        return false;
      }

      const lessonTitle = item.catalogLessonId
        ? lessonsById.get(item.catalogLessonId)?.title ?? ''
        : '';

      return (
        item.title.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        lessonTitle.toLowerCase().includes(query)
      );
    });
  }, [visibleAssignments, isProfessor, activeTab, lessonFilter, searchTerm, lessonsById]);

  // Download do arquivo DOCX/PDF anexado pelo professor na tarefa
  const handleDownloadAssignmentMaterial = async (assignment: AssignmentItem) => {
    const downloadKey = `material-${assignment.id}`;
    setOpeningFileId(downloadKey);
    try {
      const response = await api.get<Blob>(`/Assignment/${assignment.id}/file`, {
        responseType: 'blob',
      });

      const blobUrl = window.URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = assignment.professorAttachmentFileName || `${assignment.title}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();

      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 60_000);
    } catch (err) {
      console.error('Erro ao baixar material da tarefa:', err);
      alert('Não foi possível baixar o arquivo da tarefa no momento.');
    } finally {
      setOpeningFileId(null);
    }
  };

  // Abertura do anexo enviado pelo aluno na entrega
  const handleOpenProtectedAttachment = async (submissionId: string, fileName: string | null) => {
    setOpeningFileId(submissionId);
    try {
      const response = await api.get<Blob>(`/Assignment/submissions/${submissionId}/file`, {
        responseType: 'blob',
      });

      const blobUrl = window.URL.createObjectURL(response.data);
      const opened = window.open(blobUrl, '_blank', 'noopener,noreferrer');

      if (!opened) {
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = fileName || 'anexo-tarefa';
        document.body.appendChild(link);
        link.click();
        link.remove();
      }

      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 60_000);
    } catch (err) {
      console.error('Erro ao abrir anexo:', err);
      alert('Não foi possível abrir o arquivo anexado.');
    } finally {
      setOpeningFileId(null);
    }
  };

  // --- AÇÕES DO PROFESSOR: CRIAR / EDITAR / EXCLUIR TAREFA ---
  const handleOpenCreateModal = () => {
    setEditingId(null);
    setEditingLegacyLessonId(null);
    setTitle('');
    setDescription('');
    setDueDate('');
    setCatalogLessonId(sequentialLessons[0]?.id ?? '');
    setTargetType('all');
    setTargetStudentId('');
    setTargetSubLevelId('');
    setProfessorMaterialFile(null);
    setExistingMaterialName(null);
    setRemoveExistingMaterial(false);
    setFormError('');
    setIsFormModalOpen(true);
  };

  const handleOpenEditModal = (assignment: AssignmentItem) => {
    setEditingId(assignment.id);
    setEditingLegacyLessonId(assignment.lessonId);
    setTitle(assignment.title);
    setDescription(assignment.description);
    setDueDate(assignment.dueDate ? assignment.dueDate.split('T')[0] : '');
    setCatalogLessonId(
      assignment.catalogLessonId ?? (assignment.lessonId ? '' : (sequentialLessons[0]?.id ?? ''))
    );
    setTargetType(assignment.targetType);
    setTargetStudentId(assignment.targetStudentId ?? '');
    setTargetSubLevelId(assignment.targetSubLevelId ?? '');
    setProfessorMaterialFile(null);
    setExistingMaterialName(assignment.professorAttachmentFileName);
    setRemoveExistingMaterial(false);
    setFormError('');
    setIsFormModalOpen(true);
  };

  const handleProfessorFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setFormError('');

    if (!file) {
      setProfessorMaterialFile(null);
      return;
    }

    const lowerName = file.name.toLowerCase();
    const hasValidExt = ALLOWED_PROFESSOR_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    if (!hasValidExt) {
      e.target.value = '';
      setProfessorMaterialFile(null);
      setFormError('Formato inválido. Selecione apenas arquivos DOCX, DOC ou PDF.');
      return;
    }

    if (file.size > MAX_PROFESSOR_FILE_BYTES) {
      e.target.value = '';
      setProfessorMaterialFile(null);
      setFormError('O arquivo excede o tamanho máximo permitido de 10 MB.');
      return;
    }

    setProfessorMaterialFile(file);
    setRemoveExistingMaterial(false);
  };

  const handleSaveAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setBannerSuccess('');

    const effectiveLessonId = catalogLessonId ? null : editingLegacyLessonId;
    if (!catalogLessonId && !effectiveLessonId) {
      setFormError('Selecione uma aula do catálogo para vincular esta tarefa.');
      return;
    }

    if (targetType === 'student' && !targetStudentId) {
      setFormError('Selecione o aluno específico para esta tarefa.');
      return;
    }

    if (targetType === 'subLevel' && !targetSubLevelId) {
      setFormError('Selecione a turma/nível para esta tarefa.');
      return;
    }

    setIsSavingForm(true);

    try {
      const cleanDescription = description.trim();
      const isoDueDate = new Date(`${dueDate}T23:59:59`).toISOString();

      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('description', cleanDescription);
      formData.append('instructions', cleanDescription);
      formData.append('dueDate', isoDueDate);
      if (catalogLessonId) {
        formData.append('catalogLessonId', catalogLessonId);
      }
      if (effectiveLessonId) {
        formData.append('lessonId', effectiveLessonId);
      }

      formData.append('targetType', targetType);
      if (targetType === 'student' && targetStudentId) {
        formData.append('studentId', targetStudentId);
      }
      if (targetType === 'subLevel' && targetSubLevelId) {
        formData.append('subLevelId', targetSubLevelId);
      }

      if (professorMaterialFile) {
        formData.append('file', professorMaterialFile);
      }
      if (removeExistingMaterial) {
        formData.append('removeAttachment', 'true');
      }

      if (editingId) {
        await api.put(`/Assignment/${editingId}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        setBannerSuccess('Tarefa atualizada com sucesso!');
      } else {
        await api.post('/Assignment', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        setBannerSuccess('Nova tarefa publicada com sucesso!');
      }

      setIsFormModalOpen(false);
      await loadAssignments();
    } catch (err) {
      const msg = isAxiosError<ErrorPayload>(err) ? err.response?.data?.message : undefined;
      setFormError(msg || 'Não foi possível salvar a tarefa.');
    } finally {
      setIsSavingForm(false);
    }
  };

  const handleDeleteAssignment = async (id: string) => {
    if (!window.confirm('Tem certeza que deseja excluir esta tarefa e suas entregas?')) return;

    try {
      await api.delete(`/Assignment/${id}`);
      setAssignments((prev) => prev.filter((item) => item.id !== id));
      setBannerSuccess('Tarefa excluída com sucesso.');
    } catch (err) {
      console.error('Erro ao excluir tarefa:', err);
      const msg = isAxiosError<ErrorPayload>(err)
        ? err.response?.data?.message ||
          (err.response?.status ? `Erro ${err.response.status} ao excluir a tarefa.` : undefined)
        : undefined;
      alert(msg || 'Não foi possível excluir a tarefa.');
    }
  };

  // --- AÇÕES DO ALUNO: RESPONDER / ENVIAR PDF OU FOTO ---
  const handleOpenSubmitModal = (assignment: AssignmentItem) => {
    setSubmittingAssignment(assignment);
    setAnswerText(assignment.answerText ?? '');
    setSelectedFile(null);
    setAttachmentInfo('');
    setSubmitError('');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setSubmitError('');
    setAttachmentInfo('');

    if (!file) {
      setSelectedFile(null);
      return;
    }

    try {
      const prepared = await prepareAssignmentAttachment(file);
      setSelectedFile(prepared.file);
      setAttachmentInfo(
        prepared.wasCompressed
          ? `Imagem otimizada automaticamente (${formatFileSize(prepared.originalSizeBytes)} → ${formatFileSize(prepared.finalSizeBytes)}).`
          : `Arquivo pronto: ${prepared.file.name} (${formatFileSize(prepared.finalSizeBytes)}).`
      );
    } catch (err) {
      setSelectedFile(null);
      e.target.value = '';
      setSubmitError(err instanceof Error ? err.message : 'Arquivo inválido.');
    }
  };

  const handleSubmitWork = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submittingAssignment) return;

    const trimmedAnswer = answerText.trim();
    const hasExistingAttachment = Boolean(submittingAssignment.attachmentFileName);

    if (!trimmedAnswer && !selectedFile && !hasExistingAttachment) {
      setSubmitError('Escreva uma resposta ou anexe um arquivo PDF/Foto antes de enviar.');
      return;
    }

    setSubmitError('');
    setIsSubmittingWork(true);

    try {
      const formData = new FormData();
      if (trimmedAnswer) {
        formData.append('answerText', trimmedAnswer);
      }
      if (selectedFile) {
        formData.append('file', selectedFile);
      }

      await api.post(`/Assignment/${submittingAssignment.id}/submit`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setSubmittingAssignment(null);
      setBannerSuccess('Tarefa enviada com sucesso!');
      await loadAssignments();
    } catch (err) {
      const msg = isAxiosError<ErrorPayload>(err) ? err.response?.data?.message : undefined;
      setSubmitError(msg || 'Não foi possível enviar a tarefa. Verifique o arquivo e tente novamente.');
    } finally {
      setIsSubmittingWork(false);
    }
  };

  // --- AÇÕES DO PROFESSOR: LISTAR ENTREGAS E DAR VISTO ---
  const handleOpenGradingModal = async (assignment: AssignmentItem) => {
    setGradingAssignment(assignment);
    setSubmissions([]);
    setGradingMessage('');
    setLoadingSubmissions(true);

    try {
      const res = await api.get<unknown>(`/Assignment/${assignment.id}/submissions`);
      const list = Array.isArray(res.data)
        ? res.data
            .map((item, idx) => normalizeSubmission(item, idx))
            .filter((item): item is StudentSubmissionItem => item !== null)
        : [];

      setSubmissions(list);

      const initialDrafts: Record<string, string> = {};
      for (const sub of list) {
        initialDrafts[sub.id] = sub.professorFeedback ?? '';
      }
      setFeedbackDrafts(initialDrafts);
    } catch (err) {
      console.error('Erro ao carregar entregas:', err);
      setGradingMessage('Não foi possível carregar as entregas dos alunos.');
    } finally {
      setLoadingSubmissions(false);
    }
  };

  const handleMarkAsSeen = async (submissionId: string) => {
    const feedbackText = (feedbackDrafts[submissionId] ?? '').trim() || null;

    setSavingSeenId(submissionId);
    setGradingMessage('');

    try {
      await api.post(`/Assignment/submissions/${submissionId}/grade`, {
        isSeen: true,
        seen: true,
        grade: 10,
        professorFeedback: feedbackText,
      });

      setSubmissions((prev) =>
        prev.map((sub) =>
          sub.id === submissionId
            ? {
                ...sub,
                isSeen: true,
                professorFeedback: feedbackText,
              }
            : sub
        )
      );
      setGradingMessage('Visto registrado com sucesso!');
      await loadAssignments();
    } catch (err) {
      const msg = isAxiosError<ErrorPayload>(err) ? err.response?.data?.message : undefined;
      setGradingMessage(msg || 'Erro ao registrar o visto na tarefa.');
    } finally {
      setSavingSeenId(null);
    }
  };

  const getTargetAudienceLabel = (assignment: AssignmentItem): string => {
    if (assignment.targetType === 'student') {
      const studentName =
        assignment.targetStudentName ??
        (assignment.targetStudentId ? studentsById.get(assignment.targetStudentId)?.name : null);
      return studentName ? `Aluno: ${studentName}` : 'Aluno específico';
    }
    if (assignment.targetType === 'subLevel') {
      const levelName =
        assignment.targetSubLevelName ??
        (assignment.targetSubLevelId ? subLevelsById.get(assignment.targetSubLevelId)?.name : null);
      return levelName ? `Turma: ${levelName}` : 'Turma específica';
    }
    return 'Todos os alunos';
  };

  if (loading) {
    return <div style={{ padding: '2rem', fontWeight: 'bold' }}>Carregando tarefas...</div>;
  }

  return (
    <div style={{ maxWidth: '1050px', margin: '0 auto', paddingBottom: '3rem' }}>
      {/* CABEÇALHO */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '1.5rem',
        }}
      >
        <div>
          <h1
            style={{
              fontSize: '2rem',
              color: 'var(--text-main)',
              marginBottom: '0.25rem',
              textTransform: 'uppercase',
            }}
          >
            {isProfessor ? 'Gerenciamento de Tarefas' : 'Minhas Tarefas'}
          </h1>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>
            {isProfessor
              ? 'Crie atividades por turma ou aluno, anexe materiais (DOCX/PDF) e dê visto nas entregas.'
              : 'Acompanhe as instruções do professor, baixe materiais de apoio e envie suas respostas.'}
          </p>
        </div>

        {isProfessor && (
          <button
            type="button"
            onClick={handleOpenCreateModal}
            style={{
              backgroundColor: 'var(--brand-red)',
              color: '#FFFFFF',
              border: '2px solid #181818',
              boxShadow: '3px 3px 0px #181818',
              borderRadius: '10px',
              padding: '0.75rem 1.25rem',
              fontWeight: 'bold',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              cursor: 'pointer',
              fontFamily: 'var(--font-subtitle)',
            }}
          >
            <PlusCircle size={18} />
            Nova Tarefa
          </button>
        )}
      </div>

      {bannerSuccess && (
        <div
          role="status"
          style={{
            marginBottom: '1.25rem',
            padding: '0.85rem 1rem',
            borderRadius: '10px',
            backgroundColor: '#DCFCE7',
            color: '#166534',
            border: '2px solid #166534',
            fontWeight: 700,
          }}
        >
          {bannerSuccess}
        </div>
      )}

      {loadError && (
        <div
          role="alert"
          style={{
            marginBottom: '1.25rem',
            padding: '0.85rem 1rem',
            borderRadius: '10px',
            backgroundColor: '#FEE2E2',
            color: '#DC2626',
            border: '2px solid #DC2626',
            fontWeight: 700,
          }}
        >
          {loadError}
        </div>
      )}

      {/* BARRA DE ABAS (ALUNO) + BUSCA E FILTRO POR AULA */}
      <div
        className="doodle-card"
        style={{
          backgroundColor: '#FDFBF7',
          border: '2.5px solid #181818',
          borderRadius: '14px',
          padding: '1.25rem',
          boxShadow: '4px 4px 0px #181818',
          marginBottom: '1.75rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
        }}
      >
        {!isProfessor && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
            {(
              [
                { key: 'all', label: `Todas (${counts.all})` },
                { key: 'pending', label: `Pendentes (${counts.pending})` },
                { key: 'submitted', label: `Entregues (${counts.submitted})` },
                { key: 'seen', label: `Com Visto (${counts.seen})` },
              ] as const
            ).map((tab) => {
              const isSelected = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  style={{
                    backgroundColor: isSelected ? '#181818' : '#FFFFFF',
                    color: isSelected ? '#FFFFFF' : '#181818',
                    border: '2px solid #181818',
                    borderRadius: '999px',
                    padding: '0.45rem 1rem',
                    fontWeight: 800,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    boxShadow: isSelected ? 'none' : '2px 2px 0px #181818',
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '0.85rem',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              backgroundColor: '#FFFFFF',
              border: '2px solid #181818',
              borderRadius: '10px',
              padding: '0.5rem 0.85rem',
            }}
          >
            <Search size={18} color="#555" style={{ marginRight: '0.5rem' }} />
            <input
              type="text"
              placeholder="Buscar tarefa por título ou instrução..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                border: 'none',
                outline: 'none',
                width: '100%',
                fontSize: '0.9rem',
                backgroundColor: 'transparent',
              }}
            />
          </div>

          <select
            aria-label="Filtrar tarefas por aula"
            value={lessonFilter}
            onChange={(e) => setLessonFilter(e.target.value)}
            style={{
              padding: '0.55rem 0.85rem',
              borderRadius: '10px',
              border: '2px solid #181818',
              backgroundColor: '#FFFFFF',
              fontSize: '0.9rem',
              fontWeight: 600,
              color: '#181818',
            }}
          >
            <option value="all">Todas as aulas vinculadas</option>
            {sequentialLessons.map((lesson) => (
              <option key={lesson.id} value={lesson.id}>
                {lesson.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* GRADE DE CARDS DE TAREFAS */}
      {filteredAssignments.length > 0 ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
            gap: '1.35rem',
          }}
        >
          {filteredAssignments.map((assignment) => {
            const linkedLesson = assignment.catalogLessonId
              ? lessonsById.get(assignment.catalogLessonId)
              : undefined;
            const overdue = !isProfessor && isOverdue(assignment);
            const materialDownloadKey = `material-${assignment.id}`;

            return (
              <div
                key={assignment.id}
                className="doodle-card"
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '2.5px solid #181818',
                  borderRadius: '14px',
                  padding: '1.35rem',
                  boxShadow: '4px 4px 0px #181818',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.85rem',
                }}
              >
                {/* Topo: Aula vinculada + Status/Destinatário */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.5rem',
                  }}
                >
                  {linkedLesson ? (
                    <Link
                      to={`/lesson/${encodeURIComponent(linkedLesson.id)}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        backgroundColor: '#F4EFE6',
                        color: '#181818',
                        border: '1.5px solid #181818',
                        borderRadius: '999px',
                        padding: '0.2rem 0.65rem',
                        fontSize: '0.75rem',
                        fontWeight: 800,
                        textDecoration: 'none',
                      }}
                    >
                      <BookOpen size={13} />
                      <span>{linkedLesson.title}</span>
                    </Link>
                  ) : (
                    <span
                      style={{
                        backgroundColor: '#F4EFE6',
                        border: '1.5px solid #181818',
                        borderRadius: '999px',
                        padding: '0.2rem 0.65rem',
                        fontSize: '0.75rem',
                        fontWeight: 800,
                      }}
                    >
                      Atividade Vinculada
                    </span>
                  )}

                  {isProfessor ? (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                        backgroundColor:
                          assignment.targetType === 'student'
                            ? '#E0F2FE'
                            : assignment.targetType === 'subLevel'
                              ? '#FEF3C7'
                              : '#F3F4F6',
                        color: '#181818',
                        border: '1.5px solid #181818',
                        borderRadius: '999px',
                        padding: '0.2rem 0.65rem',
                        fontSize: '0.74rem',
                        fontWeight: 800,
                      }}
                    >
                      {assignment.targetType === 'student' ? (
                        <User size={12} />
                      ) : (
                        <Users size={12} />
                      )}
                      <span>{getTargetAudienceLabel(assignment)}</span>
                    </span>
                  ) : (
                    <span
                      style={{
                        backgroundColor:
                          assignment.status === 'Seen'
                            ? '#DCFCE7'
                            : assignment.status === 'Submitted'
                              ? '#DBEAFE'
                              : overdue
                                ? '#FEE2E2'
                                : '#FEF3C7',
                        color:
                          assignment.status === 'Seen'
                            ? '#166534'
                            : assignment.status === 'Submitted'
                              ? '#1E40AF'
                              : overdue
                                ? '#DC2626'
                                : '#92400E',
                        border: '1.5px solid #181818',
                        borderRadius: '999px',
                        padding: '0.2rem 0.65rem',
                        fontSize: '0.75rem',
                        fontWeight: 800,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                      }}
                    >
                      {assignment.status === 'Seen' && <Eye size={13} />}
                      <span>
                        {assignment.status === 'Seen'
                          ? 'Visto ✓'
                          : assignment.status === 'Submitted'
                            ? 'Aguardando Visto'
                            : overdue
                              ? 'Prazo Encerrado'
                              : 'Pendente'}
                      </span>
                    </span>
                  )}
                </div>

                {/* Título e Instruções do Professor */}
                <div style={{ flex: 1 }}>
                  <h3 style={{ fontSize: '1.15rem', color: '#181818', margin: '0 0 0.5rem 0' }}>
                    {assignment.title}
                  </h3>

                  <div
                    style={{
                      backgroundColor: '#FDFBF7',
                      border: '1.5px dashed #C7B9A5',
                      borderRadius: '8px',
                      padding: '0.65rem 0.8rem',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        color: '#6B5E4C',
                        marginBottom: '0.2rem',
                      }}
                    >
                      Instruções do Professor
                    </div>
                    <p
                      style={{
                        color: '#2B2B2B',
                        fontSize: '0.88rem',
                        margin: 0,
                        lineHeight: 1.45,
                        whiteSpace: 'pre-line',
                      }}
                    >
                      {assignment.description.trim()
                        ? assignment.description
                        : 'Nenhuma instrução adicional informada.'}
                    </p>
                  </div>
                </div>

                {/* Material de Apoio DOCX/PDF anexado pelo professor */}
                {assignment.professorAttachmentFileName && (
                  <button
                    type="button"
                    disabled={openingFileId === materialDownloadKey}
                    onClick={() => handleDownloadAssignmentMaterial(assignment)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.5rem',
                      width: '100%',
                      backgroundColor: '#EFF6FF',
                      color: '#1E3A8A',
                      border: '1.5px solid #181818',
                      borderRadius: '8px',
                      padding: '0.5rem 0.75rem',
                      fontSize: '0.82rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      <FileText size={15} />
                      <span>
                        {openingFileId === materialDownloadKey
                          ? 'Baixando arquivo...'
                          : assignment.professorAttachmentFileName}
                      </span>
                    </span>
                    <Download size={15} style={{ flexShrink: 0 }} />
                  </button>
                )}

                {/* Data Limite */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    fontSize: '0.83rem',
                    fontWeight: 700,
                    color: overdue ? '#DC2626' : '#555555',
                  }}
                >
                  <Calendar size={15} />
                  <span>Entrega até: {formatDateBr(assignment.dueDate)}</span>
                </div>

                {/* Resumo da entrega do aluno (se já enviada) */}
                {!isProfessor && assignment.status !== 'Pending' && (
                  <div
                    style={{
                      backgroundColor: '#FDFBF7',
                      border: '1.5px solid #D6C7B2',
                      borderRadius: '10px',
                      padding: '0.75rem',
                      fontSize: '0.85rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.45rem',
                    }}
                  >
                    {assignment.answerText && (
                      <p style={{ margin: 0, color: '#181818', whiteSpace: 'pre-line' }}>
                        <strong>Sua resposta:</strong> {assignment.answerText}
                      </p>
                    )}

                    {assignment.attachmentFileName && assignment.submissionId && (
                      <button
                        type="button"
                        disabled={openingFileId === assignment.submissionId}
                        onClick={() =>
                          handleOpenProtectedAttachment(
                            assignment.submissionId!,
                            assignment.attachmentFileName
                          )
                        }
                        style={{
                          alignSelf: 'flex-start',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          backgroundColor: '#FFFFFF',
                          border: '1.5px solid #181818',
                          borderRadius: '6px',
                          padding: '0.3rem 0.6rem',
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <FileText size={14} />
                        <span>
                          {openingFileId === assignment.submissionId
                            ? 'Abrindo...'
                            : assignment.attachmentFileName}
                        </span>
                        <ExternalLink size={12} />
                      </button>
                    )}

                    {assignment.professorFeedback && (
                      <div
                        style={{
                          marginTop: '0.25rem',
                          paddingTop: '0.45rem',
                          borderTop: '1px dashed #D6C7B2',
                          color: '#166534',
                        }}
                      >
                        <strong>Observação do Professor:</strong> {assignment.professorFeedback}
                      </div>
                    )}
                  </div>
                )}

                {/* Rodapé de Ações */}
                {isProfessor ? (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.5rem',
                      paddingTop: '0.5rem',
                      borderTop: '1.5px solid #F4EFE6',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => handleOpenGradingModal(assignment)}
                      style={{
                        flex: 1,
                        backgroundColor: '#181818',
                        color: '#FFFFFF',
                        border: '2px solid #181818',
                        borderRadius: '8px',
                        padding: '0.55rem 0.85rem',
                        fontWeight: 800,
                        fontSize: '0.84rem',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.45rem',
                      }}
                    >
                      <Users size={16} />
                      <span>
                        Entregas ({assignment.submissionsCount})
                        {assignment.pendingGradingCount > 0
                          ? ` • ${assignment.pendingGradingCount} sem visto`
                          : ''}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(assignment)}
                      title="Editar Tarefa"
                      style={{
                        backgroundColor: '#FEF08A',
                        border: '2px solid #181818',
                        borderRadius: '8px',
                        padding: '0.5rem',
                        cursor: 'pointer',
                      }}
                    >
                      <Edit3 size={17} />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteAssignment(assignment.id)}
                      title="Excluir Tarefa"
                      style={{
                        backgroundColor: '#FEE2E2',
                        border: '2px solid #181818',
                        borderRadius: '8px',
                        padding: '0.5rem',
                        cursor: 'pointer',
                      }}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                ) : (
                  <div>
                    <button
                      type="button"
                      onClick={() => handleOpenSubmitModal(assignment)}
                      style={{
                        width: '100%',
                        backgroundColor:
                          assignment.status === 'Pending' ? 'var(--brand-red)' : '#FFFFFF',
                        color: assignment.status === 'Pending' ? '#FFFFFF' : '#181818',
                        border: '2px solid #181818',
                        borderRadius: '8px',
                        padding: '0.65rem 1rem',
                        fontWeight: 800,
                        fontSize: '0.88rem',
                        cursor: 'pointer',
                        boxShadow: '2px 2px 0px #181818',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.45rem',
                      }}
                    >
                      {assignment.status === 'Pending' ? (
                        <>
                          <Send size={16} />
                          <span>Responder Tarefa</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle size={16} />
                          <span>
                            {assignment.status === 'Seen' ? 'Reenviar / Atualizar' : 'Editar Entrega'}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div
          className="doodle-card"
          style={{
            padding: '3rem 1.5rem',
            textAlign: 'center',
            backgroundColor: '#FFFFFF',
            border: '2px dashed #181818',
            borderRadius: '14px',
          }}
        >
          <Clock size={40} color="#181818" style={{ opacity: 0.25, margin: '0 auto 0.75rem' }} />
          <h3 style={{ margin: '0 0 0.35rem 0', color: '#181818' }}>Nenhuma tarefa encontrada</h3>
          <p style={{ margin: 0, color: '#555555', fontSize: '0.92rem' }}>
            Não há atividades correspondentes aos filtros selecionados.
          </p>
        </div>
      )}

      {/* MODAL DO ALUNO: ENVIAR RESPOSTA / PDF / FOTO */}
      {submittingAssignment && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            zIndex: 1000,
          }}
        >
          <div
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: '560px',
              maxHeight: '90vh',
              overflowY: 'auto',
              backgroundColor: '#FFFFFF',
              borderRadius: '14px',
              border: '3px solid #181818',
              boxShadow: '6px 6px 0px #181818',
              padding: '1.5rem',
            }}
          >
            <button
              type="button"
              onClick={() => setSubmittingAssignment(null)}
              title="Fechar"
              style={{
                position: 'absolute',
                top: '14px',
                right: '14px',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <X size={22} />
            </button>

            <h2 style={{ marginTop: 0, marginBottom: '0.6rem', paddingRight: '1.5rem' }}>
              {submittingAssignment.title}
            </h2>

            {/* Instruções do professor em destaque dentro do modal */}
            <div
              style={{
                backgroundColor: '#FDFBF7',
                border: '1.5px dashed #181818',
                borderRadius: '10px',
                padding: '0.85rem 1rem',
                marginBottom: '1rem',
              }}
            >
              <div
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  color: '#555555',
                  marginBottom: '0.25rem',
                }}
              >
                Instruções do Professor
              </div>
              <p
                style={{
                  color: '#181818',
                  fontSize: '0.92rem',
                  margin: 0,
                  lineHeight: 1.5,
                  whiteSpace: 'pre-line',
                }}
              >
                {submittingAssignment.description.trim()
                  ? submittingAssignment.description
                  : 'Siga as orientações da aula e envie sua resposta abaixo.'}
              </p>

              {submittingAssignment.professorAttachmentFileName && (
                <button
                  type="button"
                  disabled={openingFileId === `material-${submittingAssignment.id}`}
                  onClick={() => handleDownloadAssignmentMaterial(submittingAssignment)}
                  style={{
                    marginTop: '0.7rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    backgroundColor: '#EFF6FF',
                    color: '#1E3A8A',
                    border: '1.5px solid #181818',
                    borderRadius: '7px',
                    padding: '0.42rem 0.75rem',
                    fontSize: '0.82rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  <Download size={14} />
                  <span>
                    Baixar material: {submittingAssignment.professorAttachmentFileName}
                  </span>
                </button>
              )}
            </div>

            {submitError && (
              <div
                role="alert"
                style={{
                  marginBottom: '1rem',
                  padding: '0.7rem 0.9rem',
                  borderRadius: '8px',
                  backgroundColor: '#FEE2E2',
                  color: '#DC2626',
                  border: '1.5px solid #DC2626',
                  fontSize: '0.88rem',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                }}
              >
                <AlertCircle size={17} />
                <span>{submitError}</span>
              </div>
            )}

            <form onSubmit={handleSubmitWork}>
              <div style={{ marginBottom: '1rem' }}>
                <label
                  htmlFor="student-answer-text"
                  style={{
                    display: 'block',
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    marginBottom: '0.4rem',
                  }}
                >
                  Sua resposta ou link de apoio
                </label>
                <textarea
                  id="student-answer-text"
                  rows={4}
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  placeholder="Escreva aqui as frases, respostas dos exercícios ou cole um link..."
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '0.75rem',
                    borderRadius: '8px',
                    border: '2px solid #181818',
                    fontFamily: 'inherit',
                    fontSize: '0.95rem',
                    resize: 'vertical',
                  }}
                />
              </div>

              <div style={{ marginBottom: '1.25rem' }}>
                <label
                  htmlFor="student-attachment-file"
                  style={{
                    display: 'block',
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    marginBottom: '0.4rem',
                  }}
                >
                  Anexar PDF ou Foto da atividade (opcional • máx. 5 MB)
                </label>

                <label
                  htmlFor="student-attachment-file"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.55rem',
                    padding: '0.9rem',
                    border: '2px dashed #181818',
                    borderRadius: '10px',
                    backgroundColor: '#FDFBF7',
                    cursor: 'pointer',
                    fontWeight: 700,
                    fontSize: '0.9rem',
                  }}
                >
                  <Upload size={18} color="var(--brand-red)" />
                  <span>
                    {selectedFile
                      ? selectedFile.name
                      : submittingAssignment.attachmentFileName
                        ? `Substituir arquivo atual (${submittingAssignment.attachmentFileName})`
                        : 'Selecionar PDF, JPG, PNG ou WEBP'}
                  </span>
                </label>
                <input
                  id="student-attachment-file"
                  type="file"
                  accept=".pdf,image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />

                {attachmentInfo && (
                  <p
                    style={{
                      margin: '0.45rem 0 0 0',
                      fontSize: '0.82rem',
                      color: '#166534',
                      fontWeight: 700,
                    }}
                  >
                    {attachmentInfo}
                  </p>
                )}
              </div>

              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => setSubmittingAssignment(null)}
                  style={{
                    flex: 1,
                    padding: '0.7rem',
                    borderRadius: '8px',
                    border: '2px solid #181818',
                    backgroundColor: '#FFFFFF',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingWork}
                  style={{
                    flex: 1,
                    padding: '0.7rem',
                    borderRadius: '8px',
                    border: '2px solid #181818',
                    backgroundColor: 'var(--brand-red)',
                    color: '#FFFFFF',
                    fontWeight: 800,
                    cursor: isSubmittingWork ? 'not-allowed' : 'pointer',
                  }}
                >
                  {isSubmittingWork ? 'Enviando...' : 'Enviar Tarefa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DO PROFESSOR: CRIAR / EDITAR TAREFA */}
      {isFormModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            zIndex: 1000,
          }}
        >
          <div
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: '580px',
              maxHeight: '92vh',
              overflowY: 'auto',
              backgroundColor: '#FFFFFF',
              borderRadius: '14px',
              border: '3px solid #181818',
              boxShadow: '6px 6px 0px #181818',
              padding: '1.5rem',
            }}
          >
            <button
              type="button"
              onClick={() => setIsFormModalOpen(false)}
              title="Fechar"
              style={{
                position: 'absolute',
                top: '14px',
                right: '14px',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <X size={22} />
            </button>

            <h2 style={{ marginTop: 0 }}>{editingId ? 'Editar Tarefa' : 'Nova Tarefa'}</h2>

            {formError && (
              <div
                role="alert"
                style={{
                  marginBottom: '1rem',
                  padding: '0.7rem',
                  borderRadius: '8px',
                  backgroundColor: '#FEE2E2',
                  color: '#DC2626',
                  border: '1.5px solid #DC2626',
                  fontWeight: 700,
                  fontSize: '0.88rem',
                }}
              >
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveAssignment}>
              <div style={{ marginBottom: '1rem' }}>
                <label
                  style={{
                    display: 'block',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    marginBottom: '0.35rem',
                  }}
                >
                  Título da Tarefa
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Homework — Verb To Be (Afirmativo)"
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '0.65rem',
                    borderRadius: '8px',
                    border: '2px solid #181818',
                  }}
                />
              </div>

              {/* Destinatário da Tarefa: Todos, Turma/Nível ou Aluno Específico */}
              <div
                style={{
                  marginBottom: '1rem',
                  padding: '0.85rem',
                  borderRadius: '10px',
                  border: '2px solid #181818',
                  backgroundColor: '#FDFBF7',
                }}
              >
                <label
                  style={{
                    display: 'block',
                    fontWeight: 800,
                    fontSize: '0.86rem',
                    marginBottom: '0.5rem',
                  }}
                >
                  Quem deve receber esta tarefa?
                </label>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '0.65rem' }}>
                  {(
                    [
                      { key: 'all', label: 'Todos os Alunos' },
                      { key: 'subLevel', label: 'Turma / Nível' },
                      { key: 'student', label: 'Aluno Específico' },
                    ] as const
                  ).map((option) => {
                    const active = targetType === option.key;
                    return (
                      <button
                        key={option.key}
                        type="button"
                        onClick={() => setTargetType(option.key)}
                        style={{
                          padding: '0.4rem 0.75rem',
                          borderRadius: '999px',
                          border: '1.5px solid #181818',
                          backgroundColor: active ? '#181818' : '#FFFFFF',
                          color: active ? '#FFFFFF' : '#181818',
                          fontWeight: 800,
                          fontSize: '0.78rem',
                          cursor: 'pointer',
                        }}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>

                {targetType === 'subLevel' && (
                  <select
                    required
                    value={targetSubLevelId}
                    onChange={(e) => setTargetSubLevelId(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.6rem',
                      borderRadius: '8px',
                      border: '2px solid #181818',
                      backgroundColor: '#FFFFFF',
                      fontSize: '0.88rem',
                    }}
                  >
                    <option value="">Selecione a turma / nível...</option>
                    {subLevelsList.map((lvl) => (
                      <option key={lvl.id} value={lvl.id}>
                        {lvl.name}
                      </option>
                    ))}
                  </select>
                )}

                {targetType === 'student' && (
                  <select
                    required
                    value={targetStudentId}
                    onChange={(e) => setTargetStudentId(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.6rem',
                      borderRadius: '8px',
                      border: '2px solid #181818',
                      backgroundColor: '#FFFFFF',
                      fontSize: '0.88rem',
                    }}
                  >
                    <option value="">Selecione o aluno...</option>
                    {studentsList.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name} ({st.email})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label
                  style={{
                    display: 'block',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    marginBottom: '0.35rem',
                  }}
                >
                  Instruções para o Aluno
                </label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Descreva o exercício ou peça o envio de foto/PDF..."
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '0.65rem',
                    borderRadius: '8px',
                    border: '2px solid #181818',
                    resize: 'vertical',
                    fontFamily: 'inherit',
                  }}
                />
              </div>

              {/* Anexo DOCX / PDF para o aluno baixar */}
              <div style={{ marginBottom: '1rem' }}>
                <label
                  htmlFor="professor-material-file"
                  style={{
                    display: 'block',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    marginBottom: '0.35rem',
                  }}
                >
                  Arquivo da Tarefa para Download (DOCX ou PDF — opcional)
                </label>

                <label
                  htmlFor="professor-material-file"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    padding: '0.75rem',
                    border: '2px dashed #181818',
                    borderRadius: '8px',
                    backgroundColor: '#FDFBF7',
                    cursor: 'pointer',
                    fontWeight: 700,
                    fontSize: '0.86rem',
                  }}
                >
                  <Paperclip size={16} color="var(--brand-red)" />
                  <span>
                    {professorMaterialFile
                      ? `${professorMaterialFile.name} (${formatFileSize(professorMaterialFile.size)})`
                      : existingMaterialName && !removeExistingMaterial
                        ? `Arquivo atual: ${existingMaterialName} (clique para substituir)`
                        : 'Anexar arquivo DOCX ou PDF (máx. 10 MB)'}
                  </span>
                </label>
                <input
                  id="professor-material-file"
                  type="file"
                  accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={handleProfessorFileChange}
                  style={{ display: 'none' }}
                />

                {(professorMaterialFile || (existingMaterialName && !removeExistingMaterial)) && (
                  <button
                    type="button"
                    onClick={() => {
                      setProfessorMaterialFile(null);
                      setRemoveExistingMaterial(true);
                    }}
                    style={{
                      marginTop: '0.35rem',
                      background: 'none',
                      border: 'none',
                      color: '#DC2626',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  >
                    Remover arquivo anexado
                  </button>
                )}
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label
                  style={{
                    display: 'block',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    marginBottom: '0.35rem',
                  }}
                >
                  Aula Vinculada (Catálogo First Step)
                </label>
                <select
                  required={!editingLegacyLessonId}
                  value={catalogLessonId}
                  onChange={(e) => setCatalogLessonId(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.65rem',
                    borderRadius: '8px',
                    border: '2px solid #181818',
                    backgroundColor: '#FFFFFF',
                  }}
                >
                  {editingLegacyLessonId && (
                    <option value="">Manter vínculo original da aula</option>
                  )}
                  {sequentialLessons.map((lesson) => (
                    <option key={lesson.id} value={lesson.id}>
                      {lesson.title} — {lesson.theme}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <label
                  style={{
                    display: 'block',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    marginBottom: '0.35rem',
                  }}
                >
                  Data Limite de Entrega
                </label>
                <input
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '0.65rem',
                    borderRadius: '8px',
                    border: '2px solid #181818',
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => setIsFormModalOpen(false)}
                  style={{
                    flex: 1,
                    padding: '0.7rem',
                    borderRadius: '8px',
                    border: '2px solid #181818',
                    backgroundColor: '#FFFFFF',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingForm}
                  style={{
                    flex: 1,
                    padding: '0.7rem',
                    borderRadius: '8px',
                    border: '2px solid #181818',
                    backgroundColor: 'var(--brand-red)',
                    color: '#FFFFFF',
                    fontWeight: 800,
                    cursor: isSavingForm ? 'not-allowed' : 'pointer',
                  }}
                >
                  {isSavingForm ? 'Salvando...' : 'Salvar Tarefa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DO PROFESSOR: VISUALIZAR ENTREGAS E DAR VISTO */}
      {gradingAssignment && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            zIndex: 1000,
          }}
        >
          <div
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: '720px',
              maxHeight: '90vh',
              overflowY: 'auto',
              backgroundColor: '#FFFFFF',
              borderRadius: '14px',
              border: '3px solid #181818',
              boxShadow: '6px 6px 0px #181818',
              padding: '1.5rem',
            }}
          >
            <button
              type="button"
              onClick={() => setGradingAssignment(null)}
              title="Fechar"
              style={{
                position: 'absolute',
                top: '14px',
                right: '14px',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <X size={22} />
            </button>

            <h2 style={{ marginTop: 0, marginBottom: '0.25rem' }}>
              Entregas — {gradingAssignment.title}
            </h2>
            <p style={{ color: '#555555', fontSize: '0.88rem', marginBottom: '1rem' }}>
              Visualize as respostas e anexos enviados pelos alunos e marque como visto.
            </p>

            {gradingMessage && (
              <div
                role="status"
                style={{
                  marginBottom: '1rem',
                  padding: '0.65rem 0.9rem',
                  borderRadius: '8px',
                  backgroundColor: '#F4EFE6',
                  border: '1.5px solid #181818',
                  fontWeight: 700,
                  fontSize: '0.88rem',
                }}
              >
                {gradingMessage}
              </div>
            )}

            {loadingSubmissions ? (
              <p>Carregando entregas...</p>
            ) : submissions.length === 0 ? (
              <div
                style={{
                  padding: '2rem',
                  textAlign: 'center',
                  border: '1.5px dashed #999',
                  borderRadius: '10px',
                  color: '#555555',
                }}
              >
                Nenhum aluno enviou esta tarefa ainda.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {submissions.map((sub) => {
                  const feedbackValue = feedbackDrafts[sub.id] ?? '';
                  return (
                    <div
                      key={sub.id}
                      style={{
                        border: '2px solid #181818',
                        borderRadius: '10px',
                        padding: '1rem',
                        backgroundColor: '#FDFBF7',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.75rem',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '0.5rem',
                        }}
                      >
                        <div>
                          <strong style={{ fontSize: '1rem', color: '#181818' }}>
                            {sub.studentName}
                          </strong>
                          {sub.studentEmail && (
                            <span
                              style={{ color: '#555555', fontSize: '0.82rem', marginLeft: '0.5rem' }}
                            >
                              ({sub.studentEmail})
                            </span>
                          )}
                        </div>

                        {sub.isSeen ? (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.3rem',
                              backgroundColor: '#DCFCE7',
                              color: '#166534',
                              border: '1.5px solid #166534',
                              borderRadius: '999px',
                              padding: '0.18rem 0.65rem',
                              fontSize: '0.78rem',
                              fontWeight: 800,
                            }}
                          >
                            <Eye size={14} />
                            Visto ✓
                          </span>
                        ) : (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.3rem',
                              backgroundColor: '#FEF3C7',
                              color: '#92400E',
                              border: '1.5px solid #92400E',
                              borderRadius: '999px',
                              padding: '0.18rem 0.65rem',
                              fontSize: '0.78rem',
                              fontWeight: 800,
                            }}
                          >
                            Aguardando Visto
                          </span>
                        )}
                      </div>

                      {sub.answerText && (
                        <div
                          style={{
                            backgroundColor: '#FFFFFF',
                            border: '1px solid #E2D7C5',
                            borderRadius: '8px',
                            padding: '0.65rem 0.85rem',
                            fontSize: '0.9rem',
                            whiteSpace: 'pre-line',
                          }}
                        >
                          {sub.answerText}
                        </div>
                      )}

                      {sub.attachmentFileName && (
                        <div>
                          <button
                            type="button"
                            disabled={openingFileId === sub.id}
                            onClick={() =>
                              handleOpenProtectedAttachment(sub.id, sub.attachmentFileName)
                            }
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.4rem',
                              backgroundColor: '#FFFFFF',
                              border: '2px solid #181818',
                              borderRadius: '8px',
                              padding: '0.45rem 0.8rem',
                              fontWeight: 700,
                              fontSize: '0.85rem',
                              cursor: 'pointer',
                              boxShadow: '2px 2px 0px #181818',
                            }}
                          >
                            <FileText size={16} color="var(--brand-red)" />
                            <span>
                              {openingFileId === sub.id
                                ? 'Abrindo anexo...'
                                : `Visualizar / Baixar: ${sub.attachmentFileName}`}
                            </span>
                            <ExternalLink size={14} />
                          </button>
                        </div>
                      )}

                      {/* Formulário de Comentário Opcional + Botão Dar Visto */}
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '1fr auto',
                          gap: '0.6rem',
                          alignItems: 'center',
                          paddingTop: '0.5rem',
                          borderTop: '1px dashed #D6C7B2',
                        }}
                      >
                        <input
                          type="text"
                          aria-label={`Observação para ${sub.studentName}`}
                          placeholder="Observação para o aluno (opcional)..."
                          value={feedbackValue}
                          onChange={(e) =>
                            setFeedbackDrafts((prev) => ({
                              ...prev,
                              [sub.id]: e.target.value,
                            }))
                          }
                          style={{
                            padding: '0.5rem 0.7rem',
                            borderRadius: '6px',
                            border: '2px solid #181818',
                          }}
                        />

                        <button
                          type="button"
                          disabled={savingSeenId === sub.id}
                          onClick={() => handleMarkAsSeen(sub.id)}
                          style={{
                            backgroundColor: sub.isSeen ? '#166534' : 'var(--brand-red)',
                            color: '#FFFFFF',
                            border: '2px solid #181818',
                            borderRadius: '6px',
                            padding: '0.5rem 0.95rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                          }}
                        >
                          <CheckCircle size={15} />
                          <span>
                            {savingSeenId === sub.id
                              ? 'Salvando...'
                              : sub.isSeen
                                ? 'Atualizar Visto'
                                : 'Dar Visto'}
                          </span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}