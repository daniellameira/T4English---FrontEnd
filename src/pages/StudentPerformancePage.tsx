import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import { api } from '../api/client';
import {
  COURSE_CATALOG,
  getCourseProgressSummary,
  getModuleProgressStats,
} from '../data/courseCatalog';
import {
  calculateStudentEngagement,
  type StudentAssignmentActivity,
  type StudentLessonActivity,
} from '../utils/studentEngagement';
import {
  ArrowLeft,
  UserCheck,
  BookOpen,
  FileText,
  FileSpreadsheet,
  Award,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Lock,
  Calendar,
  TrendingUp,
  MessageSquare,
  Sparkles,
  Layers,
  Target,
  Activity,
} from 'lucide-react';

interface StudentRecord {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  createdAt?: string | null;
  subLevelId?: string | null;
  subLevelName?: string | null;
  currentSubLevelId?: string | null;
  enrolledSubLevels?: Array<{ subLevelId: string; name: string }>;
}

interface CatalogLessonCompletion {
  id: string;
  studentId: string;
  catalogLessonId: string;
  feedback: string;
  completedAt: string | null;
}

interface AssignmentRecord {
  id: string;
  title: string;
  description?: string | null;
  dueDate?: string | null;
  type: string;
  targetType?: string;
  studentId?: string | null;
  subLevelId?: string | null;
  subLevelName?: string | null;
  weight?: number;
}

interface SubmissionRecord {
  id: string;
  assignmentId: string;
  studentId: string;
  answerText?: string | null;
  attachmentFileName?: string | null;
  submittedAt: string;
  isLate: boolean;
  grade?: number | null;
  professorFeedback?: string | null;
}

interface SemesterReportSummary {
  id: string;
  semesterLabel: string;
  courseLevel: string;
  finalScore: number;
  conceptLabel: string;
  status: string;
}

type ActiveTab = 'lessons' | 'exams' | 'assignments';

const courseModules = Array.from(
  new Set(COURSE_CATALOG.filter((lesson) => lesson.isSequential).map((lesson) => lesson.category))
).map((category, index) => ({
  level: index + 1,
  category,
  displayName: /^m[oó]dulo\s+\d+/i.test(category.trim())
    ? category.trim()
    : `Módulo ${index + 1}: ${category.trim()}`,
}));

const MODULE_PALETTE = [
  { bg: '#FEE2E2', text: '#991B1B', accent: '#E05A67' },
  { bg: '#FEF3C7', text: '#92400E', accent: '#D97706' },
  { bg: '#DBEAFE', text: '#1E40AF', accent: '#2563EB' },
  { bg: '#E0E7FF', text: '#3730A3', accent: '#4F46E5' },
  { bg: '#DCFCE7', text: '#166534', accent: '#16A34A' },
  { bg: '#F3E8FF', text: '#6B21A8', accent: '#7C3AED' },
];

function getModuleColors(category: string) {
  const idx = courseModules.findIndex((m) => m.category === category);
  return MODULE_PALETTE[(idx >= 0 ? idx : 0) % MODULE_PALETTE.length];
}

function getInitials(name?: string): string {
  if (!name || !name.trim()) return 'AL';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getField(obj: Record<string, unknown>, name: string): unknown {
  const key = Object.keys(obj).find((k) => k.toLowerCase() === name.toLowerCase());
  return key === undefined ? undefined : obj[key];
}

function formatDate(iso?: string | null, includeTime = false): string {
  if (!iso) return 'Sem data';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Sem data';
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    ...(includeTime ? { timeStyle: 'short' } : {}),
  }).format(d);
}

