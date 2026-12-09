import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  AlertCircle,
  Clock,
  MessageSquare,
  Lock,
  Maximize2,
  X,
} from 'lucide-react';
import {
  COURSE_CATALOG,
  getLessonAccessInfo,
  getNextSequentialLesson,
  checkReachedMilestone,
  getModuleProgressStats,
  type MilestonePercent,
} from '../data/courseCatalog';
import { MilestoneCelebrationModal } from '../components/MilestoneCelebrationModal';
import { api } from '../api/client';

const MIN_FEEDBACK_LENGTH = 20;
const PROFESSOR_WHATSAPP_NUMBER = '5561998246030';

interface ModuleAccessResponse {
  maxUnlockedModuleLevel: number;
}

function isMeaningfulFeedback(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length < MIN_FEEDBACK_LENGTH) return false;

  // Bloqueia sequências repetitivas de um mesmo caractere (ex.: "00000000000000000000" ou "llllllllllll...")
  if (/^(.)\1+$/u.test(trimmed.replace(/\s+/g, ''))) {
    return false;
  }

  // Exige ao menos 3 palavras reais com letras (evita strings como "1321321321321321321321")
  const wordsWithLetters = trimmed
    .split(/\s+/)
    .filter((word) => /\p{L}{2,}/u.test(word));

  return wordsWithLetters.length >= 3;
}

