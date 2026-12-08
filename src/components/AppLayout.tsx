import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../api/client';
import {
  LogOut,
  LayoutDashboard,
  Users,
  UserCheck,
  FileText,
  PlayCircle,
  BookOpen,
  FileSpreadsheet,
  Award,
  Radar,
  CheckCircle2,
  ArrowRight,
  type LucideIcon,
} from 'lucide-react';

interface NavItemConfig {
  to: string;
  label: string;
  icon: LucideIcon;
  section: 'primary' | 'secondary';
  badgeCount?: number;
}

interface RadarSummary {
  pendingAssignments: number;
  pendingExams: number;
  loaded: boolean;
}

function getField(record: Record<string, unknown>, fieldName: string): unknown {
  const key = Object.keys(record).find((k) => k.toLowerCase() === fieldName.toLowerCase());
  return key === undefined ? undefined : record[key];
}

function isItemPending(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;

  const rawSubmitted =
    getField(record, 'isSubmitted') ??
    getField(record, 'submitted') ??
    getField(record, 'hasSubmitted') ??
    getField(record, 'isCompleted') ??
    getField(record, 'completed');

  if (typeof rawSubmitted === 'boolean') {
    return !rawSubmitted;
  }

  const nestedSubmission =
    getField(record, 'mySubmission') ??
    getField(record, 'submission') ??
    getField(record, 'attempt');

  if (typeof nestedSubmission === 'object' && nestedSubmission !== null) {
    return false;
  }

  const status = getField(record, 'status');
  if (typeof status === 'string') {
    const normalized = status.toLowerCase();
    if (
      normalized === 'submitted' ||
      normalized === 'graded' ||
      normalized === 'entregue' ||
      normalized === 'avaliada' ||
      normalized === 'completed' ||
      normalized === 'concluida' ||
      normalized === 'concluída'
    ) {
      return false;
    }
  }

  return true;
}

