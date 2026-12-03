export type GeneralConceptCode = 'O' | 'MB' | 'B' | 'R';

export interface GeneralConceptOption {
  code: GeneralConceptCode;
  shortLabel: string;
  description: string;
  minScore: number;
  bgColor: string;
  textColor: string;
  borderColor: string;
}

export const GENERAL_CONCEPT_OPTIONS: GeneralConceptOption[] = [
  {
    code: 'O',
    shortLabel: 'O',
    description: 'Ótimo',
    minScore: 9.0,
    bgColor: '#DCFCE7',
    textColor: '#166534',
    borderColor: '#166534',
  },
  {
    code: 'MB',
    shortLabel: 'MB',
    description: 'Muito Bom',
    minScore: 7.5,
    bgColor: '#DBEAFE',
    textColor: '#1E40AF',
    borderColor: '#1E40AF',
  },
  {
    code: 'B',
    shortLabel: 'B',
    description: 'Bom',
    minScore: 6.0,
    bgColor: '#FEF3C7',
    textColor: '#92400E',
    borderColor: '#92400E',
  },
  {
    code: 'R',
    shortLabel: 'R',
    description: 'Regular',
    minScore: 0,
    bgColor: '#FEE2E2',
    textColor: '#991B1B',
    borderColor: '#991B1B',
  },
];

// Mantido para compatibilidade caso algum módulo importe EVALUATION_CONCEPTS
export const EVALUATION_CONCEPTS = GENERAL_CONCEPT_OPTIONS.map((c) => ({
  code: c.code,
  label: `${c.code} — ${c.description}`,
  bgColor: c.bgColor,
  textColor: c.textColor,
  borderColor: c.borderColor,
}));

export interface SemesterReportItem {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail?: string;
  semesterLabel: string;
  courseLevel: string;
  moduleHeaderTitle?: string | null;
  periodStart: string;
  periodEnd: string;

  // Nota exclusiva de prova (sem tarefas)
  examsAverage: number | null;
  finalScore: number;
  conceptLabel: string;
  approvalStatus?: string | null;

  // Carga horária (Página 1)
  totalHours?: number | null;
  completedHours?: number | null;
  makeupHours?: number | null;
  completedLessonsCount: number;
  totalLessonsCount: number;
  onTimeRatePct: number;

  // Avaliação Geral — 6 habilidades (O | MB | B | R)
  speakingConcept: string | null;
  listeningConcept: string | null;
  readingConcept: string | null;
  writingConcept: string | null;
  pronunciationConcept?: string | null;
  interpretationConcept?: string | null;

  // Observações e Parabenizar (Página 1)
  professorRemarks: string | null;
  praiseRemarks?: string | null;

  // Conteúdo Programático (Página 2)
  generalObjective?: string | null;
  studiedTopics?: string | null;
  extraTopics?: string | null;

  status: 'Draft' | 'Published' | string;
}

export function roundScore(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  if (value > 10) return 10;
  return Math.round(value * 100) / 100;
}

export function formatScoreBr(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '0.00';
  return roundScore(value).toFixed(2);
}

export function getConceptMetadata(score: number) {
  const safe = roundScore(score);
  const found =
    GENERAL_CONCEPT_OPTIONS.find((item) => safe >= item.minScore) ??
    GENERAL_CONCEPT_OPTIONS[GENERAL_CONCEPT_OPTIONS.length - 1];

  return {
    code: found.code,
    label: `${found.code} — ${found.description}`,
    description: found.description,
    bgColor: found.bgColor,
    textColor: found.textColor,
    borderColor: found.borderColor,
  };
}

export function normalizeConceptCode(raw: string | null | undefined): GeneralConceptCode | '' {
  if (!raw) return '';
  const clean = raw.trim().toUpperCase();
  if (clean === 'O' || clean.startsWith('O ') || clean.includes('ÓTIMO') || clean.includes('OTIMO') || clean.includes('EXCELENTE')) {
    return 'O';
  }
  if (clean === 'MB' || clean.startsWith('MB ') || clean.includes('MUITO BOM')) {
    return 'MB';
  }
  if (clean === 'B' || clean.startsWith('B ') || clean === 'BOM') {
    return 'B';
  }
  if (clean === 'R' || clean.startsWith('R ') || clean.includes('REGULAR') || clean.includes('DESENVOLVIMENTO')) {
    return 'R';
  }
  return '';
}