function getEmbedSrc(embedContent: string): string {
  let src = embedContent.trim();

  if (src.includes('<')) {
    src =
      new DOMParser()
        .parseFromString(src, 'text/html')
        .querySelector('iframe')
        ?.getAttribute('src')
        ?.trim() ?? '';
  }

  if (!src) return '';

  try {
    const url = new URL(src, window.location.origin);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

export function LessonViewer() {
  const { lessonId } = useParams();
  const navigate = useNavigate();

  const material = COURSE_CATALOG.find((l) => l.id === lessonId);
  const isEbook = material?.category === 'E-books';
  const embedSrc =
    material && isEbook ? getEmbedSrc(material.embedUrl) : material?.embedUrl ?? '';
  const nextLesson = material ? getNextSequentialLesson(material) : null;

  const [isCompleted, setIsCompleted] = useState(false);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [timeLeft, setTimeLeft] = useState(60);
  const [feedback, setFeedback] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isCheckingAccess, setIsCheckingAccess] = useState(true);
  const [isEbookBlocked, setIsEbookBlocked] = useState(false);
  const [isReaderExpanded, setIsReaderExpanded] = useState(false);
  const [celebrationMilestone, setCelebrationMilestone] = useState<MilestonePercent | null>(null);

  // Reinicia estados e valida acesso/progresso sempre que a aula ou e-book (lessonId) mudar
  useEffect(() => {
    if (!material || !lessonId) {
      setIsCheckingAccess(false);
      return;
    }

    let isMounted = true;
    setIsCheckingAccess(true);
    setIsCompleted(false);
    setIsEbookBlocked(false);
    setCelebrationMilestone(null);
    setTimeLeft(isEbook ? 0 : 60);
    setFeedback('');
    setErrorMessage('');

    Promise.all([
      api.get<string[]>('/Lesson/progress/me').catch(() => ({ data: [] as string[] })),
      isEbook
        ? api.get<string[]>('/Ebook/access/me').catch(() => ({ data: [] as string[] }))
        : api
            .get<ModuleAccessResponse>('/Module/access/me')
            .catch(() => ({ data: { maxUnlockedModuleLevel: 1 } as ModuleAccessResponse })),
    ])
      .then(([progressRes, accessRes]) => {
        if (!isMounted) return;
        const currentCompleted = Array.isArray(progressRes.data) ? progressRes.data : [];
        setCompletedIds(currentCompleted);

        if (isEbook) {
          const allowedEbooks = Array.isArray(accessRes.data) ? accessRes.data : [];
          const hasAccess =
            allowedEbooks.includes('*') || allowedEbooks.includes(material.id);

          if (!hasAccess) {
            setIsEbookBlocked(true);
            return;
          }
        } else {
          const moduleData = accessRes.data as ModuleAccessResponse;
          const maxLevel =
            typeof moduleData?.maxUnlockedModuleLevel === 'number'
              ? moduleData.maxUnlockedModuleLevel
              : 1;

          const { isLocked } = getLessonAccessInfo(material, currentCompleted, maxLevel);
          if (isLocked) {
            navigate('/study-materials', { replace: true });
            return;
          }
        }

        if (currentCompleted.includes(material.id)) {
          setIsCompleted(true);
          setTimeLeft(0);
        }
      })
      .catch((err) => {
        console.error('Erro ao verificar progresso/acesso:', err);
      })
      .finally(() => {
        if (isMounted) setIsCheckingAccess(false);
      });

    return () => {
      isMounted = false;
    };
  }, [lessonId, material, isEbook, navigate]);

  useEffect(() => {
    if (!isReaderExpanded) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsReaderExpanded(false);
    };

    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isReaderExpanded]);

  // Temporizador de 60 segundos
  useEffect(() => {
    if (!isEbook && !isCheckingAccess && !isEbookBlocked && timeLeft > 0 && !isCompleted) {
      const timerId = setTimeout(() => setTimeLeft((prev) => prev - 1), 1000);
      return () => clearTimeout(timerId);
    }
  }, [isEbook, timeLeft, isCompleted, isCheckingAccess, isEbookBlocked]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const trimmedFeedbackLength = feedback.trim().length;
  const hasMinLength = trimmedFeedbackLength >= MIN_FEEDBACK_LENGTH;
  const hasValidFeedback = isMeaningfulFeedback(feedback);
  const canComplete =
    (isEbook || (timeLeft === 0 && hasValidFeedback)) &&
    !isCompleted &&
    !isSubmitting &&
    !isCheckingAccess &&
    !isEbookBlocked;

  const handleMarkAsCompleted = async () => {
    if (!lessonId || !material || !canComplete) return;

    setErrorMessage('');
    setIsSubmitting(true);

    try {
      await api.post(`/Lesson/catalog/${encodeURIComponent(lessonId)}/complete`, {
        feedback: feedback.trim(),
      });

      const updatedCompleted = completedIds.includes(lessonId)
        ? completedIds
        : [...completedIds, lessonId];

      setIsCompleted(true);

      // Verifica se atingiu marco de 25%, 50% ou 100% no módulo
      if (material.isSequential) {
        const reached = checkReachedMilestone(
          material.category,
          completedIds,
          updatedCompleted
        );
        if (reached) {
          const storageKey = `t4_milestone_${material.category}_${reached}`;
          if (!localStorage.getItem(storageKey)) {
            localStorage.setItem(storageKey, 'true');
            setCelebrationMilestone(reached);
          }
        }
      }

      setCompletedIds(updatedCompleted);
    } catch (err: unknown) {
      console.error('Erro ao marcar como concluída:', err);
      const apiMessage =
        typeof err === 'object' && err !== null && 'response' in err
          ? (err as { response?: { data?: { message?: string } | string } }).response?.data
          : undefined;

      const resolvedMessage =
        typeof apiMessage === 'string'
          ? apiMessage
          : apiMessage?.message ||
            'Não foi possível guardar o seu progresso. Verifique a ligação e tente novamente.';

      setErrorMessage(resolvedMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!material) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem' }}>
        <h2>Conteúdo não encontrado!</h2>
        <button onClick={() => navigate('/study-materials')}>Voltar à Biblioteca</button>
      </div>
    );
  }

  if (!isCheckingAccess && isEbookBlocked) {
    const whatsappUrl = `https://wa.me/${PROFESSOR_WHATSAPP_NUMBER}?text=${encodeURIComponent(
      `Olá, Prof. Henrique! Tenho interesse em adquirir o e-book "${material.title}" na plataforma T4 English.`
    )}`;

    return (
      <div style={{ maxWidth: '540px', margin: '3rem auto', padding: '0 1rem' }}>
        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '3px solid #181818',
            borderRadius: '18px',
            padding: '2.25rem 1.75rem',
            boxShadow: '7px 7px 0px #181818',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              width: '58px',
              height: '58px',
              borderRadius: '14px',
              backgroundColor: '#FEE2E2',
              border: '2.5px solid #181818',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1rem',
            }}
          >
            <Lock size={28} color="#E05A67" />
          </div>

          <h2 style={{ fontSize: '1.5rem', marginBottom: '0.6rem', color: '#181818' }}>
            E-book Bloqueado
          </h2>
          <p style={{ color: '#444444', lineHeight: 1.55, marginBottom: '1.5rem' }}>
            O material <strong>{material.title}</strong> é exclusivo e precisa ser adquirido com o{' '}
            <strong>Prof. Henrique Torquato</strong> para ser liberado na sua conta.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                backgroundColor: '#25D366',
                color: '#181818',
                border: '2.5px solid #181818',
                borderRadius: '10px',
                padding: '0.85rem 1.25rem',
                fontWeight: 800,
                textDecoration: 'none',
                boxShadow: '4px 4px 0px #181818',
              }}
            >
              Comprar Material pelo WhatsApp
            </a>

            <button
              type="button"
              onClick={() => navigate('/study-materials')}
              style={{
                backgroundColor: '#F4EFE6',
                color: '#181818',
                border: '2px solid #181818',
                borderRadius: '10px',
                padding: '0.75rem 1.25rem',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              Voltar para a Biblioteca
            </button>
          </div>
        </div>
      </div>
    );
  }

  const moduleStats = getModuleProgressStats(material.category, completedIds);

  return (
    <div
      style={{
        maxWidth: '950px',
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '1.5rem',
        paddingBottom: '3rem',
      }}
    >
      {/* CABEÇALHO DOODLE */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          marginBottom: '0.5rem',
        }}
      >
        <button
          type="button"
          onClick={() => navigate('/study-materials')}
          title="Voltar à Biblioteca"
          style={{
            position: 'absolute',
            left: 0,
            backgroundColor: '#FFFFFF',
            border: '3px solid #181818',
            borderRadius: '50%',
            width: '45px',
            height: '45px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: '3px 3px 0px #181818',
            transition: 'transform 0.1s',
          }}
          onMouseDown={(e) => (e.currentTarget.style.transform = 'translate(2px, 2px)')}
          onMouseUp={(e) => (e.currentTarget.style.transform = 'translate(0, 0)')}
        >
          <ArrowLeft size={24} color="#181818" style={{ marginLeft: '-2px' }} />
        </button>

        <div style={{ textAlign: 'center' }}>
          <h1
            style={{
              fontSize: '2.2rem',
              color: 'var(--text-main)',
              marginBottom: '0',
              textTransform: 'uppercase',
              textShadow: '2px 2px 0px #FFFFFF, -1px -1px 0px #FFFFFF',
            }}
          >
            {material.category === 'E-books' ? 'Leitura do E-book' : 'Conteúdo da Aula'}
          </h1>
        </div>
      </div>

      {/* TÍTULO DA AULA ESTILO "STICKER" */}
      <div style={{ display: 'flex', justifyContent: 'center', zIndex: 10 }}>
        <div
          style={{
            backgroundColor: '#F4EFE6',
            border: '3px solid #181818',
            borderRadius: '20px',
            padding: '0.5rem 1.5rem',
            boxShadow: '4px 4px 0px #181818',
            display: 'inline-block',
            transform: 'rotate(-1deg)',
          }}
        >
          <h2
            style={{
              fontSize: '1.2rem',
              color: '#181818',
              margin: 0,
              textTransform: 'uppercase',
              letterSpacing: '1px',
            }}
          >
            {material.title}
          </h2>
        </div>
      </div>

      {isEbook ? (
        <section className="ebook-reader" aria-label={`Leitura de ${material.title}`}>
          <div className="ebook-book-shell">
            <div className="ebook-book-cover">
              <div className="ebook-book-spine" aria-hidden="true" />
              <iframe
                loading="lazy"
                className="ebook-book-iframe"
                src={embedSrc}
                allowFullScreen
                title={material.title}
              />
            </div>
          </div>
          <div className="ebook-reader-actions">
            <button
              type="button"
              className="ebook-expand-button"
              onClick={() => setIsReaderExpanded(true)}
              aria-label="Ampliar leitura do e-book"
            >
              <Maximize2 size={18} />
              Ampliar leitura
            </button>
          </div>
          {isReaderExpanded && (
            <div
              className="ebook-expanded-backdrop"
              role="presentation"
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) setIsReaderExpanded(false);
              }}
            >
              <section
                className="ebook-expanded-panel"
                role="dialog"
                aria-modal="true"
                aria-label={`Leitura ampliada de ${material.title}`}
              >
                <header className="ebook-expanded-header">
                  <h2>{material.title}</h2>
                  <button
                    type="button"
                    className="ebook-close-button"
                    onClick={() => setIsReaderExpanded(false)}
                    aria-label="Fechar leitura ampliada"
                  >
                    <X size={22} />
                  </button>
                </header>
                <iframe
                  className="ebook-expanded-iframe"
                  src={embedSrc}
                  allowFullScreen
                  title={`${material.title} - leitura ampliada`}
                />
              </section>
            </div>
          )}
        </section>
      ) : (
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            border: '4px solid #181818',
            overflow: 'hidden',
            boxShadow: '10px 10px 0px #181818',
            marginTop: '-1rem',
          }}
        >
          <div
            style={{
              position: 'relative',
              width: '100%',
              height: 0,
              paddingTop: '56.25%',
              paddingBottom: 0,
              overflow: 'hidden',
              willChange: 'transform',
            }}
          >
            <iframe
              loading="lazy"
              style={{
                position: 'absolute',
                width: '100%',
                height: '100%',
                top: 0,
                left: 0,
                border: 'none',
                padding: 0,
                margin: 0,
              }}
              src={material.embedUrl}
              allowFullScreen
              title={material.title}
            />
          </div>
        </div>
      )}

      {/* CAMPO DE FEEDBACK OBRIGATÓRIO (EXIBIDO ANTES DE CONCLUIR) */}
      {!isEbook && !isCompleted && !isCheckingAccess && (
        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '3px solid #181818',
            borderRadius: '14px',
            padding: '1.5rem',
            boxShadow: '5px 5px 0px #181818',
            marginTop: '0.5rem',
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
            <label
              htmlFor="lesson-feedback"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontWeight: 800,
                fontSize: '1rem',
                color: '#181818',
              }}
            >
              <MessageSquare size={18} color="#E05A67" />
              <span>Feedback do Conteúdo (obrigatório para concluir)</span>
            </label>

            <span
              style={{
                fontSize: '0.8rem',
                fontWeight: 800,
                padding: '0.2rem 0.65rem',
                borderRadius: '999px',
                border: '1.5px solid #181818',
                backgroundColor: hasValidFeedback ? '#DCFCE7' : '#FEF3C7',
                color: hasValidFeedback ? '#166534' : '#92400E',
              }}
            >
              {trimmedFeedbackLength}/{MIN_FEEDBACK_LENGTH} caracteres mínimos
            </span>
          </div>

          <textarea
            id="lesson-feedback"
            rows={3}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Conte o que você aprendeu neste material, se teve alguma dúvida ou o que achou do conteúdo..."
            style={{
              width: '100%',
              boxSizing: 'border-box',
              border: '2px solid #181818',
              borderRadius: '10px',
              padding: '0.85rem',
              fontSize: '0.95rem',
              fontFamily: 'inherit',
              backgroundColor: '#FDFBF7',
              color: '#181818',
              resize: 'vertical',
              outline: 'none',
            }}
          />

          {hasMinLength && !hasValidFeedback && (
            <p
              style={{
                marginTop: '0.5rem',
                marginBottom: 0,
                fontSize: '0.82rem',
                fontWeight: 700,
                color: '#92400E',
              }}
            >
              Escreva uma frase real sobre a aula (mínimo de 3 palavras, sem repetir caracteres).
            </p>
          )}

        </div>
      )}
      {errorMessage && (
        <div
          role="alert"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            backgroundColor: '#FEE2E2',
            color: '#DC2626',
            border: '2px solid #DC2626',
            borderRadius: '8px',
            padding: '0.65rem 0.9rem',
            fontSize: '0.88rem',
            fontWeight: 700,
          }}
        >
          <AlertCircle size={17} />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* RODAPÉ E BOTÕES DE AÇÃO */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: '0.5rem',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        {/* Aviso de cópia */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            backgroundColor: '#FFFFFF',
            border: '2px solid #181818',
            padding: '0.55rem 1rem',
            borderRadius: '8px',
            boxShadow: '3px 3px 0px #F3B3B7',
          }}
        >
          <AlertCircle size={16} color="var(--brand-red)" />
          <p style={{ fontSize: '0.8rem', color: '#181818', margin: 0, fontWeight: 'bold' }}>
            Proibido a venda e cópia deste material.
          </p>
        </div>

        {/* Botões de Conclusão / Avançar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          {!isCompleted ? (
            <button
              type="button"
              onClick={handleMarkAsCompleted}
              disabled={!canComplete}
              style={{
                backgroundColor: canComplete ? 'var(--brand-red)' : '#FFFFFF',
                color: canComplete ? '#FFFFFF' : '#181818',
                border: canComplete ? '3px solid #181818' : '3px dashed #181818',
                padding: '0.95rem 1.75rem',
                borderRadius: '12px',
                cursor: canComplete ? 'pointer' : 'not-allowed',
                fontWeight: 'bold',
                fontSize: '1.05rem',
                boxShadow: canComplete ? '5px 5px 0px #181818' : 'none',
                display: 'flex',
                alignItems: 'center',
                gap: '0.7rem',
                transition: 'all 0.2s ease',
                fontFamily: 'var(--font-subtitle)',
                opacity: canComplete ? 1 : 0.75,
              }}
            >
              {!isEbook && timeLeft > 0 ? <Clock size={20} /> : <CheckCircle size={20} />}
              {isSubmitting
                ? 'Salvando...'
                : !isEbook && timeLeft > 0
                ? `Disponível em ${formatTime(timeLeft)}`
                : !isEbook && !hasValidFeedback
                ? `Preencha o feedback (${trimmedFeedbackLength}/${MIN_FEEDBACK_LENGTH})`
                : isEbook
                ? 'Marcar como Lido'
                : 'Marcar como Concluído'}
            </button>
          ) : (
            <>
              <div
                style={{
                  backgroundColor: '#DCFCE7',
                  color: '#166534',
                  border: '3px solid #166534',
                  padding: '0.85rem 1.4rem',
                  borderRadius: '12px',
                  fontWeight: 800,
                  fontSize: '1rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                }}
              >
                <CheckCircle size={20} />
                <span>Concluído!</span>
              </div>

              {nextLesson ? (
                <button
                  type="button"
                  onClick={() => navigate(`/lesson/${encodeURIComponent(nextLesson.id)}`)}
                  style={{
                    backgroundColor: '#181818',
                    color: '#FFFFFF',
                    border: '3px solid #181818',
                    padding: '0.9rem 1.65rem',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    fontWeight: 800,
                    fontSize: '1rem',
                    boxShadow: '4px 4px 0px #E05A67',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.6rem',
                    fontFamily: 'var(--font-subtitle)',
                  }}
                >
                  <span>Próximo Conteúdo</span>
                  <ArrowRight size={20} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/study-materials')}
                  style={{
                    backgroundColor: '#F4EFE6',
                    color: '#181818',
                    border: '3px solid #181818',
                    padding: '0.9rem 1.5rem',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    fontWeight: 800,
                    fontSize: '1rem',
                    boxShadow: '4px 4px 0px #181818',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.6rem',
                    fontFamily: 'var(--font-subtitle)',
                  }}
                >
                  <span>Voltar à Biblioteca</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Modal de Parabenização (25%, 50% e 100% do Módulo) */}
      {celebrationMilestone && (
        <MilestoneCelebrationModal
          milestone={celebrationMilestone}
          moduleName={material.category}
          completedCount={moduleStats.completed}
          totalCount={moduleStats.total}
          onClose={() => setCelebrationMilestone(null)}
        />
      )}
    </div>
  );
}