import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Volume2,
  Target,
  GraduationCap,
  LogIn,
  Sparkles,
  Compass,
} from 'lucide-react';

const WHATSAPP_URL =
  'https://wa.me/5561998246030?text=Ol%C3%A1!%20Gostaria%20de%20saber%20mais%20sobre%20as%20aulas%20de%20ingl%C3%AAs%20da%20T4%20English.';

function WhatsAppIcon({ size = 20 }: { size?: number }) {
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

interface FloatingIpaItem {
  symbol: string;
  word: string;
  top: string;
  left?: string;
  right?: string;
  color: string;
  rotate: string;
  delay: string;
  size: string;
  hideOnMobile?: boolean;
}

const ABOUT_FLOATING_IPA: FloatingIpaItem[] = [
  { symbol: '/ə/', word: 'about', top: '9%', left: '3%', color: '#E05A67', rotate: '-8deg', delay: '0s', size: '1.75rem' },
  { symbol: '/θ/', word: 'think', top: '14%', right: '3.5%', color: '#181818', rotate: '7deg', delay: '0.7s', size: '1.75rem' },
  { symbol: '/iː/', word: 'speak', top: '31%', left: '2.5%', color: '#181818', rotate: '6deg', delay: '1.2s', size: '1.65rem', hideOnMobile: true },
  { symbol: '/ŋ/', word: 'english', top: '36%', right: '2.5%', color: '#E05A67', rotate: '-7deg', delay: '0.4s', size: '1.75rem', hideOnMobile: true },
  { symbol: '/ʃ/', word: 'share', top: '56%', left: '3%', color: '#E05A67', rotate: '-6deg', delay: '1.5s', size: '1.7rem' },
  { symbol: '/ʤ/', word: 'journey', top: '61%', right: '3%', color: '#181818', rotate: '8deg', delay: '0.9s', size: '1.7rem' },
  { symbol: '/ɜː/', word: 'learn', top: '80%', left: '3.5%', color: '#181818', rotate: '5deg', delay: '1.7s', size: '1.7rem', hideOnMobile: true },
  { symbol: '/aɪ/', word: 'guide', top: '83%', right: '3.5%', color: '#E05A67', rotate: '-6deg', delay: '0.5s', size: '1.65rem', hideOnMobile: true },
];

function HeaderLogo() {
  return (
    <div
      style={{
        width: '108px',
        height: '68px',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <img
        src="/logo.png"
        alt="T4 English"
        style={{
          height: '100px',
          width: 'auto',
          maxWidth: 'none',
          objectFit: 'contain',
          mixBlendMode: 'multiply',
          flexShrink: 0,
          display: 'block',
        }}
      />
    </div>
  );
}

interface RevealOnScrollProps {
  children: ReactNode;
  delayMs?: number;
  style?: CSSProperties;
}

function RevealOnScroll({ children, delayMs = 0, style }: RevealOnScrollProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    if (!('IntersectionObserver' in window)) {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{
        opacity: isVisible ? 1 : 0,
        transform: isVisible ? 'translateY(0px) scale(1)' : 'translateY(26px) scale(0.985)',
        transition: `opacity 0.65s cubic-bezier(0.22, 1, 0.36, 1) ${delayMs}ms, transform 0.65s cubic-bezier(0.22, 1, 0.36, 1) ${delayMs}ms`,
        willChange: 'opacity, transform',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function About() {
  const [imgError, setImgError] = useState(false);
  const [speakingWord, setSpeakingWord] = useState<string | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const totalScrollable =
        document.documentElement.scrollHeight - window.innerHeight;
      if (totalScrollable <= 0) {
        setScrollProgress(0);
        return;
      }
      const pct = Math.min(100, Math.max(0, (window.scrollY / totalScrollable) * 100));
      setScrollProgress(pct);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const playPronunciation = (word: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = 'en-US';
    utterance.rate = 0.9;
    setSpeakingWord(word);
    utterance.onend = () => setSpeakingWord(null);
    utterance.onerror = () => setSpeakingWord(null);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        position: 'relative',
        overflowX: 'hidden',
        backgroundColor: '#FDFBF7',
        backgroundImage: 'url("/fundo-ipa.png")',
        backgroundRepeat: 'repeat',
        backgroundAttachment: 'fixed',
        color: '#181818',
        paddingBottom: '5rem',
      }}
    >
      <style>{`
        html {
          scroll-behavior: smooth;
        }
        @keyframes aboutDoodleFloat {
          0%, 100% {
            transform: translateY(0px) rotate(var(--rot, 0deg));
          }
          50% {
            transform: translateY(-12px) rotate(calc(var(--rot, 0deg) + 5deg));
          }
        }
        @keyframes aboutHeroEntrance {
          0% {
            opacity: 0;
            transform: translateY(22px) scale(0.985);
          }
          100% {
            opacity: 1;
            transform: translateY(0px) scale(1);
          }
        }
        .header-nav-link {
          text-decoration: none;
          color: #181818;
          font-weight: 700;
          font-size: 0.92rem;
          padding: 0.45rem 0.85rem;
          border-radius: 10px;
          border: 2px solid transparent;
          transition: background-color 0.15s ease, border-color 0.15s ease, transform 0.15s ease;
        }
        .header-nav-link:hover {
          background-color: #F4EFE6;
          border-color: #181818;
          transform: translateY(-2px);
        }
        .header-doodle-btn {
          transition: transform 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease;
        }
        .header-doodle-btn:hover {
          transform: translate(-2px, -2px);
          box-shadow: 5px 5px 0px #181818 !important;
        }
        .header-doodle-btn:active {
          transform: translate(1px, 1px);
          box-shadow: 1px 1px 0px #181818 !important;
        }
        .whatsapp-doodle-btn {
          transition: transform 0.16s ease, box-shadow 0.16s ease, background-color 0.16s ease;
        }
        .whatsapp-doodle-btn:hover {
          transform: translate(-2px, -2px);
          background-color: #1EBE5D !important;
          box-shadow: 6px 6px 0px #181818 !important;
        }
        .whatsapp-doodle-btn:active {
          transform: translate(1px, 1px);
          box-shadow: 2px 2px 0px #181818 !important;
        }
        .about-hero-1 {
          animation: aboutHeroEntrance 0.6s cubic-bezier(0.22, 1, 0.36, 1) 0.05s both;
        }
        .about-hero-2 {
          animation: aboutHeroEntrance 0.6s cubic-bezier(0.22, 1, 0.36, 1) 0.16s both;
        }
        .about-hero-3 {
          animation: aboutHeroEntrance 0.6s cubic-bezier(0.22, 1, 0.36, 1) 0.28s both;
        }
        .about-ipa-float {
          animation: aboutDoodleFloat 4.5s ease-in-out infinite;
          transition: transform 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease, opacity 0.2s ease;
        }
        .about-ipa-float:hover {
          animation-play-state: paused;
          transform: scale(1.16) !important;
          background-color: #FFFFFF !important;
          border-color: #181818 !important;
          box-shadow: 5px 5px 0px #181818 !important;
          opacity: 1 !important;
          z-index: 15;
        }
        .about-pillar-card {
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .about-pillar-card:hover {
          transform: translateY(-4px);
          box-shadow: 7px 7px 0px #181818 !important;
        }
        @media (max-width: 980px) {
          .header-center-links {
            display: none !important;
          }
        }
        @media (max-width: 1180px) {
          .about-ipa-float {
            opacity: 0.55 !important;
            padding: 0.3rem 0.6rem !important;
            font-size: 1.25rem !important;
          }
          .about-ipa-hide-mobile {
            display: none !important;
          }
        }
      `}</style>

      {/* Símbolos IPA Flutuantes */}
      {ABOUT_FLOATING_IPA.map((item, idx) => {
        const isPlaying = speakingWord === item.word;
        return (
          <button
            key={`${item.symbol}-${idx}`}
            type="button"
            onClick={() => playPronunciation(item.word)}
            title={`Ouvir exemplo: "${item.word}"`}
            className={`about-ipa-float${item.hideOnMobile ? ' about-ipa-hide-mobile' : ''}`}
            style={
              {
                position: 'absolute',
                top: item.top,
                left: item.left,
                right: item.right,
                '--rot': item.rotate,
                animationDelay: item.delay,
                backgroundColor: isPlaying ? '#FEF3C7' : 'rgba(255, 255, 255, 0.92)',
                border: '2.5px solid rgba(24, 24, 24, 0.65)',
                borderRadius: '16px',
                padding: '0.4rem 0.85rem',
                fontSize: item.size,
                fontWeight: 900,
                color: item.color,
                opacity: isPlaying ? 1 : 0.85,
                cursor: 'pointer',
                boxShadow: '3px 3px 0px rgba(24, 24, 24, 0.3)',
                zIndex: 2,
                fontFamily: 'serif',
              } as CSSProperties
            }
          >
            {item.symbol}
          </button>
        );
      })}

      {/* Barra Superior Estilo Doodle Flutuante */}
      <header
        style={{
          position: 'sticky',
          top: '12px',
          zIndex: 25,
          padding: '0 1.25rem',
          marginTop: '12px',
        }}
      >
        <div
          style={{
            maxWidth: '1120px',
            margin: '0 auto',
            backgroundColor: 'rgba(255, 255, 255, 0.96)',
            backdropFilter: 'blur(8px)',
            border: '3px solid #181818',
            borderRadius: '18px',
            boxShadow: '5px 5px 0px #181818',
            padding: '0.55rem 1.35rem',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '1rem',
              flexWrap: 'wrap',
            }}
          >
            {/* Esquerda: Logo */}
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <Link
                to="/"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  textDecoration: 'none',
                  color: '#181818',
                }}
              >
                <HeaderLogo />
              </Link>
            </div>

            {/* Centro: Navegação Rápida pela Página */}
            <nav
              className="header-center-links"
              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}
            >
              <a href="#nossa-historia" className="header-nav-link">
                História
              </a>
              <a href="#professor" className="header-nav-link">
                Professor
              </a>
              <a href="#metodologia" className="header-nav-link">
                Metodologia
              </a>
            </nav>

            {/* Direita: Cápsulas Principais */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <Link
                to="/nivelamento"
                className="header-doodle-btn"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  textDecoration: 'none',
                  color: '#181818',
                  fontWeight: 800,
                  fontSize: '0.92rem',
                  padding: '0.55rem 1.05rem',
                  borderRadius: '11px',
                  border: '2.5px solid #181818',
                  backgroundColor: '#FEF3C7',
                  boxShadow: '3px 3px 0px #181818',
                }}
              >
                <Compass size={16} color="#E05A67" /> Trilha & Nivelamento
              </Link>

              <Link
                to="/"
                className="header-doodle-btn"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  textDecoration: 'none',
                  color: '#181818',
                  fontWeight: 800,
                  fontSize: '0.92rem',
                  padding: '0.55rem 1.05rem',
                  borderRadius: '11px',
                  border: '2.5px solid #181818',
                  backgroundColor: '#F4EFE6',
                  boxShadow: '3px 3px 0px #181818',
                }}
              >
                <ArrowLeft size={16} color="#E05A67" /> Início
              </Link>

              <Link
                to="/login"
                className="header-doodle-btn"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  textDecoration: 'none',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  fontSize: '0.92rem',
                  padding: '0.55rem 1.25rem',
                  borderRadius: '11px',
                  border: '2.5px solid #181818',
                  backgroundColor: '#E05A67',
                  boxShadow: '3px 3px 0px #181818',
                }}
              >
                <LogIn size={16} /> Área do Aluno
              </Link>
            </div>
          </div>

          {/* Linha de progresso de leitura na base do header */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              bottom: 0,
              height: '4px',
              width: `${scrollProgress}%`,
              backgroundColor: '#E05A67',
              transition: 'width 0.1s ease-out',
            }}
          />
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main
        style={{
          position: 'relative',
          zIndex: 5,
          maxWidth: '1000px',
          margin: '0 auto',
          padding: '3rem 1.5rem 0',
        }}
      >
        {/* Hero / Cabeçalho */}
        <section
          id="nossa-historia"
          style={{
            textAlign: 'center',
            marginBottom: '3.5rem',
            scrollMarginTop: '110px',
          }}
        >
          <div
            className="about-hero-1"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              backgroundColor: '#F4EFE6',
              border: '2px solid #181818',
              borderRadius: '20px',
              padding: '0.35rem 1rem',
              fontSize: '0.85rem',
              fontWeight: 800,
              textTransform: 'uppercase',
              boxShadow: '3px 3px 0px #181818',
              marginBottom: '1rem',
            }}
          >
            <Sparkles size={16} color="#E05A67" /> Nossa História e Propósito
          </div>

          <h1
            className="about-hero-2"
            style={{
              fontSize: '2.5rem',
              color: '#181818',
              textTransform: 'uppercase',
              marginBottom: '1rem',
              textShadow: '2px 2px 0px #FFFFFF',
            }}
          >
            Quem Somos
          </h1>

          <p
            className="about-hero-3"
            style={{
              maxWidth: '720px',
              margin: '0 auto',
              fontSize: '1.1rem',
              lineHeight: '1.6',
              color: '#333333',
              backgroundColor: 'rgba(255, 255, 255, 0.9)',
              padding: '1.1rem 1.5rem',
              borderRadius: '14px',
              border: '2.5px solid #181818',
              boxShadow: '4px 4px 0px #181818',
            }}
          >
            A <strong>T4 English</strong> nasceu com o objetivo de tornar o
            aprendizado de inglês leve, estruturado e conectado à comunicação
            real — unindo prática fonética, materiais visuais interativos e
            acompanhamento próximo em cada etapa da evolução do aluno.
          </p>
        </section>

        {/* Seção do Professor */}
        <RevealOnScroll>
          <section
            id="professor"
            className="doodle-card"
            style={{
              backgroundColor: '#FFFFFF',
              border: '3px solid #181818',
              borderRadius: '16px',
              boxShadow: '8px 8px 0px #181818',
              padding: '2.5rem',
              marginBottom: '3.5rem',
              display: 'flex',
              alignItems: 'center',
              gap: '2.5rem',
              flexWrap: 'wrap',
              scrollMarginTop: '110px',
            }}
          >
            {/* Moldura da Foto do Professor */}
            <div
              style={{
                width: '210px',
                height: '210px',
                borderRadius: '16px',
                border: '3px solid #181818',
                backgroundColor: '#F4EFE6',
                boxShadow: '5px 5px 0px #E05A67',
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                margin: '0 auto',
              }}
            >
              {!imgError ? (
                <img
                  src="/professor.png"
                  alt="Prof. Henrique Torquato"
                  onError={() => setImgError(true)}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <div style={{ textAlign: 'center', padding: '1rem' }}>
                  <GraduationCap size={64} color="#181818" strokeWidth={1.75} />
                  <span
                    style={{
                      display: 'block',
                      marginTop: '0.5rem',
                      fontWeight: 800,
                      fontSize: '0.85rem',
                      color: '#181818',
                    }}
                  >
                    T4 TEACHER
                  </span>
                </div>
              )}
            </div>

            {/* Apresentação do Professor */}
            <div style={{ flex: 1, minWidth: '280px' }}>
              <span
                style={{
                  display: 'inline-block',
                  backgroundColor: '#FEE2E2',
                  color: '#E05A67',
                  border: '2px solid #181818',
                  borderRadius: '8px',
                  padding: '0.25rem 0.75rem',
                  fontSize: '0.8rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  marginBottom: '0.75rem',
                }}
              >
                Idealizador & Professor
              </span>

              <h2
                style={{
                  fontSize: '1.8rem',
                  color: '#181818',
                  marginBottom: '0.75rem',
                }}
              >
                Prof. Henrique Torquato
              </h2>

              <p
                style={{
                  color: '#444444',
                  lineHeight: '1.65',
                  marginBottom: '1rem',
                }}
              >
                Apaixonado pelo ensino de idiomas e pela clareza na comunicação,
                desenvolveu a metodologia da <strong>T4 English</strong> para
                eliminar o bloqueio na fala desde os primeiros passos (
                <em>First Step</em>).
              </p>

              <p style={{ color: '#444444', lineHeight: '1.65', margin: 0 }}>
                Com foco em pronúncia consciente através do alfabeto fonético
                (IPA), materiais exclusivos e atividades direcionadas, cada aula é
                pensada para que o aluno entenda a lógica do idioma sem depender
                apenas de memorização mecânica.
              </p>
            </div>
          </section>
        </RevealOnScroll>

        {/* Pilares da T4 English */}
        <section
          id="metodologia"
          style={{
            marginBottom: '3.5rem',
            scrollMarginTop: '110px',
          }}
        >
          <RevealOnScroll>
            <h2
              style={{
                textAlign: 'center',
                fontSize: '1.6rem',
                textTransform: 'uppercase',
                marginBottom: '2rem',
                textShadow: '2px 2px 0px #FFFFFF',
              }}
            >
              Como Funciona Nossa Metodologia
            </h2>
          </RevealOnScroll>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '1.5rem',
            }}
          >
            <RevealOnScroll delayMs={0}>
              <div
                className="doodle-card about-pillar-card"
                style={{
                  height: '100%',
                  backgroundColor: '#FFFFFF',
                  border: '3px solid #181818',
                  borderRadius: '12px',
                  padding: '1.75rem',
                  boxShadow: '5px 5px 0px #181818',
                }}
              >
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '10px',
                    backgroundColor: '#FEE2E2',
                    border: '2px solid #181818',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '1rem',
                  }}
                >
                  <Volume2 size={24} color="#E05A67" />
                </div>
                <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>
                  Pronúncia com IPA
                </h3>
                <p
                  style={{
                    color: '#555555',
                    fontSize: '0.95rem',
                    lineHeight: '1.5',
                    margin: 0,
                  }}
                >
                  Tabela fonética interativa integrada à plataforma para você
                  ouvir, comparar e dominar os sons reais do inglês.
                </p>
              </div>
            </RevealOnScroll>

            <RevealOnScroll delayMs={100}>
              <div
                className="doodle-card about-pillar-card"
                style={{
                  height: '100%',
                  backgroundColor: '#FFFFFF',
                  border: '3px solid #181818',
                  borderRadius: '12px',
                  padding: '1.75rem',
                  boxShadow: '5px 5px 0px #181818',
                }}
              >
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '10px',
                    backgroundColor: '#F4EFE6',
                    border: '2px solid #181818',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '1rem',
                  }}
                >
                  <BookOpen size={24} color="#181818" />
                </div>
                <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>
                  Materiais Exclusivos
                </h3>
                <p
                  style={{
                    color: '#555555',
                    fontSize: '0.95rem',
                    lineHeight: '1.5',
                    margin: 0,
                  }}
                >
                  Apresentações interativas, biblioteca de aulas organizadas por
                  módulo e e-books de apoio sempre disponíveis para revisão.
                </p>
              </div>
            </RevealOnScroll>

            <RevealOnScroll delayMs={200}>
              <div
                className="doodle-card about-pillar-card"
                style={{
                  height: '100%',
                  backgroundColor: '#FFFFFF',
                  border: '3px solid #181818',
                  borderRadius: '12px',
                  padding: '1.75rem',
                  boxShadow: '5px 5px 0px #181818',
                }}
              >
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '10px',
                    backgroundColor: '#DCFCE7',
                    border: '2px solid #181818',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '1rem',
                  }}
                >
                  <Target size={24} color="#166534" />
                </div>
                <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>
                  Trilha Individual
                </h3>
                <p
                  style={{
                    color: '#555555',
                    fontSize: '0.95rem',
                    lineHeight: '1.5',
                    margin: 0,
                  }}
                >
                  Acompanhamento personalizado de progresso, tarefas corrigidas
                  pelo professor e evolução passo a passo no seu ritmo.
                </p>
              </div>
            </RevealOnScroll>
          </div>
        </section>

        {/* Chamada para Ação (CTA) */}
        <RevealOnScroll>
          <section
            style={{
              backgroundColor: '#F4EFE6',
              border: '3px solid #181818',
              borderRadius: '16px',
              padding: '2.5rem 2rem',
              textAlign: 'center',
              boxShadow: '6px 6px 0px #181818',
            }}
          >
            <h2 style={{ fontSize: '1.6rem', marginBottom: '0.75rem' }}>
              Pronto para dar o próximo passo no seu inglês?
            </h2>
            <p
              style={{
                color: '#444444',
                marginBottom: '1.5rem',
                fontSize: '1rem',
              }}
            >
              Descubra seu nível atual, acesse o portal do aluno ou tire suas
              dúvidas diretamente pelo WhatsApp.
            </p>
            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                gap: '1rem',
                flexWrap: 'wrap',
              }}
            >
              <Link
                to="/login"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  backgroundColor: '#E05A67',
                  color: '#FFFFFF',
                  border: '3px solid #181818',
                  borderRadius: '10px',
                  padding: '0.9rem 2rem',
                  fontWeight: 800,
                  fontSize: '1.05rem',
                  textDecoration: 'none',
                  boxShadow: '4px 4px 0px #181818',
                  transition: 'transform 0.15s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-3px)')}
                onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
              >
                <LogIn size={20} /> Acessar Plataforma
              </Link>

              <Link
                to="/nivelamento"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  backgroundColor: '#FEF3C7',
                  color: '#181818',
                  border: '3px solid #181818',
                  borderRadius: '10px',
                  padding: '0.9rem 1.75rem',
                  fontWeight: 800,
                  fontSize: '1.05rem',
                  textDecoration: 'none',
                  boxShadow: '4px 4px 0px #181818',
                  transition: 'transform 0.15s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-3px)')}
                onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
              >
                <Compass size={20} color="#E05A67" /> Trilha & Nivelamento
              </Link>

              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="whatsapp-doodle-btn"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.55rem',
                  backgroundColor: '#25D366',
                  color: '#181818',
                  border: '3px solid #181818',
                  borderRadius: '10px',
                  padding: '0.9rem 1.75rem',
                  fontWeight: 800,
                  fontSize: '1.05rem',
                  textDecoration: 'none',
                  boxShadow: '4px 4px 0px #181818',
                }}
              >
                <WhatsAppIcon size={20} /> Falar no WhatsApp
              </a>
            </div>
          </section>
        </RevealOnScroll>
      </main>

      {/* Botão Flutuante WhatsApp */}
      <a
        href={WHATSAPP_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Falar pelo WhatsApp (61) 99824-6030"
        title="Chamar no WhatsApp: (61) 99824-6030"
        className="whatsapp-doodle-btn"
        style={{
          position: 'fixed',
          bottom: '18px',
          right: '18px',
          zIndex: 30,
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.55rem',
          backgroundColor: '#25D366',
          color: '#181818',
          border: '2.5px solid #181818',
          borderRadius: '999px',
          padding: '0.65rem 1.15rem',
          fontWeight: 800,
          fontSize: '0.88rem',
          textDecoration: 'none',
          boxShadow: '4px 4px 0px #181818',
        }}
      >
        <WhatsAppIcon size={20} />
        <span>WhatsApp</span>
      </a>
    </div>
  );
}