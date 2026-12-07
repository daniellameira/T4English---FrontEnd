import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  BookMarked,
  PlayCircle,
  Search,
  Filter,
  CheckCircle,
  Lock,
  ShoppingBag,
  GraduationCap,
  X,
} from 'lucide-react';
import {
  COURSE_CATALOG,
  getLessonAccessInfo,
  getModuleLevel,
  isCategoryUnlocked,
  type CourseLesson,
} from '../data/courseCatalog';
import { api } from '../api/client';

const PROFESSOR_WHATSAPP_NUMBER = '5561998246030';

interface ModuleAccessResponse {
  maxUnlockedModuleLevel: number;
  unlockedModules?: string[];
}

function buildPurchaseWhatsAppUrl(ebookTitle: string) {
  const message = `Olá, Prof. Henrique! Tenho interesse em adquirir o e-book "${ebookTitle}" na plataforma T4 English.`;
  return `https://wa.me/${PROFESSOR_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

function WhatsAppIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.15 1.6 5.95L0 24l6.33-1.66a11.86 11.86 0 0 0 5.73 1.46h.01c6.56 0 11.9-5.34 11.9-11.9 0-3.18-1.24-6.17-3.45-8.42ZM12.07 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.76.99 1-3.66-.24-.38a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.9 7c0 5.45-4.44 9.89-9.88 9.89Zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.39-1.47-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.19 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35Z" />
    </svg>
  );
}

export function StudentMaterials() {
  const navigate = useNavigate();

  const categories = useMemo(() => {
    const uniqueCategories = new Set(COURSE_CATALOG.map((lesson) => lesson.category));
    return Array.from(uniqueCategories);
  }, []);

  const [activeCategory, setActiveCategory] = useState<string>(
    () => categories[0] ?? 'Módulo 1: First Step'
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const [unlockedEbooks, setUnlockedEbooks] = useState<string[]>([]);
  const [maxUnlockedModuleLevel, setMaxUnlockedModuleLevel] = useState<number>(1);
  const [isLoadingProgress, setIsLoadingProgress] = useState(true);
  const [selectedLockedEbook, setSelectedLockedEbook] = useState<CourseLesson | null>(null);

  useEffect(() => {
    let isMounted = true;

    Promise.all([
      api.get<string[]>('/Lesson/progress/me').catch((err) => {
        console.error('Erro ao buscar progresso:', err);
        return { data: [] as string[] };
      }),
      api.get<string[]>('/Ebook/access/me').catch((err) => {
        console.error('Erro ao buscar permissões de e-books:', err);
        return { data: [] as string[] };
      }),
      api.get<ModuleAccessResponse>('/Module/access/me').catch((err) => {
        console.error('Erro ao buscar nível de módulo:', err);
        return { data: { maxUnlockedModuleLevel: 1 } as ModuleAccessResponse };
      }),
    ])
      .then(([progressRes, ebooksRes, moduleRes]) => {
        if (!isMounted) return;
        const completed = Array.isArray(progressRes.data) ? progressRes.data : [];
        const level =
          typeof moduleRes.data?.maxUnlockedModuleLevel === 'number'
            ? moduleRes.data.maxUnlockedModuleLevel
            : 1;

        setCompletedLessons(completed);
        setUnlockedEbooks(Array.isArray(ebooksRes.data) ? ebooksRes.data : []);
        setMaxUnlockedModuleLevel(level);

        // Abre automaticamente no módulo atual do aluno (maior módulo liberado)
        const currentLevelCategory = categories.find(
          (cat) => getModuleLevel(cat) === level
        );
        if (currentLevelCategory) {
          setActiveCategory(currentLevelCategory);
        }
      })
      .finally(() => {
        if (isMounted) setIsLoadingProgress(false);
      });

    return () => {
      isMounted = false;
    };
  }, [categories]);

  const filteredLessons = useMemo(() => {
    return COURSE_CATALOG.filter((lesson) => {
      const matchesCategory = lesson.category === activeCategory;
      const searchLower = searchTerm.toLowerCase();
      const matchesSearch =
        lesson.title.toLowerCase().includes(searchLower) ||
        lesson.theme.toLowerCase().includes(searchLower);

      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, searchTerm]);

  const hasFullEbookAccess = unlockedEbooks.includes('*');
  const isActiveModuleUnlocked =
    isLoadingProgress || isCategoryUnlocked(activeCategory, maxUnlockedModuleLevel);

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', paddingBottom: '3rem' }}>
      {/* Cabeçalho */}
      <div style={{ marginBottom: '2rem' }}>
        <h1
          style={{
            fontSize: '2rem',
            color: 'var(--text-main)',
            marginBottom: '0.25rem',
            textTransform: 'uppercase',
          }}
        >
          Biblioteca de Aulas
        </h1>
        <p style={{ color: 'var(--text-muted)' }}>
          Explore os conteúdos, siga a trilha de estudos e acompanhe o seu progresso.
        </p>
      </div>

      {/* Área de Filtros e Pesquisa */}
      <div
        className="doodle-card"
        style={{
          backgroundColor: '#FDFBF7',
          padding: '1.5rem',
          marginBottom: '2rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.5rem',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            backgroundColor: '#FFFFFF',
            border: '2px solid #181818',
            borderRadius: '12px',
            padding: '0.5rem 1rem',
            boxShadow: '2px 2px 0px rgba(0,0,0,0.1)',
          }}
        >
          <Search size={20} color="#555" style={{ marginRight: '0.75rem' }} />
          <input
            type="text"
            placeholder={`Pesquisar em ${activeCategory}...`}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              border: 'none',
              outline: 'none',
              width: '100%',
              fontSize: '1rem',
              fontFamily: 'inherit',
              backgroundColor: 'transparent',
            }}
          />
        </div>

        <div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              marginBottom: '0.75rem',
              fontWeight: 'bold',
              fontSize: '0.9rem',
              color: '#181818',
            }}
          >
            <Filter size={16} /> Selecione o Módulo:
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
            {categories.map((category) => {
              const isActive = activeCategory === category;
              const categoryUnlocked =
                isLoadingProgress || isCategoryUnlocked(category, maxUnlockedModuleLevel);

              return (
                <button
                  key={category}
                  onClick={() => setActiveCategory(category)}
                  style={{
                    backgroundColor: isActive
                      ? '#181818'
                      : categoryUnlocked
                      ? '#FFFFFF'
                      : '#F4EFE6',
                    color: isActive
                      ? '#FFFFFF'
                      : categoryUnlocked
                      ? '#181818'
                      : '#555555',
                    border: '2px solid #181818',
                    borderRadius: '20px',
                    padding: '0.5rem 1rem',
                    fontWeight: 'bold',
                    fontSize: '0.9rem',
                    cursor: 'pointer',
                    boxShadow: isActive ? 'none' : '2px 2px 0px #181818',
                    transition: 'all 0.2s ease',
                    fontFamily: 'var(--font-subtitle)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    opacity: categoryUnlocked ? 1 : 0.85,
                  }}
                >
                  {!categoryUnlocked && <Lock size={14} />}
                  <span>{category}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Banner de Aviso quando o Módulo Selecionado está Bloqueado */}
      {!isActiveModuleUnlocked && (
        <div
          className="doodle-card"
          style={{
            backgroundColor: '#FEF3C7',
            border: '3px solid #181818',
            padding: '1.25rem 1.5rem',
            marginBottom: '1.75rem',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          <div
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '12px',
              backgroundColor: '#FFFFFF',
              border: '2px solid #181818',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <GraduationCap size={24} color="#92400E" />
          </div>
          <div style={{ flex: 1, minWidth: '220px' }}>
            <div style={{ fontWeight: 900, color: '#181818', fontSize: '1rem' }}>
              Módulo Bloqueado para o seu Nível Atual
            </div>
            <p style={{ margin: '0.2rem 0 0', color: '#444444', fontSize: '0.9rem' }}>
              Você pode visualizar a ementa das aulas abaixo, mas o acesso ao conteúdo deste
              módulo será liberado após a conclusão e aprovação do seu semestre atual com o
              professor.
            </p>
          </div>
        </div>
      )}

      {/* Grelha de Aulas e E-books */}
      {filteredLessons.length > 0 ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: '1.5rem',
          }}
        >
          {filteredLessons.map((lesson) => {
            const isEbook = lesson.category === 'E-books';
            const isCompleted = completedLessons.includes(lesson.id);

            const isEbookLocked =
              isEbook &&
              (isLoadingProgress ||
                (!hasFullEbookAccess && !unlockedEbooks.includes(lesson.id)));

            const accessInfo =
              !isEbook && !isLoadingProgress
                ? getLessonAccessInfo(lesson, completedLessons, maxUnlockedModuleLevel)
                : { isLocked: false, lockReason: undefined, prerequisiteTitle: undefined };

            const isModuleLocked = accessInfo.isLocked && accessInfo.lockReason === 'module';
            const isSequentialLocked =
              accessInfo.isLocked && accessInfo.lockReason === 'sequence';
            const isLocked = isEbookLocked || accessInfo.isLocked;

            const handleCardOrButtonClick = () => {
              if (isLoadingProgress) return;
              if (isEbookLocked) {
                setSelectedLockedEbook(lesson);
                return;
              }
              if (!accessInfo.isLocked) {
                navigate(`/lesson/${encodeURIComponent(lesson.id)}`);
              }
            };

            return (
              <div
                key={lesson.id}
                onClick={() => {
                  if (isEbookLocked) setSelectedLockedEbook(lesson);
                }}
                className="doodle-card"
                style={{
                  backgroundColor: isLocked ? '#F4EFE6' : '#FFFFFF',
                  padding: '1.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'transform 0.2s',
                  position: 'relative',
                  opacity: isLocked ? 0.92 : isCompleted ? 0.95 : 1,
                  cursor: isEbookLocked ? 'pointer' : 'default',
                }}
                onMouseEnter={(e) => {
                  if (!accessInfo.isLocked) {
                    e.currentTarget.style.transform = 'translateY(-5px)';
                  }
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                {/* Selo de Concluída */}
                {isCompleted && !isLocked && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '-12px',
                      right: '-12px',
                      backgroundColor: '#DCFCE7',
                      color: '#166534',
                      border: '3px solid #181818',
                      borderRadius: '50%',
                      width: '45px',
                      height: '45px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transform: 'rotate(15deg)',
                      boxShadow: '3px 3px 0px #181818',
                      zIndex: 10,
                    }}
                    title="Conteúdo já concluído!"
                  >
                    <CheckCircle size={24} strokeWidth={3} />
                  </div>
                )}

                {/* Selo de Bloqueado */}
                {isLocked && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '-12px',
                      right: '-12px',
                      backgroundColor: isEbookLocked ? '#FEE2E2' : '#FEF3C7',
                      color: isEbookLocked ? '#E05A67' : '#92400E',
                      border: '3px solid #181818',
                      borderRadius: '50%',
                      width: '45px',
                      height: '45px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '3px 3px 0px #181818',
                      zIndex: 10,
                    }}
                    title={
                      isEbookLocked
                        ? 'Material exclusivo — clique para saber como adquirir'
                        : isModuleLocked
                        ? 'Módulo bloqueado até aprovação no semestre atual'
                        : `Conclua "${accessInfo.prerequisiteTitle}" para liberar`
                    }
                  >
                    <Lock size={20} strokeWidth={2.5} />
                  </div>
                )}

                {/* Badges de Categoria / Exclusivo */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    flexWrap: 'wrap',
                    marginBottom: '1rem',
                  }}
                >
                  <span
                    style={{
                      display: 'inline-block',
                      backgroundColor: isLocked ? '#FFFFFF' : '#F4EFE6',
                      padding: '0.25rem 0.75rem',
                      borderRadius: '12px',
                      border: '1px solid #181818',
                      fontSize: '0.75rem',
                      fontWeight: 'bold',
                    }}
                  >
                    {lesson.category}
                  </span>

                  {isEbookLocked && (
                    <span
                      style={{
                        display: 'inline-block',
                        backgroundColor: '#FEF3C7',
                        color: '#92400E',
                        padding: '0.25rem 0.65rem',
                        borderRadius: '12px',
                        border: '1px solid #181818',
                        fontSize: '0.72rem',
                        fontWeight: 800,
                      }}
                    >
                      Material Exclusivo
                    </span>
                  )}
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '1rem',
                    marginBottom: '0.5rem',
                  }}
                >
                  <div
                    style={{
                      backgroundColor: isEbookLocked
                        ? '#FEE2E2'
                        : accessInfo.isLocked
                        ? '#E5E7EB'
                        : isCompleted
                        ? '#DCFCE7'
                        : '#FEE2E2',
                      width: '45px',
                      height: '45px',
                      borderRadius: '10px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: '2px solid #181818',
                      flexShrink: 0,
                    }}
                  >
                    {isLocked ? (
                      <Lock size={20} color={isEbookLocked ? '#E05A67' : '#4B5563'} />
                    ) : isEbook ? (
                      <BookMarked size={20} color={isCompleted ? '#166534' : 'var(--brand-red)'} />
                    ) : (
                      <BookOpen size={20} color={isCompleted ? '#166534' : 'var(--brand-red)'} />
                    )}
                  </div>
                  <div>
                    <h3
                      style={{
                        fontSize: '1.2rem',
                        color: '#181818',
                        marginBottom: '0.2rem',
                        lineHeight: '1.2',
                      }}
                    >
                      {lesson.title}
                    </h3>
                  </div>
                </div>

                <p style={{ color: '#555', fontSize: '0.9rem', marginBottom: '1.5rem', flex: 1 }}>
                  {isModuleLocked
                    ? `${lesson.theme} — Liberado após aprovação semestral.`
                    : isSequentialLocked && accessInfo.prerequisiteTitle
                    ? `Conclua "${accessInfo.prerequisiteTitle}" para desbloquear este conteúdo.`
                    : isEbookLocked
                    ? `${lesson.theme} — Clique para adquirir este material com o professor.`
                    : lesson.theme}
                </p>

                <button
                  type="button"
                  disabled={accessInfo.isLocked || isLoadingProgress}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCardOrButtonClick();
                  }}
                  style={{
                    backgroundColor: isEbookLocked
                      ? '#FEF3C7'
                      : accessInfo.isLocked
                      ? '#E5E7EB'
                      : isCompleted
                      ? '#FFFFFF'
                      : 'var(--brand-red)',
                    color: isEbookLocked
                      ? '#181818'
                      : accessInfo.isLocked
                      ? '#4B5563'
                      : isCompleted
                      ? '#181818'
                      : '#FFFFFF',
                    border: '2px solid #181818',
                    borderRadius: '8px',
                    padding: '0.75rem',
                    fontWeight: 'bold',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    width: '100%',
                    boxShadow: accessInfo.isLocked ? 'none' : '2px 2px 0px #181818',
                    cursor: accessInfo.isLocked || isLoadingProgress ? 'not-allowed' : 'pointer',
                    fontFamily: 'var(--font-subtitle)',
                  }}
                >
                  {isEbookLocked ? (
                    <>
                      <Lock size={17} color="#E05A67" /> Adquirir com o Professor
                    </>
                  ) : isModuleLocked ? (
                    <>
                      <Lock size={17} /> Módulo Bloqueado
                    </>
                  ) : isSequentialLocked ? (
                    <>
                      <Lock size={17} /> Aula Bloqueada
                    </>
                  ) : (
                    <>
                      <PlayCircle size={18} />{' '}
                      {isEbook
                        ? 'Acessar E-book'
                        : isCompleted
                        ? 'Revisar Aula'
                        : 'Estudar Aula'}
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div
          className="doodle-card"
          style={{ padding: '4rem 2rem', textAlign: 'center', backgroundColor: '#FFFFFF' }}
        >
          <Search size={48} color="#181818" style={{ opacity: 0.2, margin: '0 auto 1rem' }} />
          <h3 style={{ color: '#181818', marginBottom: '0.5rem' }}>Nenhuma aula encontrada</h3>
          <p style={{ color: '#555555', fontFamily: 'var(--font-subtitle)' }}>
            Tente procurar por outro termo ou limpe os filtros selecionados.
          </p>
        </div>
      )}

      {/* Modal de Aviso: E-book Bloqueado / Comprar Material com o Professor */}
      {selectedLockedEbook && (
        <div
          onClick={() => setSelectedLockedEbook(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(24, 24, 24, 0.65)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '1rem',
            zIndex: 1000,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'relative',
              backgroundColor: '#FFFFFF',
              border: '3px solid #181818',
              borderRadius: '18px',
              padding: '2rem 1.75rem',
              width: '100%',
              maxWidth: '470px',
              boxShadow: '7px 7px 0px #181818',
              textAlign: 'center',
            }}
          >
            <button
              type="button"
              onClick={() => setSelectedLockedEbook(null)}
              aria-label="Fechar aviso"
              style={{
                position: 'absolute',
                top: '14px',
                right: '14px',
                backgroundColor: '#F4EFE6',
                border: '2px solid #181818',
                borderRadius: '8px',
                width: '32px',
                height: '32px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={18} />
            </button>

            <div
              style={{
                width: '60px',
                height: '60px',
                borderRadius: '16px',
                backgroundColor: '#FEE2E2',
                border: '2.5px solid #181818',
                boxShadow: '3px 3px 0px #181818',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1.1rem',
              }}
            >
              <ShoppingBag size={28} color="#E05A67" />
            </div>

            <span
              style={{
                display: 'inline-block',
                backgroundColor: '#FEF3C7',
                color: '#92400E',
                border: '1.5px solid #181818',
                borderRadius: '999px',
                padding: '0.2rem 0.8rem',
                fontSize: '0.75rem',
                fontWeight: 800,
                textTransform: 'uppercase',
                marginBottom: '0.65rem',
              }}
            >
              Conteúdo Bloqueado
            </span>

            <h2
              style={{
                fontSize: '1.45rem',
                color: '#181818',
                margin: '0 0 0.65rem',
              }}
            >
              Adquira este E-book com o Professor
            </h2>

            <div
              style={{
                backgroundColor: '#FDFBF7',
                border: '2px dashed #181818',
                borderRadius: '12px',
                padding: '0.75rem 1rem',
                marginBottom: '1rem',
              }}
            >
              <div style={{ fontWeight: 800, fontSize: '1rem', color: '#181818' }}>
                {selectedLockedEbook.title}
              </div>
              <div style={{ fontSize: '0.82rem', color: '#555555', marginTop: '0.15rem' }}>
                Categoria: {selectedLockedEbook.theme}
              </div>
            </div>

            <p
              style={{
                color: '#444444',
                fontSize: '0.94rem',
                lineHeight: 1.55,
                margin: '0 0 1.5rem',
              }}
            >
              Os e-books da <strong>T4 English</strong> são materiais complementares exclusivos.
              Entre em contato com o <strong>Prof. Henrique Torquato</strong> para adquirir este
              material e liberar o acesso na sua conta!
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              <a
                href={buildPurchaseWhatsAppUrl(selectedLockedEbook.title)}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.55rem',
                  backgroundColor: '#25D366',
                  color: '#181818',
                  border: '2.5px solid #181818',
                  borderRadius: '10px',
                  padding: '0.85rem 1.25rem',
                  fontWeight: 800,
                  fontSize: '0.96rem',
                  textDecoration: 'none',
                  boxShadow: '4px 4px 0px #181818',
                }}
              >
                <WhatsAppIcon size={19} />
                <span>Comprar E-book pelo WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() => setSelectedLockedEbook(null)}
                style={{
                  backgroundColor: '#FFFFFF',
                  color: '#181818',
                  border: '2px solid #181818',
                  borderRadius: '10px',
                  padding: '0.7rem 1rem',
                  fontWeight: 800,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                }}
              >
                Voltar para a Biblioteca
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}