function getInitials(name?: string): string {
  if (!name || !name.trim()) return 'T4';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AppLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [hoveredPath, setHoveredPath] = useState<string | null>(null);
  const [routeProgress, setRouteProgress] = useState<number>(0);
  const [radar, setRadar] = useState<RadarSummary>({
    pendingAssignments: 0,
    pendingExams: 0,
    loaded: false,
  });

  // Barra de progresso rápida e não bloqueante a cada mudança de rota
  useEffect(() => {
    setRouteProgress(35);
    const step1 = window.setTimeout(() => setRouteProgress(82), 70);
    const step2 = window.setTimeout(() => setRouteProgress(100), 210);
    const reset = window.setTimeout(() => setRouteProgress(0), 420);

    return () => {
      window.clearTimeout(step1);
      window.clearTimeout(step2);
      window.clearTimeout(reset);
    };
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isProfessor = user?.role?.toUpperCase() === 'PROFESSOR';
  const dashboardPath = isProfessor ? '/dashboard/professor' : '/dashboard/student';

  useEffect(() => {
    if (isProfessor || !user) return;

    let cancelled = false;

    Promise.all([
      api.get<unknown>('/Assignment').catch(() => ({ data: null })),
      api.get<unknown>('/Exam').catch(() => ({ data: null })),
    ]).then(([assignmentsRes, examsRes]) => {
      if (cancelled) return;

      const assignmentsList = Array.isArray(assignmentsRes.data) ? assignmentsRes.data : [];
      const examsList = Array.isArray(examsRes.data) ? examsRes.data : [];

      setRadar({
        pendingAssignments: assignmentsList.filter(isItemPending).length,
        pendingExams: examsList.filter(isItemPending).length,
        loaded: Array.isArray(assignmentsRes.data) || Array.isArray(examsRes.data),
      });
    });

    return () => {
      cancelled = true;
    };
  }, [isProfessor, user, location.pathname]);

  const navItems: NavItemConfig[] = isProfessor
    ? [
        { to: dashboardPath, label: 'Dashboard', icon: LayoutDashboard, section: 'primary' },
        { to: '/students', label: 'Gerenciar Alunos', icon: Users, section: 'primary' },
        {
          to: '/student-performance',
          label: 'Desempenho por Aluno',
          icon: UserCheck,
          section: 'primary',
        },
        { to: '/assignments', label: 'Tarefas', icon: FileText, section: 'secondary' },
        { to: '/exams', label: 'Provas e Avaliações', icon: FileSpreadsheet, section: 'secondary' },
        { to: '/reports', label: 'Boletim', icon: Award, section: 'secondary' },
      ]
    : [
        { to: dashboardPath, label: 'Dashboard', icon: LayoutDashboard, section: 'primary' },
        { to: '/study-materials', label: 'Biblioteca de Aulas', icon: BookOpen, section: 'primary' },
        { to: '/dashboard/student/ipa', label: 'Tabela IPA', icon: PlayCircle, section: 'primary' },
        {
          to: '/assignments',
          label: 'Tarefas',
          icon: FileText,
          section: 'secondary',
          badgeCount: radar.pendingAssignments,
        },
        {
          to: '/exams',
          label: 'Provas e Avaliações',
          icon: FileSpreadsheet,
          section: 'secondary',
          badgeCount: radar.pendingExams,
        },
        { to: '/reports', label: 'Boletim', icon: Award, section: 'secondary' },
      ];

  const primaryItems = navItems.filter((item) => item.section === 'primary');
  const secondaryItems = navItems.filter((item) => item.section === 'secondary');
  const totalPendencies = radar.pendingAssignments + radar.pendingExams;

  const renderNavLink = (item: NavItemConfig) => {
    const Icon = item.icon;
    const isActive =
      location.pathname === item.to ||
      (item.to === '/study-materials' && location.pathname.startsWith('/lesson/')) ||
      (item.to === '/student-performance' && location.pathname.startsWith('/student-performance'));
    const isHovered = hoveredPath === item.to && !isActive;

    return (
      <Link
        key={item.to}
        to={item.to}
        onMouseEnter={() => setHoveredPath(item.to)}
        onMouseLeave={() => setHoveredPath(null)}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem',
          width: '100%',
          boxSizing: 'border-box',
          padding: '0.6rem 0.85rem',
          borderRadius: '12px',
          textDecoration: 'none',
          fontWeight: isActive ? 800 : 700,
          fontSize: '0.92rem',
          color: isActive ? '#FFFFFF' : '#181818',
          backgroundColor: isActive ? '#E05A67' : isHovered ? '#FFFFFF' : 'transparent',
          border: isActive
            ? '2px solid #181818'
            : isHovered
              ? '2px solid #181818'
              : '2px solid transparent',
          boxShadow: isActive
            ? '3px 3px 0px #181818'
            : isHovered
              ? '2px 2px 0px #181818'
              : 'none',
          transform: isHovered ? 'translateX(3px)' : 'translateX(0)',
          transition: 'all 0.16s ease',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
          <span
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              backgroundColor: isActive ? '#FFFFFF' : isHovered ? '#FEE2E2' : '#FFFFFF',
              border: '1.5px solid #181818',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              transition: 'background-color 0.16s ease',
            }}
          >
            <Icon size={17} color="#E05A67" strokeWidth={2.4} />
          </span>
          <span style={{ lineHeight: 1.2 }}>{item.label}</span>
        </div>

        {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
          <span
            style={{
              backgroundColor: isActive ? '#FFFFFF' : '#FEF3C7',
              color: '#181818',
              border: '1.5px solid #181818',
              borderRadius: '999px',
              fontSize: '0.72rem',
              fontWeight: 900,
              padding: '0.1rem 0.5rem',
              lineHeight: 1.3,
              flexShrink: 0,
            }}
          >
            {item.badgeCount}
          </span>
        )}
      </Link>
    );
  };

  const sectionLabelStyle: React.CSSProperties = {
    fontSize: '0.68rem',
    fontWeight: 900,
    textTransform: 'uppercase',
    letterSpacing: '1.1px',
    color: '#6B645C',
    padding: '0 0.5rem',
    marginBottom: '0.35rem',
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: 'var(--bg-light)' }}>
      <style>{`
        @keyframes t4PageFadeSlide {
          0% {
            opacity: 0;
            transform: translateY(7px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .t4-route-content {
          animation: t4PageFadeSlide 0.22s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
      `}</style>

      {/* Barra de progresso superior não bloqueante */}
      {routeProgress > 0 && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            height: '3.5px',
            zIndex: 9999,
            pointerEvents: 'none',
            backgroundColor: 'transparent',
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${routeProgress}%`,
              backgroundColor: '#E05A67',
              boxShadow: '0 0 8px rgba(224, 90, 103, 0.65)',
              transition: 'width 0.16s ease-out, opacity 0.2s ease',
              opacity: routeProgress === 100 ? 0.6 : 1,
            }}
          />
        </div>
      )}

      {/* Sidebar Lateral */}
      <aside
        style={{
          flex: '0 0 268px',
          backgroundColor: '#F4EFE6',
          color: '#181818',
          display: 'flex',
          flexDirection: 'column',
          borderRight: '2.5px solid #181818',
          position: 'sticky',
          top: 0,
          height: '100vh',
        }}
      >
        {/* Topo da Logo */}
        <div
          style={{
            padding: '0.5rem 1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderBottom: '2.5px solid #181818',
            backgroundColor: '#FFFFFF',
            flexShrink: 0,
          }}
        >
          <img
            src="/logo.png"
            alt="T4 English"
            style={{ height: '148px', objectFit: 'contain', mixBlendMode: 'multiply' }}
          />
        </div>

        {/* Links de Navegação Dinâmicos */}
        <nav
          aria-label="Menu principal"
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '1.15rem 1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.15rem',
          }}
        >
          <div>
            <div style={sectionLabelStyle}>{isProfessor ? 'Gestão' : 'Estudos'}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              {primaryItems.map(renderNavLink)}
            </div>
          </div>

          <div>
            <div style={sectionLabelStyle}>Avaliação</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              {secondaryItems.map(renderNavLink)}
            </div>
          </div>

          {/* Radar do Aluno: Resumo de Pendências */}
          {!isProfessor && radar.loaded && (
            <div
              style={{
                marginTop: 'auto',
                backgroundColor: totalPendencies > 0 ? '#FEF3C7' : '#DCFCE7',
                border: '2px solid #181818',
                borderRadius: '14px',
                padding: '0.9rem',
                boxShadow: '3px 3px 0px #181818',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  fontSize: '0.7rem',
                  fontWeight: 900,
                  textTransform: 'uppercase',
                  letterSpacing: '0.6px',
                  color: totalPendencies > 0 ? '#92400E' : '#166534',
                  marginBottom: '0.4rem',
                }}
              >
                {totalPendencies > 0 ? (
                  <Radar size={15} color="#D97706" strokeWidth={2.5} />
                ) : (
                  <CheckCircle2 size={15} color="#166534" strokeWidth={2.5} />
                )}
                <span>Radar do Aluno</span>
              </div>

              {totalPendencies > 0 ? (
                <>
                  <div
                    style={{
                      fontWeight: 900,
                      fontSize: '0.9rem',
                      color: '#181818',
                      marginBottom: '0.45rem',
                    }}
                  >
                    {totalPendencies === 1
                      ? 'Você tem 1 pendência:'
                      : `Você tem ${totalPendencies} pendências:`}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    {radar.pendingAssignments > 0 && (
                      <Link
                        to="/assignments"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          backgroundColor: '#FFFFFF',
                          border: '1.5px solid #181818',
                          borderRadius: '8px',
                          padding: '0.35rem 0.6rem',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          color: '#181818',
                          textDecoration: 'none',
                        }}
                      >
                        <span>
                          {radar.pendingAssignments}{' '}
                          {radar.pendingAssignments === 1 ? 'tarefa pendente' : 'tarefas pendentes'}
                        </span>
                        <ArrowRight size={13} />
                      </Link>
                    )}

                    {radar.pendingExams > 0 && (
                      <Link
                        to="/exams"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          backgroundColor: '#FFFFFF',
                          border: '1.5px solid #181818',
                          borderRadius: '8px',
                          padding: '0.35rem 0.6rem',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          color: '#181818',
                          textDecoration: 'none',
                        }}
                      >
                        <span>
                          {radar.pendingExams}{' '}
                          {radar.pendingExams === 1 ? 'prova disponível' : 'provas disponíveis'}
                        </span>
                        <ArrowRight size={13} />
                      </Link>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div
                    style={{
                      fontWeight: 900,
                      fontSize: '0.9rem',
                      color: '#166534',
                      marginBottom: '0.15rem',
                    }}
                  >
                    Tudo em dia!
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#14532D', lineHeight: 1.35 }}>
                    Nenhuma tarefa ou avaliação pendente no momento.
                  </div>
                </>
              )}
            </div>
          )}
        </nav>

        {/* Perfil do Utilizador & Sair */}
        <div
          style={{
            padding: '0.9rem 1rem',
            borderTop: '2.5px solid #181818',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.65rem',
            backgroundColor: '#FFFFFF',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '50%',
                backgroundColor: isProfessor ? '#181818' : '#E05A67',
                color: '#FFFFFF',
                border: '2px solid #181818',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 900,
                fontSize: '0.82rem',
                flexShrink: 0,
              }}
            >
              {getInitials(user?.name)}
            </div>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: '0.88rem',
                  fontWeight: 800,
                  color: '#181818',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {user?.name || 'Usuário'}
              </div>
              <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#6B645C' }}>
                {isProfessor ? 'Professor T4' : 'Aluno T4'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            title="Sair da conta"
            aria-label="Sair da conta"
            style={{
              backgroundColor: '#FEE2E2',
              border: '2px solid #181818',
              borderRadius: '9px',
              boxShadow: '2px 2px 0px #181818',
              color: '#181818',
              cursor: 'pointer',
              width: '36px',
              height: '36px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <LogOut size={17} color="#E05A67" strokeWidth={2.5} />
          </button>
        </div>
      </aside>

      {/* Conteúdo Principal com micro-transição suave por rota */}
      <main
        style={{
          flex: 1,
          minWidth: 0,
          padding: '2rem',
          overflowY: 'auto',
          backgroundImage: 'url("/fundo-ipa.png")',
          backgroundRepeat: 'repeat',
          backgroundAttachment: 'fixed',
        }}
      >
        <div key={location.pathname} className="t4-route-content">
          {children}
        </div>
      </main>
    </div>
  );
}