export function StudentPerformancePage() {
  const { studentId: routeStudentId } = useParams<{ studentId?: string }>();
  const navigate = useNavigate();

  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>(routeStudentId ?? '');
  const [studentDetail, setStudentDetail] = useState<StudentRecord | null>(null);
  const [unlockedEbooks, setUnlockedEbooks] = useState<string[]>([]);
  const [allCompletions, setAllCompletions] = useState<CatalogLessonCompletion[]>([]);
  const [assignments, setAssignments] = useState<AssignmentRecord[]>([]);
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [semesterReports, setSemesterReports] = useState<SemesterReportSummary[]>([]);

  const [activeTab, setActiveTab] = useState<ActiveTab>('lessons');
  const [selectedModuleFilter, setSelectedModuleFilter] = useState<string>(
    courseModules[0]?.category ?? 'ALL'
  );
  const [loadingBase, setLoadingBase] = useState(true);
  const [loadingStudent, setLoadingStudent] = useState(false);

  // 1. Carrega dados globais uma única vez: lista de alunos, lições concluídas e tarefas/provas
  useEffect(() => {
    let cancelled = false;

    async function loadBaseData() {
      try {
        const [studentsRes, feedbacksRes, assignmentsRes] = await Promise.all([
          api.get<unknown>('/Student').catch(() => ({ data: [] })),
          api.get<unknown>('/Lesson/catalog/feedbacks').catch(() => ({ data: [] })),
          api.get<unknown>('/Assignment').catch(() => ({ data: [] })),
        ]);

        if (cancelled) return;

        const parsedStudents: StudentRecord[] = Array.isArray(studentsRes.data)
          ? studentsRes.data
              .filter((s): s is Record<string, unknown> => typeof s === 'object' && s !== null)
              .map((s) => ({
                id: String(getField(s, 'id') ?? ''),
                name: String(getField(s, 'name') ?? 'Aluno'),
                email: String(getField(s, 'email') ?? ''),
                isActive: Boolean(getField(s, 'isActive') ?? true),
                createdAt: (getField(s, 'createdAt') as string) ?? null,
                subLevelId: (getField(s, 'subLevelId') as string) ?? null,
                subLevelName: (getField(s, 'subLevelName') as string) ?? null,
                currentSubLevelId: (getField(s, 'currentSubLevelId') as string) ?? null,
                enrolledSubLevels: Array.isArray(getField(s, 'enrolledSubLevels'))
                  ? (getField(s, 'enrolledSubLevels') as Array<{ subLevelId: string; name: string }>)
                  : [],
              }))
              .filter((s) => s.id)
          : [];

        setStudents(parsedStudents);

        if (!routeStudentId && parsedStudents.length > 0) {
          setSelectedStudentId(parsedStudents[0].id);
        }

        const parsedCompletions: CatalogLessonCompletion[] = Array.isArray(feedbacksRes.data)
          ? feedbacksRes.data
              .filter((f): f is Record<string, unknown> => typeof f === 'object' && f !== null)
              .map((f, idx) => ({
                id: String(getField(f, 'id') ?? `comp-${idx}`),
                studentId: String(getField(f, 'studentId') ?? ''),
                catalogLessonId: String(getField(f, 'catalogLessonId') ?? ''),
                feedback: String(getField(f, 'feedback') ?? '').trim(),
                completedAt:
                  (getField(f, 'completedAt') as string) ??
                  (getField(f, 'createdAt') as string) ??
                  null,
              }))
              .filter((f) => f.studentId && f.catalogLessonId)
          : [];

        setAllCompletions(parsedCompletions);

        const parsedAssignments: AssignmentRecord[] = Array.isArray(assignmentsRes.data)
          ? assignmentsRes.data
              .filter((a): a is Record<string, unknown> => typeof a === 'object' && a !== null)
              .map((a) => ({
                id: String(getField(a, 'id') ?? ''),
                title: String(getField(a, 'title') ?? 'Atividade'),
                description: (getField(a, 'description') as string) ?? null,
                dueDate: (getField(a, 'dueDate') as string) ?? null,
                type: String(getField(a, 'type') ?? 'Homework'),
                targetType: (getField(a, 'targetType') as string) ?? undefined,
                studentId: (getField(a, 'studentId') as string) ?? null,
                subLevelId: (getField(a, 'subLevelId') as string) ?? null,
                subLevelName: (getField(a, 'subLevelName') as string) ?? null,
                weight:
                  typeof getField(a, 'weight') === 'number'
                    ? (getField(a, 'weight') as number)
                    : 1,
              }))
              .filter((a) => a.id)
          : [];

        setAssignments(parsedAssignments);

        if (parsedAssignments.length > 0) {
          const subResponses = await Promise.all(
            parsedAssignments.map((a) =>
              api
                .get<unknown>(`/Assignment/${a.id}/submissions`)
                .then((res) => ({ assignmentId: a.id, data: res.data }))
                .catch(() => null)
            )
          );

          if (cancelled) return;

          const parsedSubs: SubmissionRecord[] = [];
          for (const entry of subResponses) {
            if (!entry || !Array.isArray(entry.data)) continue;
            for (const raw of entry.data) {
              if (typeof raw !== 'object' || raw === null) continue;
              const s = raw as Record<string, unknown>;
              const stId = getField(s, 'studentId');
              if (typeof stId !== 'string') continue;

              parsedSubs.push({
                id: String(getField(s, 'id') ?? `${entry.assignmentId}-${stId}`),
                assignmentId: entry.assignmentId,
                studentId: stId,
                answerText: (getField(s, 'answerText') as string) ?? null,
                attachmentFileName: (getField(s, 'attachmentFileName') as string) ?? null,
                submittedAt: String(getField(s, 'submittedAt') ?? ''),
                isLate: Boolean(getField(s, 'isLate')),
                grade:
                  typeof getField(s, 'grade') === 'number' ? (getField(s, 'grade') as number) : null,
                professorFeedback: (getField(s, 'professorFeedback') as string) ?? null,
              });
            }
          }
          setSubmissions(parsedSubs);
        }
      } finally {
        if (!cancelled) setLoadingBase(false);
      }
    }

    loadBaseData();
    return () => {
      cancelled = true;
    };
  }, [routeStudentId]);

  useEffect(() => {
    if (routeStudentId && routeStudentId !== selectedStudentId) {
      setSelectedStudentId(routeStudentId);
    }
  }, [routeStudentId, selectedStudentId]);

  // 2. Carrega detalhes específicos do aluno selecionado
  useEffect(() => {
    if (!selectedStudentId) return;
    let cancelled = false;
    setLoadingStudent(true);

    Promise.all([
      api.get<unknown>(`/Student/${selectedStudentId}`).catch(() => ({ data: null })),
      api.get<unknown>(`/Student/${selectedStudentId}/ebooks`).catch(() => ({ data: [] })),
      api
        .get<unknown>('/SemesterReport', { params: { studentId: selectedStudentId } })
        .catch(() => ({ data: [] })),
    ])
      .then(([stRes, ebooksRes, reportsRes]) => {
        if (cancelled) return;

        const fallbackFromList = students.find((s) => s.id === selectedStudentId) ?? null;

        if (stRes.data && typeof stRes.data === 'object') {
          const s = stRes.data as Record<string, unknown>;
          setStudentDetail({
            id: String(getField(s, 'id') ?? selectedStudentId),
            name: String(getField(s, 'name') ?? fallbackFromList?.name ?? 'Aluno'),
            email: String(getField(s, 'email') ?? fallbackFromList?.email ?? ''),
            isActive: Boolean(getField(s, 'isActive') ?? true),
            createdAt: (getField(s, 'createdAt') as string) ?? null,
            subLevelId: (getField(s, 'subLevelId') as string) ?? null,
            subLevelName: (getField(s, 'subLevelName') as string) ?? null,
            currentSubLevelId: (getField(s, 'currentSubLevelId') as string) ?? null,
            enrolledSubLevels: Array.isArray(getField(s, 'enrolledSubLevels'))
              ? (getField(s, 'enrolledSubLevels') as Array<{ subLevelId: string; name: string }>)
              : [],
          });
        } else {
          setStudentDetail(fallbackFromList);
        }

        setUnlockedEbooks(
          Array.isArray(ebooksRes.data)
            ? ebooksRes.data.filter((id): id is string => typeof id === 'string')
            : []
        );

        const parsedReports: SemesterReportSummary[] = Array.isArray(reportsRes.data)
          ? reportsRes.data
              .filter((r): r is Record<string, unknown> => typeof r === 'object' && r !== null)
              .map((r) => ({
                id: String(getField(r, 'id') ?? ''),
                semesterLabel: String(getField(r, 'semesterLabel') ?? 'Semestre'),
                courseLevel: String(getField(r, 'courseLevel') ?? ''),
                finalScore:
                  typeof getField(r, 'finalScore') === 'number'
                    ? (getField(r, 'finalScore') as number)
                    : 0,
                conceptLabel: String(getField(r, 'conceptLabel') ?? ''),
                status: String(getField(r, 'status') ?? 'Draft'),
              }))
          : [];

        setSemesterReports(parsedReports);
      })
      .finally(() => {
        if (!cancelled) setLoadingStudent(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedStudentId, students]);

  const handleSelectStudent = (newId: string) => {
    setSelectedStudentId(newId);
    navigate(`/student-performance/${newId}`, { replace: true });
  };

  // Dados calculados do aluno selecionado
  const studentCompletions = useMemo(() => {
    const map = new Map<string, CatalogLessonCompletion>();
    for (const c of allCompletions) {
      if (c.studentId === selectedStudentId && !map.has(c.catalogLessonId)) {
        map.set(c.catalogLessonId, c);
      }
    }
    return map;
  }, [allCompletions, selectedStudentId]);

  const completedLessonIds = useMemo(
    () => Array.from(studentCompletions.keys()),
    [studentCompletions]
  );

  // Filtra tarefas e provas aplicáveis a este aluno
  const applicableItems = useMemo(() => {
    if (!studentDetail) return assignments;
    const studentSubLevelIds = new Set<string>(
      [
        studentDetail.subLevelId,
        studentDetail.currentSubLevelId,
        ...(studentDetail.enrolledSubLevels?.map((e) => e.subLevelId) ?? []),
      ].filter((id): id is string => Boolean(id))
    );

    return assignments.filter((item) => {
      if (item.studentId) {
        return item.studentId === studentDetail.id;
      }
      if (item.subLevelId && studentSubLevelIds.size > 0) {
        return studentSubLevelIds.has(item.subLevelId);
      }
      return true;
    });
  }, [assignments, studentDetail]);

  const studentExams = useMemo(
    () => applicableItems.filter((item) => item.type.toLowerCase() === 'exam'),
    [applicableItems]
  );

  const studentHomeworks = useMemo(
    () => applicableItems.filter((item) => item.type.toLowerCase() !== 'exam'),
    [applicableItems]
  );

  const studentSubmissionsByAssignment = useMemo(() => {
    const map = new Map<string, SubmissionRecord>();
    for (const sub of submissions) {
      if (sub.studentId === selectedStudentId) {
        map.set(sub.assignmentId, sub);
      }
    }
    return map;
  }, [submissions, selectedStudentId]);

  // Engajamento / Assiduidade (60% Tarefas + 40% Constância)
  const engagement = useMemo(() => {
    const lessonActivities: StudentLessonActivity[] = Array.from(studentCompletions.values()).map(
      (c) => ({
        catalogLessonId: c.catalogLessonId,
        completedAt: c.completedAt,
      })
    );

    const assignmentActivities: StudentAssignmentActivity[] = studentHomeworks.map((hw) => {
      const sub = studentSubmissionsByAssignment.get(hw.id);
      return {
        assignmentId: hw.id,
        dueDate: hw.dueDate,
        isSubmitted: Boolean(sub),
        grade: null,
      };
    });

    const firstStepTotal = getCourseProgressSummary([], 1).totalLessons || 47;

    return calculateStudentEngagement({
      lessons: lessonActivities,
      assignments: assignmentActivities,
      totalCatalogLessons: firstStepTotal,
    });
  }, [studentCompletions, studentHomeworks, studentSubmissionsByAssignment]);

  // Módulo e lição exata onde o aluno está
  const trailPosition = useMemo(() => {
    const sequentialLessons = COURSE_CATALOG.filter((l) => l.isSequential);
    let currentModule = courseModules[0];

    for (const mod of courseModules) {
      const stats = getModuleProgressStats(mod.category, completedLessonIds);
      if (stats.total > 0 && stats.completed > 0) {
        currentModule = mod;
      }
    }

    const currentModLessons = sequentialLessons.filter(
      (l) => l.category === currentModule.category
    );
    const nextLessonInModule =
      currentModLessons.find((l) => !studentCompletions.has(l.id)) ?? null;
    const currentModStats = getModuleProgressStats(currentModule.category, completedLessonIds);
    const overallProgress = getCourseProgressSummary(completedLessonIds, 6);

    return {
      currentModule,
      nextLessonInModule,
      currentModStats,
      overallProgress,
    };
  }, [completedLessonIds, studentCompletions]);

  // Sincroniza o filtro de módulos para o módulo atual do aluno ao trocar de estudante
  useEffect(() => {
    if (trailPosition.currentModule?.category) {
      setSelectedModuleFilter(trailPosition.currentModule.category);
    }
  }, [selectedStudentId, trailPosition.currentModule?.category]);

  // Métricas de Provas e Ritmo Semanal
  const academicStats = useMemo(() => {
    const gradedExams = studentExams
      .map((ex) => studentSubmissionsByAssignment.get(ex.id))
      .filter((sub): sub is SubmissionRecord => Boolean(sub) && typeof sub.grade === 'number');

    const completedExamsCount = studentExams.filter((ex) =>
      studentSubmissionsByAssignment.has(ex.id)
    ).length;

    const examAverage =
      gradedExams.length > 0
        ? Number(
            (
              gradedExams.reduce((acc, s) => acc + (s.grade ?? 0), 0) / gradedExams.length
            ).toFixed(1)
          )
        : null;

    const examIds = new Set(studentExams.map((e) => e.id));
    const allClassExamGrades = submissions.filter(
      (s) => examIds.has(s.assignmentId) && typeof s.grade === 'number'
    );
    const classExamAverage =
      allClassExamGrades.length > 0
        ? Number(
            (
              allClassExamGrades.reduce((acc, s) => acc + (s.grade ?? 0), 0) /
              allClassExamGrades.length
            ).toFixed(1)
          )
        : null;

    const submittedHomeworksCount = studentHomeworks.filter((hw) =>
      studentSubmissionsByAssignment.has(hw.id)
    ).length;

    const dates = Array.from(studentCompletions.values())
      .map((c) => (c.completedAt ? new Date(c.completedAt).getTime() : NaN))
      .filter((t) => !Number.isNaN(t))
      .sort((a, b) => a - b);

    let lessonsPerWeek = 0;
    if (dates.length >= 2) {
      const weeksSpan = Math.max(
        1,
        (dates[dates.length - 1] - dates[0]) / (7 * 24 * 60 * 60 * 1000)
      );
      lessonsPerWeek = Number((dates.length / weeksSpan).toFixed(1));
    } else if (dates.length === 1) {
      lessonsPerWeek = 1;
    }

    return {
      completedExamsCount,
      totalExamsCount: studentExams.length,
      examAverage,
      classExamAverage,
      submittedHomeworksCount,
      totalHomeworksCount: studentHomeworks.length,
      lessonsPerWeek,
    };
  }, [
    studentExams,
    studentHomeworks,
    studentSubmissionsByAssignment,
    submissions,
    studentCompletions,
  ]);

  const totalSequentialLessonsCount = useMemo(
    () => COURSE_CATALOG.filter((l) => l.isSequential).length,
    []
  );

  const filteredCatalogLessons = useMemo(() => {
    const lessons = COURSE_CATALOG.filter((l) => l.isSequential);
    if (selectedModuleFilter === 'ALL') return lessons;
    return lessons.filter((l) => l.category === selectedModuleFilter);
  }, [selectedModuleFilter]);

  const totalCatalogEbooks = useMemo(
    () => COURSE_CATALOG.filter((l) => l.category === 'E-books').length,
    []
  );

  const iconBoxStyle = (bg: string): React.CSSProperties => ({
    width: '34px',
    height: '34px',
    borderRadius: '9px',
    backgroundColor: bg,
    border: '2px solid #181818',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  });

  if (loadingBase) {
    return (
      <AppLayout>
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem', textAlign: 'center' }}>
          <p style={{ fontWeight: 800, color: '#555555' }}>Carregando dados dos alunos...</p>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div style={{ maxWidth: '1200px', margin: '0 auto', paddingBottom: '3.5rem' }}>
        {/* Topo com Voltar e Seletor de Aluno */}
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <button
              type="button"
              onClick={() => navigate('/dashboard/professor')}
              title="Voltar ao Painel do Professor"
              style={{
                backgroundColor: '#FEF3C7',
                border: '2.5px solid #181818',
                borderRadius: '10px',
                width: '42px',
                height: '42px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                boxShadow: '3px 3px 0px #181818',
              }}
            >
              <ArrowLeft size={20} color="#181818" strokeWidth={2.5} />
            </button>

            <div>
              <h1 style={{ fontSize: '1.8rem', color: '#181818', margin: 0, fontWeight: 900 }}>
                Desempenho por Aluno
              </h1>
              <p style={{ color: '#555555', fontSize: '0.9rem', margin: '0.15rem 0 0 0' }}>
                Diagnóstico completo de trilha, lições concluídas, provas e tarefas.
              </p>
            </div>
          </div>

          {/* Seletor Rápido de Aluno */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.65rem',
              backgroundColor: '#FFF1F2',
              border: '2.5px solid #181818',
              borderRadius: '12px',
              padding: '0.5rem 0.9rem',
              boxShadow: '4px 4px 0px #181818',
            }}
          >
            <span style={iconBoxStyle('#E05A67')}>
              <UserCheck size={17} color="#FFFFFF" strokeWidth={2.5} />
            </span>
            <label
              htmlFor="student-selector"
              style={{ fontSize: '0.82rem', fontWeight: 900, color: '#991B1B' }}
            >
              Aluno:
            </label>
            <select
              id="student-selector"
              value={selectedStudentId}
              onChange={(e) => handleSelectStudent(e.target.value)}
              style={{
                border: 'none',
                outline: 'none',
                backgroundColor: 'transparent',
                fontSize: '0.92rem',
                fontWeight: 800,
                color: '#181818',
                cursor: 'pointer',
                minWidth: '210px',
              }}
            >
              {students.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name} ({st.email})
                </option>
              ))}
            </select>
          </div>
        </div>

        {!studentDetail ? (
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '2.5px solid #181818',
              borderRadius: '14px',
              padding: '2.5rem',
              textAlign: 'center',
              boxShadow: '4px 4px 0px #181818',
            }}
          >
            Nenhum aluno selecionado ou encontrado.
          </div>
        ) : (
          <>
            {/* Card Principal: Identificação + Módulo e Atividade Atual */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                border: '3px solid #181818',
                borderRadius: '16px',
                overflow: 'hidden',
                boxShadow: '6px 6px 0px #181818',
                marginBottom: '1.5rem',
                opacity: loadingStudent ? 0.7 : 1,
              }}
            >
              {/* Cabeçalho colorido do aluno */}
              <div
                style={{
                  backgroundColor: '#FFF8F6',
                  padding: '1.35rem 1.5rem',
                  borderBottom: '2.5px solid #181818',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '1rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.95rem' }}>
                  <div
                    style={{
                      width: '50px',
                      height: '50px',
                      borderRadius: '50%',
                      backgroundColor: '#E05A67',
                      color: '#FFFFFF',
                      border: '2.5px solid #181818',
                      boxShadow: '2px 2px 0px #181818',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 900,
                      fontSize: '1.05rem',
                      flexShrink: 0,
                    }}
                  >
                    {getInitials(studentDetail.name)}
                  </div>

                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.65rem',
                        flexWrap: 'wrap',
                      }}
                    >
                      <h2
                        style={{
                          fontSize: '1.45rem',
                          margin: 0,
                          color: '#181818',
                          fontWeight: 900,
                        }}
                      >
                        {studentDetail.name}
                      </h2>
                      <span
                        style={{
                          backgroundColor:
                            engagement.statusLabel === 'Excelente' ||
                            engagement.statusLabel === 'Bom'
                              ? '#DCFCE7'
                              : engagement.statusLabel === 'Recém-matriculado'
                                ? '#DBEAFE'
                                : '#FEE2E2',
                          color:
                            engagement.statusLabel === 'Excelente' ||
                            engagement.statusLabel === 'Bom'
                              ? '#166534'
                              : engagement.statusLabel === 'Recém-matriculado'
                                ? '#1D4ED8'
                                : '#DC2626',
                          border: '1.5px solid #181818',
                          borderRadius: '999px',
                          padding: '0.2rem 0.75rem',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                        }}
                      >
                        {engagement.statusLabel}
                      </span>
                    </div>
                    <div style={{ color: '#555555', fontSize: '0.88rem', marginTop: '0.25rem' }}>
                      {studentDetail.email}
                      {studentDetail.subLevelName
                        ? ` • Turma/Nível: ${studentDetail.subLevelName}`
                        : ''}
                      {studentDetail.createdAt
                        ? ` • Cadastro em ${formatDate(studentDetail.createdAt)}`
                        : ''}
                    </div>
                  </div>
                </div>

                {semesterReports.length > 0 && (
                  <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                    {semesterReports.map((rep) => (
                      <div
                        key={rep.id}
                        style={{
                          backgroundColor: '#DBEAFE',
                          border: '2px solid #181818',
                          borderRadius: '11px',
                          padding: '0.5rem 0.85rem',
                          fontSize: '0.8rem',
                          boxShadow: '2px 2px 0px #181818',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.55rem',
                        }}
                      >
                        <Award size={18} color="#1D4ED8" strokeWidth={2.4} />
                        <div>
                          <div style={{ fontWeight: 900, color: '#1E3A8A' }}>
                            Boletim {rep.semesterLabel}: {rep.finalScore.toFixed(1)} (
                            {rep.conceptLabel})
                          </div>
                          <div style={{ color: '#1E40AF', fontSize: '0.74rem', fontWeight: 700 }}>
                            {rep.status === 'Published' ? 'Publicado' : 'Rascunho'}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Onde o aluno está exatamente na trilha (3 cards coloridos) */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                  gap: '1rem',
                  padding: '1.35rem 1.5rem',
                }}
              >
                {/* Card Coral: Módulo Atual */}
                <div
                  style={{
                    backgroundColor: '#FFF1F2',
                    border: '2px solid #181818',
                    borderRadius: '12px',
                    padding: '1rem 1.1rem',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      marginBottom: '0.45rem',
                    }}
                  >
                    <span style={iconBoxStyle('#E05A67')}>
                      <Layers size={16} color="#FFFFFF" />
                    </span>
                    <span
                      style={{
                        fontSize: '0.74rem',
                        fontWeight: 900,
                        textTransform: 'uppercase',
                        color: '#991B1B',
                      }}
                    >
                      Módulo Atual na Trilha
                    </span>
                  </div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 900, color: '#181818' }}>
                    {trailPosition.currentModule.displayName}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#7F1D1D', marginTop: '0.2rem' }}>
                    {trailPosition.currentModStats.completed} de{' '}
                    {trailPosition.currentModStats.total} lições concluídas (
                    {trailPosition.currentModStats.percentage}%)
                  </div>
                  <div
                    style={{
                      width: '100%',
                      height: '9px',
                      backgroundColor: '#FECDD3',
                      border: '1px solid #181818',
                      borderRadius: '999px',
                      overflow: 'hidden',
                      marginTop: '0.55rem',
                    }}
                  >
                    <div
                      style={{
                        width: `${trailPosition.currentModStats.percentage}%`,
                        height: '100%',
                        backgroundColor: '#E05A67',
                      }}
                    />
                  </div>
                </div>

                {/* Card Amarelo: Atividade / Lição Atual */}
                <div
                  style={{
                    backgroundColor: '#FEF3C7',
                    border: '2px solid #181818',
                    borderRadius: '12px',
                    padding: '1rem 1.1rem',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      marginBottom: '0.45rem',
                    }}
                  >
                    <span style={iconBoxStyle('#F59E0B')}>
                      <Target size={16} color="#FFFFFF" />
                    </span>
                    <span
                      style={{
                        fontSize: '0.74rem',
                        fontWeight: 900,
                        textTransform: 'uppercase',
                        color: '#92400E',
                      }}
                    >
                      Atividade / Lição Atual
                    </span>
                  </div>
                  <div style={{ fontSize: '1.08rem', fontWeight: 900, color: '#181818' }}>
                    {trailPosition.nextLessonInModule
                      ? trailPosition.nextLessonInModule.title
                      : 'Módulo 100% concluído!'}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#78350F', marginTop: '0.25rem' }}>
                    {trailPosition.nextLessonInModule
                      ? 'Próxima lição desbloqueada aguardando conclusão.'
                      : 'Pronto para avançar ao próximo módulo.'}
                  </div>
                </div>

                {/* Card Verde Menta: Progresso Geral */}
                <div
                  style={{
                    backgroundColor: '#ECFDF5',
                    border: '2px solid #181818',
                    borderRadius: '12px',
                    padding: '1rem 1.1rem',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      marginBottom: '0.45rem',
                    }}
                  >
                    <span style={iconBoxStyle('#10B981')}>
                      <BookOpen size={16} color="#FFFFFF" />
                    </span>
                    <span
                      style={{
                        fontSize: '0.74rem',
                        fontWeight: 900,
                        textTransform: 'uppercase',
                        color: '#065F46',
                      }}
                    >
                      Progresso Geral (Curso Completo)
                    </span>
                  </div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 900, color: '#181818' }}>
                    {trailPosition.overallProgress.completedCount} /{' '}
                    {trailPosition.overallProgress.totalLessons} aulas (
                    {trailPosition.overallProgress.percentage}%)
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#065F46', marginTop: '0.25rem' }}>
                    E-books liberados: <strong>{unlockedEbooks.length}</strong> de{' '}
                    {totalCatalogEbooks}
                  </div>
                </div>
              </div>
            </div>

            {/* Grid de 4 KPIs Individuais com Identidade Visual Colorida */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '1rem',
                marginBottom: '1.75rem',
              }}
            >
              {/* KPI 1: Assiduidade */}
              <div
                style={{
                  backgroundColor: '#FFF1F2',
                  border: '2.5px solid #181818',
                  borderRadius: '14px',
                  padding: '1.1rem',
                  boxShadow: '4px 4px 0px #181818',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '0.35rem',
                  }}
                >
                  <span style={{ fontSize: '0.76rem', fontWeight: 900, color: '#991B1B' }}>
                    ASSIDUIDADE INDIVIDUAL
                  </span>
                  <span style={iconBoxStyle('#E05A67')}>
                    <Activity size={16} color="#FFFFFF" />
                  </span>
                </div>
                <div
                  style={{
                    fontSize: '1.9rem',
                    fontWeight: 900,
                    color: '#181818',
                    margin: '0.15rem 0',
                  }}
                >
                  {engagement.score}%
                </div>
                <div style={{ fontSize: '0.78rem', color: '#7F1D1D', fontWeight: 600 }}>
                  Tarefas: {engagement.tasksComponentScore}% • Aulas:{' '}
                  {engagement.lessonsComponentScore}%
                </div>
              </div>

              {/* KPI 2: Média em Provas */}
              <div
                style={{
                  backgroundColor: '#EFF6FF',
                  border: '2.5px solid #181818',
                  borderRadius: '14px',
                  padding: '1.1rem',
                  boxShadow: '4px 4px 0px #181818',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '0.35rem',
                  }}
                >
                  <span style={{ fontSize: '0.76rem', fontWeight: 900, color: '#1E40AF' }}>
                    MÉDIA EM PROVAS
                  </span>
                  <span style={iconBoxStyle('#2563EB')}>
                    <FileSpreadsheet size={16} color="#FFFFFF" />
                  </span>
                </div>
                <div
                  style={{
                    fontSize: '1.9rem',
                    fontWeight: 900,
                    color: '#181818',
                    margin: '0.15rem 0',
                  }}
                >
                  {academicStats.examAverage !== null ? academicStats.examAverage.toFixed(1) : '—'}
                </div>
                <div style={{ fontSize: '0.78rem', color: '#1E3A8A', fontWeight: 600 }}>
                  {academicStats.completedExamsCount}/{academicStats.totalExamsCount} provas feitas
                  {academicStats.classExamAverage !== null
                    ? ` • Turma: ${academicStats.classExamAverage.toFixed(1)}`
                    : ''}
                </div>
              </div>

              {/* KPI 3: Tarefas Entregues */}
              <div
                style={{
                  backgroundColor: '#FFFBEB',
                  border: '2.5px solid #181818',
                  borderRadius: '14px',
                  padding: '1.1rem',
                  boxShadow: '4px 4px 0px #181818',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '0.35rem',
                  }}
                >
                  <span style={{ fontSize: '0.76rem', fontWeight: 900, color: '#92400E' }}>
                    TAREFAS ENTREGUES
                  </span>
                  <span style={iconBoxStyle('#D97706')}>
                    <FileText size={16} color="#FFFFFF" />
                  </span>
                </div>
                <div
                  style={{
                    fontSize: '1.9rem',
                    fontWeight: 900,
                    color: '#181818',
                    margin: '0.15rem 0',
                  }}
                >
                  {academicStats.submittedHomeworksCount}/{academicStats.totalHomeworksCount}
                </div>
                <div style={{ fontSize: '0.78rem', color: '#78350F', fontWeight: 600 }}>
                  {academicStats.totalHomeworksCount > 0
                    ? `${Math.round(
                        (academicStats.submittedHomeworksCount /
                          academicStats.totalHomeworksCount) *
                          100
                      )}% de conclusão`
                    : 'Nenhuma tarefa atribuída'}
                </div>
              </div>

              {/* KPI 4: Ritmo de Estudo */}
              <div
                style={{
                  backgroundColor: '#F5F3FF',
                  border: '2.5px solid #181818',
                  borderRadius: '14px',
                  padding: '1.1rem',
                  boxShadow: '4px 4px 0px #181818',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '0.35rem',
                  }}
                >
                  <span style={{ fontSize: '0.76rem', fontWeight: 900, color: '#5B21B6' }}>
                    RITMO DE ESTUDO
                  </span>
                  <span style={iconBoxStyle('#7C3AED')}>
                    <TrendingUp size={16} color="#FFFFFF" />
                  </span>
                </div>
                <div
                  style={{
                    fontSize: '1.9rem',
                    fontWeight: 900,
                    color: '#181818',
                    margin: '0.15rem 0',
                  }}
                >
                  {academicStats.lessonsPerWeek}{' '}
                  <span style={{ fontSize: '0.95rem', fontWeight: 800 }}>aulas/sem</span>
                </div>
                <div style={{ fontSize: '0.78rem', color: '#4C1D95', fontWeight: 600 }}>
                  {engagement.daysSinceLastLesson !== null
                    ? `Última aula há ${engagement.daysSinceLastLesson} dia(s)`
                    : 'Nenhuma aula concluída ainda'}
                </div>
              </div>
            </div>

            {/* Abas de Detalhamento com Cores Distintas */}
            <div
              style={{
                display: 'flex',
                gap: '0.75rem',
                marginBottom: '1.25rem',
                flexWrap: 'wrap',
              }}
            >
              <button
                type="button"
                onClick={() => setActiveTab('lessons')}
                style={{
                  backgroundColor: activeTab === 'lessons' ? '#E05A67' : '#FFF1F2',
                  color: activeTab === 'lessons' ? '#FFFFFF' : '#991B1B',
                  border: '2.5px solid #181818',
                  borderRadius: '12px',
                  padding: '0.65rem 1.2rem',
                  fontWeight: 900,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  boxShadow: '3px 3px 0px #181818',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                <BookOpen size={17} />
                <span>Trilha & Lições ({completedLessonIds.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('exams')}
                style={{
                  backgroundColor: activeTab === 'exams' ? '#2563EB' : '#EFF6FF',
                  color: activeTab === 'exams' ? '#FFFFFF' : '#1E40AF',
                  border: '2.5px solid #181818',
                  borderRadius: '12px',
                  padding: '0.65rem 1.2rem',
                  fontWeight: 900,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  boxShadow: '3px 3px 0px #181818',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                <FileSpreadsheet size={17} />
                <span>
                  Provas e Notas ({academicStats.completedExamsCount}/
                  {academicStats.totalExamsCount})
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('assignments')}
                style={{
                  backgroundColor: activeTab === 'assignments' ? '#0D9488' : '#F0FDFA',
                  color: activeTab === 'assignments' ? '#FFFFFF' : '#115E59',
                  border: '2.5px solid #181818',
                  borderRadius: '12px',
                  padding: '0.65rem 1.2rem',
                  fontWeight: 900,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  boxShadow: '3px 3px 0px #181818',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                <FileText size={17} />
                <span>
                  Tarefas ({academicStats.submittedHomeworksCount}/
                  {academicStats.totalHomeworksCount})
                </span>
              </button>
            </div>

            {/* Conteúdo da Aba 1: Trilha & Lições */}
            {activeTab === 'lessons' && (
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '2.5px solid #181818',
                  borderRadius: '16px',
                  padding: '1.5rem',
                  boxShadow: '5px 5px 0px #181818',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '1rem',
                    marginBottom: '1.25rem',
                  }}
                >
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 900, color: '#181818' }}>
                      Checklist de Atividades por Módulo
                    </h3>
                    <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.82rem', color: '#555555' }}>
                      Exibindo {filteredCatalogLessons.length} atividade(s) do filtro selecionado.
                    </p>
                  </div>

                  <select
                    aria-label="Filtrar por módulo"
                    value={selectedModuleFilter}
                    onChange={(e) => setSelectedModuleFilter(e.target.value)}
                    style={{
                      border: '2px solid #181818',
                      borderRadius: '10px',
                      padding: '0.5rem 0.85rem',
                      fontWeight: 800,
                      fontSize: '0.86rem',
                      backgroundColor: '#FEF3C7',
                      color: '#181818',
                      boxShadow: '2px 2px 0px #181818',
                      cursor: 'pointer',
                    }}
                  >
                    {courseModules.map((mod) => {
                      const stats = getModuleProgressStats(mod.category, completedLessonIds);
                      return (
                        <option key={mod.level} value={mod.category}>
                          {mod.displayName} ({stats.completed}/{stats.total} aulas)
                        </option>
                      );
                    })}
                    <option value="ALL">
                      Todos os módulos ({totalSequentialLessonsCount} aulas)
                    </option>
                  </select>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  {filteredCatalogLessons.map((lesson) => {
                    const completion = studentCompletions.get(lesson.id);
                    const isCurrentTarget = trailPosition.nextLessonInModule?.id === lesson.id;
                    const badgePalette = getModuleColors(lesson.category);

                    return (
                      <div
                        key={lesson.id}
                        style={{
                          border: isCurrentTarget
                            ? '2px solid #D97706'
                            : completion
                              ? '1.5px solid #86EFAC'
                              : '1.5px solid #E2D7C5',
                          backgroundColor: completion
                            ? '#F0FDF4'
                            : isCurrentTarget
                              ? '#FEF3C7'
                              : '#FDFBF7',
                          borderRadius: '10px',
                          padding: '0.85rem 1rem',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.4rem',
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
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                            {completion ? (
                              <CheckCircle2 size={18} color="#166534" />
                            ) : isCurrentTarget ? (
                              <Sparkles size={18} color="#D97706" />
                            ) : (
                              <Lock size={16} color="#888888" />
                            )}
                            <span style={{ fontWeight: 800, color: '#181818', fontSize: '0.92rem' }}>
                              {lesson.title}
                            </span>
                            <span
                              style={{
                                fontSize: '0.72rem',
                                fontWeight: 800,
                                padding: '0.14rem 0.6rem',
                                borderRadius: '999px',
                                backgroundColor: badgePalette.bg,
                                color: badgePalette.text,
                                border: '1px solid #181818',
                              }}
                            >
                              {lesson.category}
                            </span>
                          </div>

                          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#555555' }}>
                            {completion ? (
                              <span
                                style={{
                                  backgroundColor: '#DCFCE7',
                                  color: '#166534',
                                  padding: '0.18rem 0.6rem',
                                  borderRadius: '999px',
                                  fontWeight: 800,
                                }}
                              >
                                Concluída em {formatDate(completion.completedAt, true)}
                              </span>
                            ) : isCurrentTarget ? (
                              <span
                                style={{
                                  backgroundColor: '#FDE68A',
                                  color: '#92400E',
                                  padding: '0.18rem 0.6rem',
                                  borderRadius: '999px',
                                  fontWeight: 800,
                                }}
                              >
                                Atividade Atual (Em aberto)
                              </span>
                            ) : (
                              <span>Aguardando avanço</span>
                            )}
                          </div>
                        </div>

                        {completion?.feedback && (
                          <div
                            style={{
                              marginLeft: '1.65rem',
                              fontSize: '0.84rem',
                              color: '#333333',
                              backgroundColor: '#FFFFFF',
                              border: '1px solid #BBF7D0',
                              borderRadius: '8px',
                              padding: '0.45rem 0.75rem',
                              display: 'flex',
                              alignItems: 'flex-start',
                              gap: '0.45rem',
                            }}
                          >
                            <MessageSquare
                              size={14}
                              color="#166534"
                              style={{ marginTop: '3px', flexShrink: 0 }}
                            />
                            <span>"{completion.feedback}"</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Conteúdo da Aba 2: Provas e Notas */}
            {activeTab === 'exams' && (
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '2.5px solid #181818',
                  borderRadius: '16px',
                  padding: '1.5rem',
                  boxShadow: '5px 5px 0px #181818',
                }}
              >
                <h3
                  style={{
                    marginTop: 0,
                    marginBottom: '1.15rem',
                    fontSize: '1.15rem',
                    fontWeight: 900,
                    color: '#1E3A8A',
                  }}
                >
                  Provas Realizadas e Pendentes
                </h3>

                {studentExams.length === 0 ? (
                  <p style={{ color: '#555555', margin: 0 }}>
                    Nenhuma prova cadastrada para este aluno até o momento.
                  </p>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                      <thead>
                        <tr
                          style={{
                            backgroundColor: '#EFF6FF',
                            borderBottom: '2px solid #181818',
                            fontSize: '0.8rem',
                            color: '#1E3A8A',
                          }}
                        >
                          <th style={{ padding: '0.75rem' }}>PROVA / AVALIAÇÃO</th>
                          <th style={{ padding: '0.75rem' }}>PRAZO</th>
                          <th style={{ padding: '0.75rem' }}>SITUAÇÃO</th>
                          <th style={{ padding: '0.75rem' }}>DATA DE ENVIO</th>
                          <th style={{ padding: '0.75rem' }}>NOTA</th>
                        </tr>
                      </thead>
                      <tbody>
                        {studentExams.map((exam) => {
                          const sub = studentSubmissionsByAssignment.get(exam.id);
                          const isOverdue =
                            !sub && exam.dueDate && new Date(exam.dueDate).getTime() < Date.now();

                          return (
                            <tr
                              key={exam.id}
                              style={{ borderBottom: '1px solid #F4EFE6', fontSize: '0.9rem' }}
                            >
                              <td style={{ padding: '0.85rem 0.75rem', fontWeight: 800 }}>
                                {exam.title}
                              </td>
                              <td style={{ padding: '0.85rem 0.75rem', color: '#555555' }}>
                                {formatDate(exam.dueDate)}
                              </td>
                              <td style={{ padding: '0.85rem 0.75rem' }}>
                                {sub ? (
                                  <span
                                    style={{
                                      backgroundColor: '#DCFCE7',
                                      color: '#166534',
                                      border: '1px solid #166534',
                                      padding: '0.2rem 0.65rem',
                                      borderRadius: '999px',
                                      fontWeight: 800,
                                      fontSize: '0.78rem',
                                    }}
                                  >
                                    Realizada {sub.isLate ? '(com atraso)' : ''}
                                  </span>
                                ) : isOverdue ? (
                                  <span
                                    style={{
                                      backgroundColor: '#FEE2E2',
                                      color: '#DC2626',
                                      border: '1px solid #DC2626',
                                      padding: '0.2rem 0.65rem',
                                      borderRadius: '999px',
                                      fontWeight: 800,
                                      fontSize: '0.78rem',
                                    }}
                                  >
                                    Não realizada (Vencida)
                                  </span>
                                ) : (
                                  <span
                                    style={{
                                      backgroundColor: '#FEF3C7',
                                      color: '#92400E',
                                      border: '1px solid #92400E',
                                      padding: '0.2rem 0.65rem',
                                      borderRadius: '999px',
                                      fontWeight: 800,
                                      fontSize: '0.78rem',
                                    }}
                                  >
                                    Pendente
                                  </span>
                                )}
                              </td>
                              <td style={{ padding: '0.85rem 0.75rem', color: '#555555' }}>
                                {sub ? formatDate(sub.submittedAt, true) : '—'}
                              </td>
                              <td style={{ padding: '0.85rem 0.75rem' }}>
                                {sub && typeof sub.grade === 'number' ? (
                                  <span
                                    style={{
                                      backgroundColor: sub.grade >= 7 ? '#DCFCE7' : '#FEE2E2',
                                      color: sub.grade >= 7 ? '#166534' : '#DC2626',
                                      padding: '0.2rem 0.65rem',
                                      borderRadius: '8px',
                                      fontWeight: 900,
                                      fontSize: '0.95rem',
                                    }}
                                  >
                                    {sub.grade.toFixed(1)}
                                  </span>
                                ) : sub ? (
                                  <span
                                    style={{ fontSize: '0.8rem', color: '#92400E', fontWeight: 700 }}
                                  >
                                    Aguardando nota
                                  </span>
                                ) : (
                                  '—'
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Conteúdo da Aba 3: Tarefas */}
            {activeTab === 'assignments' && (
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '2.5px solid #181818',
                  borderRadius: '16px',
                  padding: '1.5rem',
                  boxShadow: '5px 5px 0px #181818',
                }}
              >
                <h3
                  style={{
                    marginTop: 0,
                    marginBottom: '1.15rem',
                    fontSize: '1.15rem',
                    fontWeight: 900,
                    color: '#115E59',
                  }}
                >
                  Histórico de Tarefas (Homework)
                </h3>

                {studentHomeworks.length === 0 ? (
                  <p style={{ color: '#555555', margin: 0 }}>
                    Nenhuma tarefa atribuída para este aluno até o momento.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {studentHomeworks.map((hw) => {
                      const sub = studentSubmissionsByAssignment.get(hw.id);
                      const isOverdue =
                        !sub && hw.dueDate && new Date(hw.dueDate).getTime() < Date.now();

                      return (
                        <div
                          key={hw.id}
                          style={{
                            border: '1.5px solid #E2D7C5',
                            backgroundColor: sub
                              ? '#F0FDFA'
                              : isOverdue
                                ? '#FFF1F2'
                                : '#FDFBF7',
                            borderRadius: '10px',
                            padding: '0.9rem 1.1rem',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: '0.75rem',
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#181818' }}>
                              {hw.title}
                            </div>
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.75rem',
                                fontSize: '0.8rem',
                                color: '#555555',
                                marginTop: '0.2rem',
                              }}
                            >
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.3rem',
                                }}
                              >
                                <Calendar size={13} /> Prazo: {formatDate(hw.dueDate)}
                              </span>
                              {sub && <span>• Entregue em {formatDate(sub.submittedAt, true)}</span>}
                            </div>
                            {sub?.professorFeedback && (
                              <div
                                style={{
                                  fontSize: '0.82rem',
                                  color: '#166534',
                                  marginTop: '0.35rem',
                                }}
                              >
                                <strong>Feedback do professor:</strong> {sub.professorFeedback}
                              </div>
                            )}
                          </div>

                          <div>
                            {sub ? (
                              <span
                                style={{
                                  backgroundColor: sub.isLate ? '#FEF3C7' : '#DCFCE7',
                                  color: sub.isLate ? '#92400E' : '#166534',
                                  border: '1.5px solid #181818',
                                  borderRadius: '999px',
                                  padding: '0.25rem 0.75rem',
                                  fontSize: '0.78rem',
                                  fontWeight: 800,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.35rem',
                                }}
                              >
                                <CheckCircle2 size={14} />
                                {sub.isLate ? 'Entregue com atraso' : 'Entregue no prazo'}
                              </span>
                            ) : isOverdue ? (
                              <span
                                style={{
                                  backgroundColor: '#FEE2E2',
                                  color: '#DC2626',
                                  border: '1.5px solid #181818',
                                  borderRadius: '999px',
                                  padding: '0.25rem 0.75rem',
                                  fontSize: '0.78rem',
                                  fontWeight: 800,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.35rem',
                                }}
                              >
                                <AlertTriangle size={14} />
                                Não entregue (Atrasada)
                              </span>
                            ) : (
                              <span
                                style={{
                                  backgroundColor: '#FEF3C7',
                                  color: '#92400E',
                                  border: '1.5px solid #181818',
                                  borderRadius: '999px',
                                  padding: '0.25rem 0.75rem',
                                  fontSize: '0.78rem',
                                  fontWeight: 800,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.35rem',
                                }}
                              >
                                <Clock size={14} />
                                Em aberto
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}