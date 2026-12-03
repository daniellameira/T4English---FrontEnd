import { Printer, X } from 'lucide-react';
import {
  formatScoreBr,
  normalizeConceptCode,
  type GeneralConceptCode,
  type SemesterReportItem,
} from '../utils/evaluationScale';

interface ReportCardSheetProps {
  report: SemesterReportItem;
  onClose: () => void;
}

const CONCEPT_COLUMNS: GeneralConceptCode[] = ['O', 'MB', 'B', 'R'];

function T4BadgeLogo({ size = 56 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-label="Logo T4 English"
      style={{ display: 'block', flexShrink: 0 }}
    >
      {/* Raios vermelhos/coral */}
      <line x1="22" y1="22" x2="10" y2="12" stroke="#E06D75" strokeWidth="3.2" strokeLinecap="round" />
      <line x1="16" y1="45" x2="3" y2="43" stroke="#E06D75" strokeWidth="3.2" strokeLinecap="round" />
      <line x1="22" y1="68" x2="9" y2="75" stroke="#E06D75" strokeWidth="3.2" strokeLinecap="round" />
      <line x1="78" y1="22" x2="90" y2="12" stroke="#E06D75" strokeWidth="3.2" strokeLinecap="round" />
      <line x1="84" y1="45" x2="97" y2="43" stroke="#E06D75" strokeWidth="3.2" strokeLinecap="round" />
      <line x1="78" y1="68" x2="91" y2="75" stroke="#E06D75" strokeWidth="3.2" strokeLinecap="round" />

      {/* Círculo central */}
      <circle cx="50" cy="46" r="26" fill="#141414" />
      <text
        x="50"
        y="55"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="25"
        fontWeight="900"
        fontStyle="italic"
        fontFamily="Comic Sans MS, Chalkboard SE, sans-serif"
      >
        T4
      </text>
      <text
        x="50"
        y="88"
        textAnchor="middle"
        fill="#141414"
        fontSize="14"
        fontWeight="700"
        fontStyle="italic"
        fontFamily="Georgia, serif"
      >
        English
      </text>
    </svg>
  );
}

