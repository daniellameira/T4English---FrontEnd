import { useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../contexts/AuthContext';
import {
  formatScoreBr,
  GENERAL_CONCEPT_OPTIONS,
  getConceptMetadata,
  normalizeConceptCode,
  roundScore,
  type GeneralConceptCode,
  type SemesterReportItem,
} from '../utils/evaluationScale';
import { ReportCardSheet } from '../components/ReportCardSheet';
import {
  AlertTriangle,
  Award,
  Calculator,
  CheckCircle,
  Edit3,
  Eye,
  Plus,
  Search,
  Send,
  Trash2,
  User,
  X,
} from 'lucide-react';

interface StudentOption {
  id: string;
  name: string;
  email: string;
}

type SkillKey =
  | 'speaking'
  | 'listening'
  | 'reading'
  | 'writing'
  | 'pronunciation'
  | 'interpretation';

const SKILL_ROWS: { key: SkillKey; label: string }[] = [
  { key: 'speaking', label: 'FALA' },
  { key: 'listening', label: 'AUDIÇÃO' },
  { key: 'reading', label: 'LEITURA' },
  { key: 'writing', label: 'ESCRITA' },
  { key: 'pronunciation', label: 'PRONUNCIA' },
  { key: 'interpretation', label: 'INTERPRETAÇÃO' },
];

const SEMESTER_OPTIONS = [
  '2025.1',
  '2025.2',
  '2026.1',
  '2026.2',
  '2027.1',
  '2027.2',
  '2028.1',
  '2028.2',
];

const LEVEL_OPTIONS = [
  'FIRST STEP - LVL 01',
  'FIRST STEP - LVL 02',
  'BASIC - LVL 01',
  'BASIC - LVL 02',
  'INTERMEDIATE - LVL 01',
  'INTERMEDIATE - LVL 02',
  'UPPER INTERMEDIATE - LVL 01',
  'UPPER INTERMEDIATE - LVL 02',
  'ADVANCED - LVL 01',
  'ADVANCED - LVL 02',
];

function getDefaultPeriodBySemester(sem: string): { start: string; end: string } {
  const [yearStr, half] = sem.split('.');
  const year = yearStr || String(new Date().getFullYear());
  if (half === '1') {
    return { start: `${year}-01-15`, end: `${year}-06-30` };
  }
  return { start: `${year}-07-01`, end: `${year}-12-15` };
}

export function SemesterReports() {
  const { user } = useAuth();
  const isProfessor = user?.role?.toUpperCase() === 'PROFESSOR';

  const [reports, setReports] = useState<SemesterReportItem[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [loading, setLoading] = useState(true);

  // Filtro do Professor por Aluno
  const [selectedFilterStudentId, setSelectedFilterStudentId] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  const [bannerSuccess, setBannerSuccess] = useState('');
  const [bannerError, setBannerError] = useState('');

  // Visualização / Impressão
  const [viewingReport, setViewingReport] = useState<SemesterReportItem | null>(null);

  // Modal de Confirmação de Exclusão (Estilo Doodle)
  const [reportToDelete, setReportToDelete] = useState<SemesterReportItem | null>(null);
  const [deletingReport, setDeletingReport] = useState(false);

  // Modal Criar / Editar Boletim (Professor)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingReport, setEditingReport] = useState<SemesterReportItem | null>(null);
  const [studentId, setStudentId] = useState('');
  const [semesterLabel, setSemesterLabel] = useState('2026.2');
  const [courseLevel, setCourseLevel] = useState('FIRST STEP - LVL 01');
  const [moduleHeaderTitle, setModuleHeaderTitle] = useState('FIRST STEP - NIVEL 1');

  // Nota exclusiva de Prova
  const [examsAverage, setExamsAverage] = useState('');
  const [approvalStatus, setApprovalStatus] = useState('APROVADO');

  // Matriz de Avaliação Geral (O | MB | B | R)
  const [skills, setSkills] = useState<Record<SkillKey, GeneralConceptCode | ''>>({
    speaking: '',
    listening: '',
    reading: '',
    writing: '',
    pronunciation: '',
    interpretation: '',
  });

  // Observações & Parabenizar (Página 1)
  const [professorRemarks, setProfessorRemarks] = useState('');
  const [praiseRemarks, setPraiseRemarks] = useState('');

  // Conteúdo Programático (Página 2)
  const [generalObjective, setGeneralObjective] = useState('');
  const [studiedTopics, setStudiedTopics] = useState('');
  const [extraTopics, setExtraTopics] = useState('');

  const [calculatingPreview, setCalculatingPreview] = useState(false);
  const [savingReport, setSavingReport] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    loadData();
  }, [isProfessor]);

  async function loadData() {
    setLoading(true);
    setBannerError('');
    try {
      const reportsRes = await api.get<SemesterReportItem[]>('/SemesterReport');
      setReports(Array.isArray(reportsRes.data) ? reportsRes.data : []);

      if (isProfessor) {
        const studentsRes = await api.get<StudentOption[]>('/SemesterReport/students');
        const list = Array.isArray(studentsRes.data) ? studentsRes.data : [];
        setStudents(list);
        if (list.length > 0 && !studentId) {
          setStudentId(list[0].id);
        }
      }
    } catch (err) {
      console.error('Erro ao carregar boletins:', err);
      setBannerError('Não foi possível carregar os boletins semestrais.');
    } finally {
      setLoading(false);
    }
  }

  // Prévia ao vivo baseada apenas na nota da prova
  const livePreview = useMemo(() => {
    const parsed = examsAverage !== '' ? Number(examsAverage.replace(',', '.')) : 0;
    const score = roundScore(Number.isNaN(parsed) ? 0 : parsed);
    return {
      score,
      concept: getConceptMetadata(score),
    };
  }, [examsAverage]);

  const handleToggleSkill = (skillKey: SkillKey, code: GeneralConceptCode) => {
    setSkills((prev) => ({
      ...prev,
      [skillKey]: prev[skillKey] === code ? '' : code,
    }));
  };

  const handleOpenCreateModal = () => {
    setEditingReport(null);
    if (selectedFilterStudentId !== 'ALL') {
      setStudentId(selectedFilterStudentId);
    } else if (students.length > 0 && !studentId) {
      setStudentId(students[0].id);
    }
    setSemesterLabel('2026.2');
    setCourseLevel('FIRST STEP - LVL 01');
    setModuleHeaderTitle('FIRST STEP - NIVEL 1');
    setExamsAverage('');
    setApprovalStatus('APROVADO');
    setSkills({
      speaking: '',
      listening: '',
      reading: '',
      writing: '',
      pronunciation: '',
      interpretation: '',
    });
    setProfessorRemarks('');
    setPraiseRemarks('');
    setGeneralObjective('');
    setStudiedTopics('');
    setExtraTopics('');
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (rep: SemesterReportItem) => {
    setEditingReport(rep);
    setStudentId(rep.studentId);
    setSemesterLabel(rep.semesterLabel || '2026.2');
    setCourseLevel(rep.courseLevel || 'FIRST STEP - LVL 01');
    setModuleHeaderTitle(rep.moduleHeaderTitle || rep.courseLevel || 'FIRST STEP - NIVEL 1');
    setExamsAverage(
      rep.examsAverage !== null && rep.examsAverage !== undefined
        ? String(rep.examsAverage)
        : String(rep.finalScore ?? '')
    );
    setApprovalStatus(rep.approvalStatus || 'APROVADO');
    setSkills({
      speaking: normalizeConceptCode(rep.speakingConcept),
      listening: normalizeConceptCode(rep.listeningConcept),
      reading: normalizeConceptCode(rep.readingConcept),
      writing: normalizeConceptCode(rep.writingConcept),
      pronunciation: normalizeConceptCode(rep.pronunciationConcept),
      interpretation: normalizeConceptCode(rep.interpretationConcept),
    });
    setProfessorRemarks(rep.professorRemarks ?? '');
    setPraiseRemarks(rep.praiseRemarks ?? '');
    setGeneralObjective(rep.generalObjective ?? '');
    setStudiedTopics(rep.studiedTopics ?? '');
    setExtraTopics(rep.extraTopics ?? '');
    setFormError('');
    setIsModalOpen(true);
  };

  const handleCalculateFromSystem = async () => {
    if (!studentId) {
      setFormError('Selecione um aluno antes de puxar a nota.');
      return;
    }

    const { start, end } = getDefaultPeriodBySemester(semesterLabel);

    setCalculatingPreview(true);
    setFormError('');
    try {
      const res = await api.post('/SemesterReport/preview', {
        studentId,
        periodStart: start,
        periodEnd: end,
        homeworkWeightPct: 0,
        examsWeightPct: 100,
        oralParticipationGrade: null,
        countMissingAsZero: false,
      });

      const data = res.data;
      setExamsAverage(
        data.examsAverage !== null && data.examsAverage !== undefined
          ? String(data.examsAverage)
          : ''
      );
    } catch (err) {
      console.error('Erro ao puxar nota da prova:', err);
      setFormError('Não foi possível puxar a nota da prova do período.');
    } finally {
      setCalculatingPreview(false);
    }
  };

  const handleSaveReport = async (publish: boolean) => {
    setFormError('');
    setBannerSuccess('');

    if (!studentId) {
      setFormError('Selecione um aluno.');
      return;
    }
    if (!semesterLabel.trim()) {
      setFormError('Selecione o semestre.');
      return;
    }

    const parseNullableNumber = (raw: string) => {
      if (raw.trim() === '') return null;
      const n = Number(raw.replace(',', '.'));
      return Number.isNaN(n) ? null : n;
    };

    const parsedExam = parseNullableNumber(examsAverage);
    const { start, end } = getDefaultPeriodBySemester(semesterLabel);

    setSavingReport(true);
    try {
      const payload = {
        studentId,
        semesterLabel: semesterLabel.trim(),
        courseLevel: courseLevel.trim() || 'FIRST STEP - LVL 01',
        moduleHeaderTitle: moduleHeaderTitle.trim() || courseLevel.trim() || 'FIRST STEP',
        periodStart: editingReport?.periodStart?.split('T')[0] || start,
        periodEnd: editingReport?.periodEnd?.split('T')[0] || end,
        // Nota exclusiva da prova (sem tarefas)
        homeworkAverage: null,
        examsAverage: parsedExam,
        oralParticipationGrade: null,
        homeworkWeightPct: 0,
        examsWeightPct: 100,
        finalScore: parsedExam !== null ? roundScore(parsedExam) : 0,
        approvalStatus: approvalStatus || 'APROVADO',
        // Mantém valores padrão compatíveis com o schema da API
        totalHours: editingReport?.totalHours ?? 0,
        completedHours: editingReport?.completedHours ?? 0,
        makeupHours: editingReport?.makeupHours ?? 0,
        completedLessonsCount: editingReport?.completedLessonsCount ?? 0,
        totalLessonsCount: editingReport?.totalLessonsCount ?? 16,
        onTimeRatePct: editingReport?.onTimeRatePct ?? 100,
        // Avaliação Geral (O | MB | B | R)
        speakingConcept: skills.speaking || null,
        listeningConcept: skills.listening || null,
        readingConcept: skills.reading || null,
        writingConcept: skills.writing || null,
        pronunciationConcept: skills.pronunciation || null,
        interpretationConcept: skills.interpretation || null,
        // Observações, Parabenizar e Conteúdo da Página 2
        professorRemarks: professorRemarks.trim() || null,
        praiseRemarks: praiseRemarks.trim() || null,
        generalObjective: generalObjective.trim() || null,
        studiedTopics: studiedTopics.trim() || null,
        extraTopics: extraTopics.trim() || null,
        publish,
      };

      if (editingReport) {
        await api.put(`/SemesterReport/${editingReport.id}`, payload);
        setBannerSuccess(
          publish ? 'Boletim atualizado e publicado!' : 'Rascunho do boletim atualizado!'
        );
      } else {
        await api.post('/SemesterReport', payload);
        setBannerSuccess(
          publish ? 'Boletim publicado para o aluno!' : 'Rascunho do boletim salvo!'
        );
      }

      setIsModalOpen(false);
      await loadData();
    } catch (err) {
      console.error('Erro ao salvar boletim:', err);
      setFormError('Erro ao salvar o boletim semestral.');
    } finally {
      setSavingReport(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!reportToDelete) return;
    setDeletingReport(true);
    try {
      await api.delete(`/SemesterReport/${reportToDelete.id}`);
      setReports((prev) => prev.filter((item) => item.id !== reportToDelete.id));
      setBannerSuccess(
        `Boletim ${reportToDelete.semesterLabel} de ${reportToDelete.studentName} excluído com sucesso.`
      );
      setReportToDelete(null);
    } catch (err) {
      console.error('Erro ao excluir boletim:', err);
      setBannerError('Não foi possível excluir o boletim.');
      setReportToDelete(null);
    } finally {
      setDeletingReport(false);
    }
  };

  // Opções únicas de alunos que possuem boletim ou estão cadastrados
  const studentFilterOptions = useMemo(() => {
    const map = new Map<string, string>();
    students.forEach((s) => map.set(s.id, s.name));
    reports.forEach((r) => {
      if (!map.has(r.studentId)) {
        map.set(r.studentId, r.studentName);
      }
    });
    return Array.from(map.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }, [students, reports]);

  const filteredReports = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reports.filter((r) => {
      if (isProfessor && selectedFilterStudentId !== 'ALL') {
        if (r.studentId !== selectedFilterStudentId) return false;
      }
      if (!q) return true;
      return (
        r.studentName.toLowerCase().includes(q) ||
        r.semesterLabel.toLowerCase().includes(q) ||
        r.courseLevel.toLowerCase().includes(q)
      );
    });
  }, [reports, search, isProfessor, selectedFilterStudentId]);

  if (loading) {
    return <div style={{ padding: '2rem', fontWeight: 'bold' }}>Carregando boletins...</div>;
  }

  // Estilos compartilhados para alinhamento perfeito da grade O | MB | B | R
  const conceptGridTemplate = '1fr 52px 52px 52px 52px';

  const semesterSelectOptions = SEMESTER_OPTIONS.includes(semesterLabel)
    ? SEMESTER_OPTIONS
    : [semesterLabel, ...SEMESTER_OPTIONS];

  const levelSelectOptions = LEVEL_OPTIONS.includes(courseLevel)
    ? LEVEL_OPTIONS
    : [courseLevel, ...LEVEL_OPTIONS];

  return (
    <div style={{ maxWidth: '1080px', margin: '0 auto', paddingBottom: '3rem' }}>
      {/* Cabeçalho */}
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <Award size={28} color="var(--brand-red)" />
            <h1 style={{ fontSize: '1.9rem', margin: 0 }}>
              {isProfessor ? 'Fechamento de Boletins Semestrais' : 'Meu Boletim Semestral'}
            </h1>
          </div>
          <p style={{ color: 'var(--text-muted)', margin: '0.3rem 0 0 0' }}>
            {isProfessor
              ? 'Filtre por aluno para acompanhar e emitir os boletins semestrais da T4 English.'
              : 'Visualize e imprima seu boletim semestral oficial da T4 English.'}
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
              fontWeight: 800,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              cursor: 'pointer',
            }}
          >
            <Plus size={18} /> Gerar Boletim
          </button>
        )}
      </div>

      {bannerSuccess && (
        <div
          role="status"
          style={{
            backgroundColor: '#DCFCE7',
            color: '#166534',
            border: '2px solid #181818',
            borderRadius: '10px',
            padding: '0.8rem 1rem',
            marginBottom: '1.25rem',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <CheckCircle size={18} /> {bannerSuccess}
        </div>
      )}

      {bannerError && (
        <div
          role="alert"
          style={{
            backgroundColor: '#FEE2E2',
            color: '#DC2626',
            border: '2px solid #181818',
            borderRadius: '10px',
            padding: '0.8rem 1rem',
            marginBottom: '1.25rem',
            fontWeight: 700,
          }}
        >
          {bannerError}
        </div>
      )}

      {/* Barra de Filtro por Aluno (Professor) + Busca */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: isProfessor ? 'minmax(230px, 300px) 1fr' : '1fr',
          gap: '0.75rem',
          marginBottom: '1.5rem',
        }}
      >
        {isProfessor && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              backgroundColor: '#FFFFFF',
              border: '2px solid #181818',
              borderRadius: '10px',
              padding: '0.5rem 0.75rem',
              boxShadow: '2px 2px 0px #181818',
            }}
          >
            <User size={18} color="var(--brand-red)" style={{ marginRight: '0.45rem', flexShrink: 0 }} />
            <select
              aria-label="Filtrar boletins por aluno"
              value={selectedFilterStudentId}
              onChange={(e) => setSelectedFilterStudentId(e.target.value)}
              style={{
                border: 'none',
                outline: 'none',
                width: '100%',
                fontSize: '0.92rem',
                fontWeight: 800,
                backgroundColor: 'transparent',
                color: '#181818',
                cursor: 'pointer',
              }}
            >
              <option value="ALL">Todos os alunos ({reports.length})</option>
              {studentFilterOptions.map((st) => {
                const count = reports.filter((r) => r.studentId === st.id).length;
                return (
                  <option key={st.id} value={st.id}>
                    {st.name} ({count})
                  </option>
                );
              })}
            </select>
          </div>
        )}

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            backgroundColor: '#FFFFFF',
            border: '2px solid #181818',
            borderRadius: '10px',
            padding: '0.55rem 0.85rem',
          }}
        >
          <Search size={18} color="#555" style={{ marginRight: '0.5rem', flexShrink: 0 }} />
          <input
            type="text"
            placeholder={
              isProfessor
                ? 'Buscar pelo nome do aluno, semestre ou nível...'
                : 'Buscar por semestre (ex: 2026.2) ou nível...'
            }
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ border: 'none', outline: 'none', width: '100%', fontSize: '0.92rem' }}
          />
        </div>
      </div>

      {/* Lista de Boletins */}
      {filteredReports.length > 0 ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))',
            gap: '1.25rem',
          }}
        >
          {filteredReports.map((rep) => {
            const examScore = rep.examsAverage ?? rep.finalScore;
            const meta = getConceptMetadata(examScore);
            return (
              <div
                key={rep.id}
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
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.5rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <span
                    style={{
                      backgroundColor: '#F4EFE6',
                      border: '1.5px solid #181818',
                      borderRadius: '999px',
                      padding: '0.2rem 0.7rem',
                      fontSize: '0.78rem',
                      fontWeight: 800,
                    }}
                  >
                    {rep.semesterLabel} • {rep.courseLevel}
                  </span>

                  {isProfessor && (
                    <span
                      style={{
                        backgroundColor: rep.status === 'Published' ? '#DCFCE7' : '#FEF3C7',
                        color: rep.status === 'Published' ? '#166534' : '#92400E',
                        border: '1.5px solid #181818',
                        borderRadius: '999px',
                        padding: '0.15rem 0.6rem',
                        fontSize: '0.74rem',
                        fontWeight: 800,
                      }}
                    >
                      {rep.status === 'Published' ? 'Publicado' : 'Rascunho'}
                    </span>
                  )}
                </div>

                <div>
                  <h3 style={{ margin: 0, fontSize: '1.15rem' }}>{rep.studentName}</h3>
                </div>

                {/* Destaque da Avaliação Prova 1 */}
                <div
                  style={{
                    backgroundColor: meta.bgColor,
                    color: meta.textColor,
                    border: `2px solid ${meta.borderColor}`,
                    borderRadius: '10px',
                    padding: '0.75rem 1rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase' }}>
                      Avaliação Prova 1
                    </div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 900 }}>
                      {rep.approvalStatus || 'APROVADO'}
                    </div>
                  </div>
                  <div style={{ fontSize: '1.35rem', fontWeight: 900 }}>
                    {formatScoreBr(examScore)}/10
                  </div>
                </div>

                {/* Ações */}
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: 'auto' }}>
                  <button
                    type="button"
                    onClick={() => setViewingReport(rep)}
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
                      gap: '0.4rem',
                    }}
                  >
                    <Eye size={16} /> Abrir Boletim / PDF
                  </button>

                  {isProfessor && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(rep)}
                        title="Editar Boletim"
                        style={{
                          backgroundColor: '#FEF08A',
                          border: '2px solid #181818',
                          borderRadius: '8px',
                          padding: '0.5rem',
                          cursor: 'pointer',
                        }}
                      >
                        <Edit3 size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setReportToDelete(rep)}
                        title="Excluir Boletim"
                        style={{
                          backgroundColor: '#FEE2E2',
                          border: '2px solid #181818',
                          borderRadius: '8px',
                          padding: '0.5rem',
                          cursor: 'pointer',
                        }}
                      >
                        <Trash2 size={16} color="#DC2626" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '2px dashed #181818',
            borderRadius: '14px',
            padding: '3rem 1.5rem',
            textAlign: 'center',
            color: 'var(--text-muted)',
          }}
        >
          {isProfessor
            ? selectedFilterStudentId !== 'ALL'
              ? 'Nenhum boletim encontrado para este aluno.'
              : 'Nenhum boletim gerado ainda. Clique em "Gerar Boletim" para preencher o modelo do semestre.'
            : 'Seu boletim semestral aparecerá aqui assim que o professor concluir e publicar o fechamento.'}
        </div>
      )}

      {/* Visualizador A4 / PDF (2 Páginas) */}
      {viewingReport && (
        <ReportCardSheet report={viewingReport} onClose={() => setViewingReport(null)} />
      )}

      {/* ===================================================================== */}
      {/* MODAL DE CONFIRMAÇÃO DE EXCLUSÃO (ESTILO DOODLE DO SITE)              */}
      {/* ===================================================================== */}
      {reportToDelete && (
        <div
          onClick={() => !deletingReport && setReportToDelete(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(24, 24, 24, 0.65)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '1rem',
            zIndex: 1150,
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-report-title"
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'relative',
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              border: '3px solid #181818',
              boxShadow: '7px 7px 0px #181818',
              padding: '1.75rem',
              width: '100%',
              maxWidth: '430px',
              textAlign: 'center',
            }}
          >
            <button
              type="button"
              disabled={deletingReport}
              onClick={() => setReportToDelete(null)}
              aria-label="Fechar confirmação"
              style={{
                position: 'absolute',
                top: '12px',
                right: '12px',
                backgroundColor: '#F4EFE6',
                border: '2px solid #181818',
                borderRadius: '8px',
                width: '30px',
                height: '30px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={16} />
            </button>

            <div
              style={{
                width: '54px',
                height: '54px',
                borderRadius: '14px',
                backgroundColor: '#FEE2E2',
                border: '2.5px solid #181818',
                boxShadow: '3px 3px 0px #181818',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1rem auto',
              }}
            >
              <AlertTriangle size={26} color="#DC2626" />
            </div>

            <h2
              id="delete-report-title"
              style={{ margin: '0 0 0.5rem 0', fontSize: '1.35rem', color: '#181818' }}
            >
              Excluir Boletim Semestral?
            </h2>

            <p style={{ margin: '0 0 1.25rem 0', fontSize: '0.92rem', color: '#444444', lineHeight: 1.5 }}>
              Tem certeza que deseja excluir permanentemente o boletim{' '}
              <strong>{reportToDelete.semesterLabel}</strong> do(a) aluno(a){' '}
              <strong>{reportToDelete.studentName}</strong>? Esta ação não poderá ser desfeita.
            </p>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                type="button"
                disabled={deletingReport}
                onClick={() => setReportToDelete(null)}
                style={{
                  flex: 1,
                  padding: '0.7rem 1rem',
                  borderRadius: '10px',
                  border: '2px solid #181818',
                  backgroundColor: '#F4EFE6',
                  color: '#181818',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                Cancelar
              </button>

              <button
                type="button"
                disabled={deletingReport}
                onClick={handleConfirmDelete}
                style={{
                  flex: 1,
                  padding: '0.7rem 1rem',
                  borderRadius: '10px',
                  border: '2px solid #181818',
                  boxShadow: '3px 3px 0px #181818',
                  backgroundColor: '#DC2626',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.4rem',
                }}
              >
                <Trash2 size={16} />
                {deletingReport ? 'Excluindo...' : 'Excluir Boletim'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL DO PROFESSOR: PREENCHIMENTO DO BOLETIM SEMESTRAL                */}
      {/* ===================================================================== */}
      {isModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(24, 24, 24, 0.65)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '1rem',
            zIndex: 1050,
          }}
        >
          <div
            style={{
              position: 'relative',
              backgroundColor: '#FFFFFF',
              borderRadius: '14px',
              border: '3px solid #181818',
              padding: '1.75rem',
              width: '100%',
              maxWidth: '740px',
              maxHeight: '92vh',
              overflowY: 'auto',
              boxShadow: '6px 6px 0px #181818',
            }}
          >
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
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

            <h2 style={{ marginTop: 0, marginBottom: '1rem' }}>
              {editingReport ? 'Editar Boletim Semestral' : 'Novo Boletim Semestral'}
            </h2>

            {formError && (
              <div
                role="alert"
                style={{
                  backgroundColor: '#FEE2E2',
                  color: '#DC2626',
                  border: '1.5px solid #DC2626',
                  padding: '0.65rem',
                  borderRadius: '8px',
                  marginBottom: '1rem',
                  fontWeight: 700,
                }}
              >
                {formError}
              </div>
            )}

            {/* 1. IDENTIFICAÇÃO: ALUNO, SEMESTRE (SELECT) E NÍVEL APLICADO (SELECT) */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))',
                gap: '0.75rem',
                marginBottom: '1rem',
              }}
            >
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                  Nome do Aluno
                </label>
                <select
                  disabled={Boolean(editingReport)}
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    borderRadius: '8px',
                    border: '2px solid #181818',
                    backgroundColor: '#FFFFFF',
                    fontWeight: 700,
                  }}
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                  Semestre
                </label>
                <select
                  value={semesterLabel}
                  onChange={(e) => setSemesterLabel(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    borderRadius: '8px',
                    border: '2px solid #181818',
                    backgroundColor: '#FFFFFF',
                    fontWeight: 700,
                  }}
                >
                  {semesterSelectOptions.map((sem) => (
                    <option key={sem} value={sem}>
                      {sem}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                  Nível Aplicado (Pág. 1)
                </label>
                <select
                  value={courseLevel}
                  onChange={(e) => setCourseLevel(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    borderRadius: '8px',
                    border: '2px solid #181818',
                    backgroundColor: '#FFFFFF',
                    fontWeight: 700,
                  }}
                >
                  {levelSelectOptions.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 2. NOTA DA PROVA E SITUAÇÃO FINAL (SEM DATAS E SEM HORAS) */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
                gap: '0.75rem',
                alignItems: 'end',
                marginBottom: '1.1rem',
                padding: '0.95rem',
                backgroundColor: '#FDFBF7',
                border: '2px solid #181818',
                borderRadius: '10px',
              }}
            >
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 800, marginBottom: '0.25rem' }}>
                  Avaliação Prova 1 (0–10)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="10"
                  value={examsAverage}
                  onChange={(e) => setExamsAverage(e.target.value)}
                  placeholder="Ex: 8.22"
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '0.55rem',
                    borderRadius: '8px',
                    border: '2px solid #181818',
                    fontWeight: 800,
                    backgroundColor: '#FFFFFF',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 800, marginBottom: '0.25rem' }}>
                  Situação Final
                </label>
                <select
                  value={approvalStatus}
                  onChange={(e) => setApprovalStatus(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    borderRadius: '8px',
                    border: '2px solid #181818',
                    backgroundColor: '#FFFFFF',
                    fontWeight: 800,
                  }}
                >
                  <option value="APROVADO">APROVADO</option>
                  <option value="EM RECUPERAÇÃO">EM RECUPERAÇÃO</option>
                  <option value="REPROVADO">REPROVADO</option>
                </select>
              </div>

              <button
                type="button"
                disabled={calculatingPreview}
                onClick={handleCalculateFromSystem}
                style={{
                  backgroundColor: '#181818',
                  color: '#FFFFFF',
                  border: '2px solid #181818',
                  borderRadius: '8px',
                  padding: '0.6rem 0.95rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.4rem',
                  height: '40px',
                }}
              >
                <Calculator size={16} />
                {calculatingPreview ? 'Buscando...' : 'Puxar Nota da Prova'}
              </button>
            </div>

            {/* 3. AVALIAÇÃO GERAL — SELEÇÃO INTERATIVA ALINHADA (O | MB | B | R) */}
            <div
              style={{
                backgroundColor: '#FAF4EC',
                border: '2.5px solid #181818',
                borderRadius: '12px',
                padding: '1rem 1.15rem',
                marginBottom: '1.1rem',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                  marginBottom: '0.75rem',
                }}
              >
                <span style={{ fontWeight: 900, fontSize: '1rem', color: '#181818' }}>
                  AVALIAÇÃO GERAL (Selecione O, MB, B ou R)
                </span>
                <span style={{ fontSize: '0.78rem', color: '#444444', fontWeight: 700 }}>
                  O: Ótimo • MB: Muito Bom • B: Bom • R: Regular
                </span>
              </div>

              {/* Cabeçalho com exatamente o mesmo padding e gridTemplateColumns das linhas */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: conceptGridTemplate,
                  alignItems: 'center',
                  padding: '0 0.75rem 0.45rem 0.75rem',
                  fontWeight: 900,
                  fontSize: '0.92rem',
                  color: '#181818',
                }}
              >
                <div style={{ textAlign: 'left' }}>Habilidade</div>
                {GENERAL_CONCEPT_OPTIONS.map((opt) => (
                  <div
                    key={opt.code}
                    title={opt.description}
                    style={{
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}
                  >
                    {opt.code}
                  </div>
                ))}
              </div>

              {/* Linhas clicáveis perfeitamente alinhadas */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {SKILL_ROWS.map((row) => {
                  const selectedCode = skills[row.key];
                  return (
                    <div
                      key={row.key}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: conceptGridTemplate,
                        alignItems: 'center',
                        backgroundColor: '#FFFFFF',
                        border: '1.5px solid #D6C7B2',
                        borderRadius: '8px',
                        padding: '0.45rem 0.75rem',
                      }}
                    >
                      <span style={{ fontWeight: 900, fontSize: '0.88rem', color: '#181818' }}>
                        {row.label}
                      </span>

                      {GENERAL_CONCEPT_OPTIONS.map((opt) => {
                        const isChecked = selectedCode === opt.code;
                        return (
                          <div
                            key={opt.code}
                            style={{
                              display: 'flex',
                              justifyContent: 'center',
                              alignItems: 'center',
                            }}
                          >
                            <button
                              type="button"
                              aria-label={`${row.label} - ${opt.code} (${opt.description})`}
                              aria-pressed={isChecked}
                              onClick={() => handleToggleSkill(row.key, opt.code)}
                              style={{
                                width: '32px',
                                height: '32px',
                                border: '2px solid #181818',
                                borderRadius: '4px',
                                backgroundColor: isChecked ? '#DCFCE7' : '#FAF4EC',
                                color: '#16A34A',
                                fontWeight: 900,
                                fontSize: '1.25rem',
                                lineHeight: 1,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                padding: 0,
                              }}
                            >
                              {isChecked ? '✕' : ''}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>

              <div
                style={{
                  marginTop: '0.75rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '0.84rem',
                  fontWeight: 800,
                  color: '#3B3734',
                }}
              >
                <span>Avaliação Prova 1: {formatScoreBr(livePreview.score)}/10</span>
                <span>Referência numérica: {livePreview.concept.label}</span>
              </div>
            </div>

            {/* 4. OBSERVAÇÕES E PARABENIZAR (PÁGINA 1) */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: '0.85rem',
                marginBottom: '1.1rem',
              }}
            >
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.82rem',
                    fontWeight: 800,
                    marginBottom: '0.3rem',
                  }}
                >
                  Observações (1 item por linha)
                </label>
                <textarea
                  rows={3}
                  value={professorRemarks}
                  onChange={(e) => setProfessorRemarks(e.target.value)}
                  placeholder={'Faltar menos\nFazer mais deveres de casa'}
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '0.6rem',
                    borderRadius: '8px',
                    border: '2px solid #181818',
                    fontFamily: 'inherit',
                  }}
                />
              </div>

              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.82rem',
                    fontWeight: 800,
                    marginBottom: '0.3rem',
                  }}
                >
                  Parabenizar (1 item por linha)
                </label>
                <textarea
                  rows={3}
                  value={praiseRemarks}
                  onChange={(e) => setPraiseRemarks(e.target.value)}
                  placeholder={'Criação de situações\nDesempenho\nlidar com situações do nível'}
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '0.6rem',
                    borderRadius: '8px',
                    border: '2px solid #181818',
                    fontFamily: 'inherit',
                  }}
                />
              </div>
            </div>

            {/* 5. CONTEÚDO PROGRAMÁTICO (PÁGINA 2 DO BOLETIM) */}
            <div
              style={{
                backgroundColor: '#FDFBF7',
                border: '2px solid #181818',
                borderRadius: '10px',
                padding: '0.95rem',
                marginBottom: '1.25rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem',
              }}
            >
              <div style={{ fontWeight: 900, fontSize: '0.92rem', color: '#181818' }}>
                Página 2 — Conteúdo Programático do Módulo
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700 }}>
                  Título do Módulo (Cabeçalho Pág. 2)
                </label>
                <input
                  type="text"
                  value={moduleHeaderTitle}
                  onChange={(e) => setModuleHeaderTitle(e.target.value)}
                  placeholder="Ex: INTERMEDIARIO - NIVEL 1 E 2"
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '0.5rem',
                    borderRadius: '6px',
                    border: '1.5px solid #181818',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700 }}>
                  Objetivo Geral
                </label>
                <textarea
                  rows={2}
                  value={generalObjective}
                  onChange={(e) => setGeneralObjective(e.target.value)}
                  placeholder="Complementar ao aluno vocabulários e situações de conexões de frases maiores relacionadas ao cotidiano..."
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '0.55rem',
                    borderRadius: '6px',
                    border: '1.5px solid #181818',
                    fontFamily: 'inherit',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700 }}>
                  Assuntos Estudados
                </label>
                <textarea
                  rows={3}
                  value={studiedTopics}
                  onChange={(e) => setStudiedTopics(e.target.value)}
                  placeholder="1. Apresentação inicial; 2. Ser educado em inglês; 3. Formas de dizer 'como vai você'..."
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '0.55rem',
                    borderRadius: '6px',
                    border: '1.5px solid #181818',
                    fontFamily: 'inherit',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700 }}>
                  Assuntos Extras
                </label>
                <textarea
                  rows={2}
                  value={extraTopics}
                  onChange={(e) => setExtraTopics(e.target.value)}
                  placeholder="1. Vocabulário - Árvore Genealógica; 2. Condições meteorológicas; 3. Aula Game..."
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '0.55rem',
                    borderRadius: '6px',
                    border: '1.5px solid #181818',
                    fontFamily: 'inherit',
                  }}
                />
              </div>
            </div>

            {/* Botões de Ação */}
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                disabled={savingReport}
                onClick={() => handleSaveReport(false)}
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
                Salvar Rascunho
              </button>

              <button
                type="button"
                disabled={savingReport}
                onClick={() => handleSaveReport(true)}
                style={{
                  flex: 1,
                  padding: '0.7rem',
                  borderRadius: '8px',
                  border: '2px solid #181818',
                  backgroundColor: 'var(--brand-red)',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.4rem',
                }}
              >
                <Send size={16} /> Publicar Boletim
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}