function ProfessorSignatureSvg() {
  return (
    <svg
      width="135"
      height="38"
      viewBox="0 0 180 50"
      aria-hidden="true"
      style={{ display: 'block', margin: '0 auto -6px auto' }}
    >
      <path
        d="M22 36 C16 20, 32 8, 36 22 C39 32, 24 40, 44 26 C52 20, 46 37, 56 30 C64 24, 62 36, 74 28 C84 21, 96 24, 112 28 C126 31, 148 27, 158 22 C142 15, 86 15, 42 29"
        fill="none"
        stroke="#181818"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function parseBulletLines(raw: string | null | undefined, fallback: string[]): string[] {
  if (!raw || !raw.trim()) return fallback;
  const lines = raw
    .split('\n')
    .map((line) => line.replace(/^[\s•\-*]+/, '').trim())
    .filter(Boolean);
  return lines.length > 0 ? lines : fallback;
}

export function ReportCardSheet({ report, onClose }: ReportCardSheetProps) {
  const skillRows: { label: string; value: GeneralConceptCode | '' }[] = [
    { label: 'FALA', value: normalizeConceptCode(report.speakingConcept) },
    { label: 'AUDIÇÃO', value: normalizeConceptCode(report.listeningConcept) },
    { label: 'LEITURA', value: normalizeConceptCode(report.readingConcept) },
    { label: 'ESCRITA', value: normalizeConceptCode(report.writingConcept) },
    { label: 'PRONUNCIA', value: normalizeConceptCode(report.pronunciationConcept) },
    { label: 'INTERPRETAÇÃO', value: normalizeConceptCode(report.interpretationConcept) },
  ];

  const examScoreDisplay = formatScoreBr(report.examsAverage ?? report.finalScore);

  const observationItems = parseBulletLines(report.professorRemarks, [
    'Manter a frequência e dedicação nas atividades.',
  ]);
  const praiseItems = parseBulletLines(report.praiseRemarks, [
    'Participação e evolução ao longo do semestre.',
  ]);

  const approvalText = (report.approvalStatus || 'APROVADO').toUpperCase();
  const modulePage2Title = (report.moduleHeaderTitle || report.courseLevel || '').toUpperCase();

  const sheetBaseStyle: React.CSSProperties = {
    backgroundColor: '#FAF4EC',
    border: '2.5px solid #2B2B2B',
    width: '100%',
    maxWidth: '794px',
    minHeight: '1060px',
    margin: '0 auto',
    padding: '2.25rem 2.5rem 1.75rem 2.5rem',
    boxSizing: 'border-box',
    color: '#222222',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    boxShadow: '0 10px 30px rgba(0,0,0,0.25)',
  };

  return (
    <div
      className="report-print-overlay"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(20, 20, 20, 0.75)',
        zIndex: 1200,
        overflowY: 'auto',
        padding: '1.5rem 1rem 3rem 1rem',
      }}
    >
      {/* Estilos dedicados para impressão limpa em 2 folhas A4 */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .report-print-overlay,
          .report-print-overlay * {
            visibility: visible;
          }
          .report-print-overlay {
            position: static !important;
            background: transparent !important;
            padding: 0 !important;
            overflow: visible !important;
          }
          .no-print-toolbar {
            display: none !important;
          }
          .report-a4-page {
            box-shadow: none !important;
            margin: 0 auto !important;
            max-width: 100% !important;
            min-height: 277mm !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .report-page-break {
            page-break-after: always;
            break-after: page;
            margin-bottom: 0 !important;
          }
        }
      `}</style>

      {/* Barra de Ações (não sai na impressão) */}
      <div
        className="no-print-toolbar"
        style={{
          maxWidth: '794px',
          margin: '0 auto 1rem auto',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          backgroundColor: '#FFFFFF',
          border: '2.5px solid #181818',
          borderRadius: '12px',
          padding: '0.75rem 1.25rem',
          boxShadow: '4px 4px 0px #181818',
        }}
      >
        <span style={{ fontWeight: 800, fontSize: '0.95rem', color: '#181818' }}>
          Pré-visualização do Boletim Semestral (2 Páginas)
        </span>
        <div style={{ display: 'flex', gap: '0.6rem' }}>
          <button
            type="button"
            onClick={() => window.print()}
            style={{
              backgroundColor: 'var(--brand-red)',
              color: '#FFFFFF',
              border: '2px solid #181818',
              borderRadius: '8px',
              padding: '0.5rem 1rem',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
            }}
          >
            <Printer size={16} /> Imprimir / Salvar PDF
          </button>
          <button
            type="button"
            onClick={onClose}
            style={{
              backgroundColor: '#F4EFE6',
              color: '#181818',
              border: '2px solid #181818',
              borderRadius: '8px',
              padding: '0.5rem 0.85rem',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
            }}
          >
            <X size={16} /> Fechar
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* PÁGINA 1 — AVALIAÇÃO GERAL, HORAS, PROVA E ASSINATURAS                */}
      {/* ===================================================================== */}
      <div
        className="report-a4-page report-page-break"
        style={{ ...sheetBaseStyle, marginBottom: '2rem' }}
      >
        <div>
          {/* Cabeçalho */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              marginBottom: '1.75rem',
            }}
          >
            <div style={{ paddingLeft: '1.5rem', paddingTop: '0.25rem' }}>
              <h1
                style={{
                  fontFamily: 'Georgia, "Times New Roman", serif',
                  fontStyle: 'italic',
                  fontWeight: 700,
                  fontSize: '2.35rem',
                  lineHeight: 1.15,
                  color: '#3B3734',
                  margin: 0,
                  textAlign: 'center',
                }}
              >
                <span style={{ textDecoration: 'underline', textUnderlineOffset: '5px' }}>
                  Boletim
                </span>
                <br />
                <span style={{ textDecoration: 'underline', textUnderlineOffset: '5px' }}>
                  semestral
                </span>
              </h1>
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
              }}
            >
              <div
                style={{
                  fontFamily: '"Comic Sans MS", "Chalkboard SE", cursive, sans-serif',
                  fontWeight: 900,
                  fontSize: '1.45rem',
                  letterSpacing: '0.5px',
                  color: '#3B3734',
                  marginBottom: '0.15rem',
                }}
              >
                ESCOLA DE INGLÊS
              </div>
              <T4BadgeLogo size={74} />
            </div>
          </div>

          {/* Nome do Aluno */}
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              gap: '0.75rem',
              marginBottom: '1.15rem',
            }}
          >
            <span
              style={{
                fontFamily: 'Georgia, serif',
                fontSize: '1.05rem',
                color: '#3B3734',
              }}
            >
              Nome:
            </span>
            <div
              style={{
                flex: 1,
                borderBottom: '1.5px solid #9E978E',
                paddingBottom: '0.2rem',
                textAlign: 'center',
                fontWeight: 800,
                fontSize: '1.05rem',
                letterSpacing: '0.5px',
                color: '#2B2825',
                textTransform: 'uppercase',
              }}
            >
              {report.studentName}
            </div>
          </div>

          {/* Nível Aplicado */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.65rem',
              marginBottom: '1.15rem',
              flexWrap: 'wrap',
            }}
          >
            <span
              style={{
                fontWeight: 900,
                fontSize: '1.25rem',
                color: '#3B3734',
                letterSpacing: '0.4px',
              }}
            >
              NÍVEL APLICADO:
            </span>
            <span
              style={{
                backgroundColor: '#FFFFFF',
                padding: '0.35rem 0.95rem',
                fontWeight: 900,
                fontSize: '1.25rem',
                color: '#111111',
                letterSpacing: '0.5px',
                textTransform: 'uppercase',
              }}
            >
              {report.courseLevel}
            </span>
          </div>

          {/* Título Avaliação Geral + Legenda */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.85rem',
              marginBottom: '1rem',
            }}
          >
            <span
              style={{
                fontWeight: 900,
                fontSize: '1.3rem',
                color: '#3B3734',
                marginRight: '0.35rem',
              }}
            >
              AVALIAÇÃO GERAL:
            </span>

            <span style={{ fontSize: '0.95rem', fontFamily: 'Georgia, serif' }}>
              <strong>O</strong> ótimo
            </span>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.25rem',
                fontSize: '0.9rem',
                fontFamily: 'Georgia, serif',
                lineHeight: 1.05,
              }}
            >
              <strong>MB</strong>
              <span>
                muito
                <br />
                bom
              </span>
            </span>
            <span style={{ fontSize: '0.95rem', fontFamily: 'Georgia, serif' }}>
              <strong>B</strong> bom
            </span>
            <span style={{ fontSize: '0.95rem', fontFamily: 'Georgia, serif' }}>
              <strong>R</strong> Regular
            </span>
          </div>

          {/* Grade de Habilidades (Esquerda) + Nota da Prova & Observações (Direita) */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1.35fr 1fr',
              gap: '1.5rem',
              alignItems: 'start',
            }}
          >
            {/* Coluna Esquerda: Matriz O | MB | B | R */}
            <div>
              {/* Cabeçalho das colunas */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 44px 44px 44px 44px',
                  alignItems: 'center',
                  marginBottom: '0.45rem',
                  textAlign: 'center',
                  fontWeight: 900,
                  fontSize: '1rem',
                  color: '#3B3734',
                }}
              >
                <div />
                {CONCEPT_COLUMNS.map((col) => (
                  <div key={col}>{col}</div>
                ))}
              </div>

              {/* Linhas das 6 habilidades */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {skillRows.map((skill) => (
                  <div
                    key={skill.label}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 44px 44px 44px 44px',
                      alignItems: 'center',
                    }}
                  >
                    {/* Nome da habilidade + linha pontilhada */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        paddingRight: '0.35rem',
                      }}
                    >
                      <span
                        style={{
                          backgroundColor: '#FFFFFF',
                          padding: '0.25rem 0.55rem',
                          fontWeight: 900,
                          fontSize: '0.92rem',
                          color: '#111111',
                          textDecoration: skill.label === 'FALA' ? 'underline' : 'none',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {skill.label}
                      </span>
                      <div
                        style={{
                          flex: 1,
                          borderBottom: '3px dotted #2B2825',
                          marginLeft: '0.3rem',
                          height: '4px',
                        }}
                      />
                    </div>

                    {/* 4 Caixas de Seleção (O, MB, B, R) */}
                    {CONCEPT_COLUMNS.map((col) => {
                      const isChecked = skill.value === col;
                      return (
                        <div
                          key={col}
                          style={{
                            display: 'flex',
                            justifyContent: 'center',
                            alignItems: 'center',
                          }}
                        >
                          <div
                            style={{
                              width: '32px',
                              height: '32px',
                              border: '2.5px solid #181818',
                              backgroundColor: '#FAF4EC',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 900,
                              fontSize: '1.35rem',
                              color: '#16A34A',
                              lineHeight: 1,
                            }}
                          >
                            {isChecked ? '✕' : ''}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>

              {/* Situação Final (APROVADO) */}
              <div style={{ marginTop: '2rem', paddingLeft: '1.75rem' }}>
                <span
                  style={{
                    fontWeight: 900,
                    fontSize: '1.35rem',
                    color: approvalText === 'REPROVADO' ? '#DC2626' : '#3B3734',
                    textDecoration: 'underline',
                    textUnderlineOffset: '4px',
                    letterSpacing: '0.5px',
                  }}
                >
                  {approvalText}
                </span>
              </div>
            </div>

            {/* Coluna Direita: Avaliação Prova 1 + Observações + Parabenizar */}
            <div style={{ paddingTop: '0.5rem' }}>
              <div style={{ marginBottom: '1rem' }}>
                <div
                  style={{
                    fontWeight: 900,
                    fontSize: '0.96rem',
                    color: '#3B3734',
                    marginBottom: '0.15rem',
                  }}
                >
                  AVALIAÇÃO PROVA 1:
                </div>
                <div
                  style={{
                    fontWeight: 900,
                    fontSize: '1.35rem',
                    color: '#3B3734',
                    textDecoration: 'underline',
                    textUnderlineOffset: '4px',
                  }}
                >
                  {examScoreDisplay}/10
                </div>
              </div>

              <div style={{ marginBottom: '0.9rem' }}>
                <div
                  style={{
                    fontFamily: 'Georgia, serif',
                    fontStyle: 'italic',
                    fontWeight: 700,
                    fontSize: '1.35rem',
                    color: '#3B3734',
                    marginBottom: '0.35rem',
                  }}
                >
                  Observações:
                </div>
                <ul
                  style={{
                    margin: 0,
                    paddingLeft: '1.25rem',
                    fontFamily: 'Georgia, serif',
                    fontSize: '0.96rem',
                    lineHeight: 1.45,
                    color: '#4A4540',
                  }}
                >
                  {observationItems.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>

              <div>
                <div
                  style={{
                    fontWeight: 900,
                    fontSize: '0.96rem',
                    color: '#3B3734',
                    marginBottom: '0.25rem',
                  }}
                >
                  Parabenizar:
                </div>
                <ul
                  style={{
                    margin: 0,
                    paddingLeft: '1.25rem',
                    fontFamily: 'Georgia, serif',
                    fontSize: '0.96rem',
                    lineHeight: 1.45,
                    color: '#4A4540',
                  }}
                >
                  {praiseItems.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Rodapé de Assinaturas — Página 1 */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr auto 1fr',
            alignItems: 'end',
            gap: '1rem',
            marginTop: '1.5rem',
          }}
        >
          <div style={{ textAlign: 'center' }}>
            <ProfessorSignatureSvg />
            <div style={{ borderTop: '1.5px solid #9E978E', paddingTop: '0.35rem' }}>
              <div style={{ fontWeight: 900, fontSize: '0.82rem', color: '#3B3734' }}>
                ASSINATURA PROFESSOR
              </div>
              <div style={{ fontFamily: 'Georgia, serif', fontSize: '0.85rem', color: '#4A4540' }}>
                Henrique Torquato
              </div>
            </div>
          </div>

          <div style={{ paddingBottom: '0.15rem' }}>
            <T4BadgeLogo size={42} />
          </div>

          <div style={{ textAlign: 'center' }}>
            <div style={{ height: '32px' }} />
            <div style={{ borderTop: '1.5px solid #9E978E', paddingTop: '0.35rem' }}>
              <div style={{ fontWeight: 900, fontSize: '0.82rem', color: '#3B3734' }}>
                ASSINATURA ALUNO
              </div>
              <div style={{ fontSize: '0.85rem', visibility: 'hidden' }}>-</div>
            </div>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* PÁGINA 2 — OBJETIVO GERAL, ASSUNTOS ESTUDADOS E ASSUNTOS EXTRAS       */}
      {/* ===================================================================== */}
      <div className="report-a4-page" style={sheetBaseStyle}>
        <div>
          {/* Cabeçalho Página 2 */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              marginBottom: '1.25rem',
            }}
          >
            <div style={{ paddingLeft: '1.5rem', paddingTop: '0.25rem' }}>
              <h2
                style={{
                  fontFamily: 'Georgia, "Times New Roman", serif',
                  fontStyle: 'italic',
                  fontWeight: 700,
                  fontSize: '2.35rem',
                  lineHeight: 1.15,
                  color: '#3B3734',
                  margin: 0,
                  textAlign: 'center',
                }}
              >
                <span style={{ textDecoration: 'underline', textUnderlineOffset: '5px' }}>
                  Boletim
                </span>
                <br />
                <span style={{ textDecoration: 'underline', textUnderlineOffset: '5px' }}>
                  semestral
                </span>
              </h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <div
                style={{
                  fontFamily: '"Comic Sans MS", "Chalkboard SE", cursive, sans-serif',
                  fontWeight: 900,
                  fontSize: '1.45rem',
                  letterSpacing: '0.5px',
                  color: '#3B3734',
                  marginBottom: '0.15rem',
                }}
              >
                ESCOLA DE INGLÊS
              </div>
              <T4BadgeLogo size={74} />
            </div>
          </div>

          {/* Título do Módulo Centralizado */}
          <div style={{ textAlign: 'center', marginBottom: '1.35rem' }}>
            <span
              style={{
                backgroundColor: '#FFFFFF',
                padding: '0.35rem 1.1rem',
                fontWeight: 900,
                fontSize: '1.35rem',
                color: '#111111',
                textDecoration: 'underline',
                textUnderlineOffset: '4px',
                letterSpacing: '0.4px',
              }}
            >
              {modulePage2Title}
            </span>
          </div>

          {/* OBJETIVO GERAL */}
          <div style={{ marginBottom: '1.35rem' }}>
            <div
              style={{
                fontWeight: 900,
                fontSize: '1.08rem',
                color: '#3B3734',
                marginBottom: '0.4rem',
              }}
            >
              OBJETIVO GERAL:
            </div>
            <p
              style={{
                margin: 0,
                fontFamily: 'Georgia, serif',
                fontSize: '1.02rem',
                lineHeight: 1.5,
                color: '#3B3734',
                whiteSpace: 'pre-line',
              }}
            >
              {report.generalObjective?.trim() ||
                'Desenvolver vocabulário prático, estruturas gramaticais essenciais e segurança comunicativa em situações reais do cotidiano.'}
            </p>
          </div>

          {/* ASSUNTOS ESTUDADOS */}
          <div style={{ marginBottom: '1.35rem' }}>
            <div
              style={{
                fontWeight: 900,
                fontSize: '1.08rem',
                color: '#3B3734',
                marginBottom: '0.4rem',
              }}
            >
              ASSUNTOS ESTUDADOS:
            </div>
            <p
              style={{
                margin: 0,
                fontFamily: 'Georgia, serif',
                fontSize: '1rem',
                lineHeight: 1.52,
                color: '#3B3734',
                whiteSpace: 'pre-line',
              }}
            >
              {report.studiedTopics?.trim() ||
                'Conteúdos previstos no cronograma regular do módulo.'}
            </p>
          </div>

          {/* ASSUNTOS EXTRAS */}
          <div style={{ marginBottom: '1.5rem' }}>
            <div
              style={{
                fontWeight: 900,
                fontSize: '1.08rem',
                color: '#3B3734',
                marginBottom: '0.4rem',
              }}
            >
              ASSUNTOS EXTRAS:
            </div>
            <p
              style={{
                margin: 0,
                fontFamily: 'Georgia, serif',
                fontSize: '1rem',
                lineHeight: 1.5,
                color: '#3B3734',
                whiteSpace: 'pre-line',
              }}
            >
              {report.extraTopics?.trim() || 'Atividades complementares e práticas de conversação.'}
            </p>
          </div>
        </div>

        {/* Rodapé de Assinaturas — Página 2 (Professor, Responsável e Aluno) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr auto 1fr',
            alignItems: 'end',
            gap: '1rem',
            marginTop: '1.5rem',
          }}
        >
          <div style={{ textAlign: 'center', paddingBottom: '0.5rem' }}>
            <ProfessorSignatureSvg />
            <div style={{ borderTop: '1.5px solid #9E978E', paddingTop: '0.35rem' }}>
              <div style={{ fontWeight: 900, fontSize: '0.82rem', color: '#3B3734' }}>
                ASSINATURA PROFESSOR
              </div>
              <div style={{ fontFamily: 'Georgia, serif', fontSize: '0.85rem', color: '#4A4540' }}>
                Henrique Torquato
              </div>
            </div>
          </div>

          <div style={{ paddingBottom: '0.15rem' }}>
            <T4BadgeLogo size={42} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.4rem', textAlign: 'center' }}>
            <div>
              <div style={{ borderTop: '1.5px solid #9E978E', paddingTop: '0.3rem' }}>
                <div style={{ fontWeight: 900, fontSize: '0.82rem', color: '#3B3734' }}>
                  ASSINATURA RESPONSÁVEL
                </div>
              </div>
            </div>
            <div>
              <div style={{ borderTop: '1.5px solid #9E978E', paddingTop: '0.3rem' }}>
                <div style={{ fontWeight: 900, fontSize: '0.82rem', color: '#3B3734' }}>
                  ASSINATURA ALUNO
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}