import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Sparkles,
  Volume2,
  BookOpen,
  CheckSquare,
  BookMarked,
  LogIn,
  Users,
  Play,
  Target,
  Eye,
  Heart,
  Mail,
  Phone,
  MapPin,
  MessageSquareQuote,
  ChevronLeft,
  ChevronRight,
  Minus,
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

interface StudentCommentItem {
  studentName: string;
  lessonTag: string;
  comment: string;
  accentBg: string;
}

const FLOATING_IPA_SYMBOLS: FloatingIpaItem[] = [
  // Topo / Hero
  { symbol: '/ə/', word: 'about', top: '4%', left: '3%', color: '#E05A67', rotate: '-8deg', delay: '0s', size: '1.85rem' },
  { symbol: '/θ/', word: 'think', top: '8%', left: '13%', color: '#181818', rotate: '6deg', delay: '0.7s', size: '1.65rem', hideOnMobile: true },
  { symbol: '/ʃ/', word: 'ship', top: '6%', right: '13%', color: '#181818', rotate: '-6deg', delay: '1.3s', size: '1.7rem', hideOnMobile: true },
  { symbol: '/ŋ/', word: 'sing', top: '10%', right: '3%', color: '#E05A67', rotate: '10deg', delay: '0.4s', size: '1.85rem' },
  { symbol: '/iː/', word: 'see', top: '15%', left: '5%', color: '#181818', rotate: '7deg', delay: '1.6s', size: '1.6rem' },
  { symbol: '/uː/', word: 'blue', top: '16%', right: '5%', color: '#E05A67', rotate: '-7deg', delay: '0.9s', size: '1.65rem' },

  // Seção IPA Showcase
  { symbol: '/æ/', word: 'cat', top: '23%', left: '2.5%', color: '#181818', rotate: '-5deg', delay: '1.1s', size: '1.8rem' },
  { symbol: '/ʤ/', word: 'job', top: '23%', right: '2.5%', color: '#181818', rotate: '7deg', delay: '1.9s', size: '1.75rem' },
  { symbol: '/eɪ/', word: 'day', top: '31%', left: '8%', color: '#E05A67', rotate: '9deg', delay: '0.5s', size: '1.6rem', hideOnMobile: true },
  { symbol: '/aɪ/', word: 'time', top: '32%', right: '8%', color: '#181818', rotate: '-8deg', delay: '1.4s', size: '1.6rem', hideOnMobile: true },

  // Meio / Recursos
  { symbol: '/tʃ/', word: 'check', top: '40%', left: '2.5%', color: '#E05A67', rotate: '8deg', delay: '0.6s', size: '1.75rem' },
  { symbol: '/ð/', word: 'this', top: '41%', right: '2.5%', color: '#E05A67', rotate: '-9deg', delay: '1.5s', size: '1.8rem' },
  { symbol: '/ɑː/', word: 'father', top: '49%', left: '7%', color: '#181818', rotate: '-6deg', delay: '1.0s', size: '1.6rem', hideOnMobile: true },
  { symbol: '/ɔː/', word: 'law', top: '50%', right: '7%', color: '#E05A67', rotate: '6deg', delay: '1.8s', size: '1.6rem', hideOnMobile: true },

  // Seção Recursos -> Pilares
  { symbol: '/ʊ/', word: 'book', top: '58%', left: '3%', color: '#181818', rotate: '-7deg', delay: '0.3s', size: '1.75rem' },
  { symbol: '/ʒ/', word: 'vision', top: '59%', right: '3%', color: '#181818', rotate: '6deg', delay: '1.2s', size: '1.75rem' },
  { symbol: '/ɔɪ/', word: 'boy', top: '66%', left: '8%', color: '#E05A67', rotate: '5deg', delay: '0.8s', size: '1.55rem', hideOnMobile: true },
  { symbol: '/aʊ/', word: 'now', top: '67%', right: '8%', color: '#181818', rotate: '-6deg', delay: '1.6s', size: '1.55rem', hideOnMobile: true },

  // Parte Inferior / Missão, Visão e Valores
  { symbol: '/ɪ/', word: 'sit', top: '74%', left: '3%', color: '#E05A67', rotate: '5deg', delay: '1.7s', size: '1.7rem' },
  { symbol: '/ɜː/', word: 'learn', top: '75%', right: '3%', color: '#181818', rotate: '-6deg', delay: '0.9s', size: '1.8rem' },
  { symbol: '/əʊ/', word: 'go', top: '82%', left: '6%', color: '#181818', rotate: '-8deg', delay: '0.4s', size: '1.6rem', hideOnMobile: true },
  { symbol: '/ʌ/', word: 'cup', top: '83%', right: '6%', color: '#E05A67', rotate: '8deg', delay: '1.3s', size: '1.65rem', hideOnMobile: true },
];

const IPA_SHOWCASE = [
  {
    symbol: '/θ/',
    example: 'Think',
    phonetic: '/θɪŋk/',
    tip: 'Consoante surda: ponta da língua levemente entre os dentes, soprando o ar sem vibrar.',
    bg: '#FEE2E2',
  },
  {
    symbol: '/ə/',
    example: 'About',
    phonetic: '/əˈbaʊt/',
    tip: 'Vogal curta: o som mais frequente do inglês, rápido, neutro e totalmente relaxado.',
    bg: '#F4EFE6',
  },
  {
    symbol: '/iː/',
    example: 'Sheep',
    phonetic: '/ʃiːp/',
    tip: 'Vogal longa: som de "i" prolongado e firme, com os lábios levemente esticados.',
    bg: '#E0F2FE',
  },
  {
    symbol: '/ŋ/',
    example: 'English',
    phonetic: '/ˈɪŋ.ɡlɪʃ/',
    tip: 'Consoante sonora: som nasal produzido no fundo da garganta com vibração, sem "g" seco.',
    bg: '#DCFCE7',
  },
];

const STUDENT_LESSON_COMMENTS: StudentCommentItem[] = [
  {
    studentName: 'LARISSA',
    lessonTag: 'First Step • Aula 04',
    comment: 'gostei muito, aprendi bastante nessa aula!',
    accentBg: '#FEE2E2',
  },
  {
    studentName: 'PEDRO',
    lessonTag: 'Pronúncia IPA • Aula 07',
    comment: 'finalmente entendi a diferença entre o /θ/ e o /ð/ na prática!',
    accentBg: '#DCFCE7',
  },
  {
    studentName: 'CAMILA',
    lessonTag: 'First Step • Aula 11',
    comment: 'as atividades com áudio ajudaram demais a destravar minha fala.',
    accentBg: '#FEF3C7',
  },
  {
    studentName: 'LUCAS',
    lessonTag: 'Next Step • Aula 02',
    comment: 'didática direta ao ponto, consegui montar minhas próprias frases hoje!',
    accentBg: '#E0F2FE',
  },
];

interface T4LogoProps {
  variant: 'header' | 'hero' | 'footer';
}

function T4Logo({ variant }: T4LogoProps) {
  const presets = {
    header: { boxWidth: '108px', boxHeight: '68px', imgHeight: '100px' },
    hero: { boxWidth: '200px', boxHeight: '126px', imgHeight: '200px' },
    footer: { boxWidth: '180px', boxHeight: '76px', imgHeight: '100px' },
  }[variant];

  return (
    <div
      style={{
        width: presets.boxWidth,
        height: presets.boxHeight,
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
        loading={variant === 'footer' ? 'lazy' : undefined}
        style={{
          height: presets.imgHeight,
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

export function Home() {
  const [speakingWord, setSpeakingWord] = useState<string | null>(null);
  const [activeCommentIdx, setActiveCommentIdx] = useState(0);
  const [isCommentMinimized, setIsCommentMinimized] = useState(false);
  const [isCommentPaused, setIsCommentPaused] = useState(false);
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

  useEffect(() => {
    if (isCommentMinimized || isCommentPaused) return;
    const timer = window.setInterval(() => {
      setActiveCommentIdx((prev) => (prev + 1) % STUDENT_LESSON_COMMENTS.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [isCommentMinimized, isCommentPaused]);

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

  const currentComment = STUDENT_LESSON_COMMENTS[activeCommentIdx];
  const isFluencyPlaying = speakingWord === 'Fluency';

  return (
    <div
      style={{
        minHeight: '100vh',
        position: 'relative',
        overflowX: 'hidden',
        backgroundColor: '#FDFBF7',
        backgroundImage: 'radial-gradient(#D6CFC2 1.5px, transparent 1.5px)',
        backgroundSize: '22px 22px',
        color: '#181818',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Animações CSS para os símbolos flutuantes, header, entrada inicial e widget de comentários */}
      <style>{`
        html {
          scroll-behavior: smooth;
        }
        @keyframes doodleFloat {
          0%, 100% {
            transform: translateY(0px) rotate(var(--rot, 0deg));
          }
          50% {
            transform: translateY(-13px) rotate(calc(var(--rot, 0deg) + 5deg));
          }
        }
        @keyframes heroEntrance {
          0% {
            opacity: 0;
            transform: translateY(22px) scale(0.98);
          }
          100% {
            opacity: 1;
            transform: translateY(0px) scale(1);
          }
        }
        @keyframes commentPopIn {
          0% {
            opacity: 0;
            transform: translateY(10px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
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
        .hero-animate-1 {
          animation: heroEntrance 0.6s cubic-bezier(0.22, 1, 0.36, 1) 0.05s both;
        }
        .hero-animate-2 {
          animation: heroEntrance 0.6s cubic-bezier(0.22, 1, 0.36, 1) 0.16s both;
        }
        .hero-animate-3 {
          animation: heroEntrance 0.6s cubic-bezier(0.22, 1, 0.36, 1) 0.28s both;
        }
        .hero-animate-4 {
          animation: heroEntrance 0.6s cubic-bezier(0.22, 1, 0.36, 1) 0.4s both;
        }
        .hero-animate-5 {
          animation: heroEntrance 0.6s cubic-bezier(0.22, 1, 0.36, 1) 0.52s both;
        }
        .ipa-floating-badge {
          animation: doodleFloat 4.4s ease-in-out infinite;
          transition: transform 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease, opacity 0.2s ease;
        }
        .ipa-floating-badge:hover {
          animation-play-state: paused;
          transform: scale(1.18) !important;
          background-color: #FFFFFF !important;
          border-color: #181818 !important;
          box-shadow: 5px 5px 0px #181818 !important;
          opacity: 1 !important;
          z-index: 15;
        }
        .comment-text-fade {
          animation: commentPopIn 0.35s ease both;
        }
        @media (max-width: 900px) {
          .header-center-links {
            display: none !important;
          }
        }
        @media (max-width: 1220px) {
          .ipa-floating-badge {
            opacity: 0.58 !important;
            padding: 0.3rem 0.6rem !important;
            font-size: 1.3rem !important;
          }
          .ipa-hide-mobile {
            display: none !important;
          }
        }
      `}</style>

      {/* Símbolos IPA Flutuantes maiores e mais aparentes */}
      {FLOATING_IPA_SYMBOLS.map((item, idx) => (
        <button
          key={`${item.symbol}-${idx}`}
          type="button"
          onClick={() => playPronunciation(item.word)}
          title={`Ouvir exemplo: "${item.word}"`}
          className={`ipa-floating-badge${item.hideOnMobile ? ' ipa-hide-mobile' : ''}`}
          style={
            {
              position: 'absolute',
              top: item.top,
              left: item.left,
              right: item.right,
              '--rot': item.rotate,
              animationDelay: item.delay,
              backgroundColor: 'rgba(255, 255, 255, 0.92)',
              border: '2.5px solid rgba(24, 24, 24, 0.65)',
              borderRadius: '16px',
              padding: '0.45rem 0.9rem',
              fontSize: item.size,
              fontWeight: 900,
              color: item.color,
              opacity: 0.88,
              cursor: 'pointer',
              boxShadow: '3px 3px 0px rgba(24, 24, 24, 0.32)',
              zIndex: 2,
              fontFamily: 'serif',
            } as CSSProperties
          }
        >
          {item.symbol}
        </button>
      ))}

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
            {/* Esquerda: Logo + Pílula Interativa de Pronúncia */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              <Link
                to="/"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  textDecoration: 'none',
                  color: '#181818',
                }}
              >
                <T4Logo variant="header" />
              </Link>

              <button
                type="button"
                onClick={() => playPronunciation('Fluency')}
                title="Ouvir pronúncia da palavra do dia"
                className="header-doodle-btn"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  backgroundColor: isFluencyPlaying ? '#FEE2E2' : '#FEF3C7',
                  color: '#181818',
                  border: '2px solid #181818',
                  borderRadius: '999px',
                  padding: '0.35rem 0.85rem',
                  fontSize: '0.8rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  boxShadow: '2px 2px 0px #181818',
                }}
              >
                <Volume2 size={15} color="#E05A67" />
                <span>Fluency</span>
                <span style={{ fontFamily: 'serif', color: '#E05A67', fontWeight: 900 }}>
                  /ˈfluː.ən.si/
                </span>
              </button>
            </div>

            {/* Centro: Navegação Rápida pela Página */}
            <nav
              className="header-center-links"
              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}
            >
              <a href="#ipa-pratica" className="header-nav-link">
                Sons IPA
              </a>
              <a href="#recursos" className="header-nav-link">
                Plataforma
              </a>
              <a href="#sobre-nos" className="header-nav-link">
                Pilares
              </a>
            </nav>

            {/* Direita: Ações Principais */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Link
                to="/quem-somos"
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
                <Users size={16} color="#E05A67" /> Quem Somos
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
                <LogIn size={16} /> Entrar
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
      <main style={{ position: 'relative', zIndex: 5, flex: 1 }}>
        {/* 1. HERO SECTION */}
        <section
          style={{
            maxWidth: '920px',
            margin: '0 auto',
            padding: '3.75rem 1.5rem 4rem',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <div className="hero-animate-1" style={{ marginBottom: '1.1rem' }}>
            <T4Logo variant="hero" />
          </div>

          <div
            className="hero-animate-2"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              backgroundColor: '#FFFFFF',
              border: '2.5px solid #181818',
              borderRadius: '999px',
              padding: '0.45rem 1.25rem',
              fontSize: '0.9rem',
              fontWeight: 800,
              boxShadow: '3px 3px 0px #181818',
              marginBottom: '1.5rem',
            }}
          >
            <Sparkles size={17} color="#E05A67" />
            <span>Aprenda de Forma Prática e Divertida</span>
          </div>

          <h1
            className="hero-animate-3"
            style={{
              fontSize: 'clamp(2.2rem, 5vw, 3.6rem)',
              lineHeight: 1.1,
              color: '#181818',
              textTransform: 'uppercase',
              marginBottom: '1.25rem',
              letterSpacing: '0.5px',
              textShadow: '3px 3px 0px #FFFFFF',
            }}
          >
            FIRST STEP TO YOUR FLUENCY!
          </h1>

          <p
            className="hero-animate-4"
            style={{
              maxWidth: '640px',
              fontSize: '1.15rem',
              lineHeight: 1.6,
              color: '#333333',
              marginBottom: '2.25rem',
              backgroundColor: 'rgba(255, 255, 255, 0.85)',
              padding: '0.85rem 1.25rem',
              borderRadius: '12px',
              border: '2px dashed rgba(24, 24, 24, 0.25)',
            }}
          >
            Do básico ao avançado, acompanhe o seu progresso, a sua frequência e as suas tarefas
            numa plataforma desenhada para a sua evolução real.
          </p>

          <div
            className="hero-animate-5"
            style={{
              display: 'flex',
              gap: '1rem',
              justifyContent: 'center',
              flexWrap: 'wrap',
            }}
          >
            <Link
              to="/login"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.6rem',
                backgroundColor: '#E05A67',
                color: '#FFFFFF',
                border: '3px solid #181818',
                borderRadius: '12px',
                padding: '1rem 2rem',
                fontWeight: 800,
                fontSize: '1.1rem',
                textDecoration: 'none',
                boxShadow: '5px 5px 0px #181818',
                transition: 'transform 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-3px)')}
              onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
            >
              <span>Começar Agora</span>
              <ArrowRight size={20} />
            </Link>

            <Link
              to="/quem-somos"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.6rem',
                backgroundColor: '#FFFFFF',
                color: '#181818',
                border: '3px solid #181818',
                borderRadius: '12px',
                padding: '1rem 1.75rem',
                fontWeight: 800,
                fontSize: '1.05rem',
                textDecoration: 'none',
                boxShadow: '5px 5px 0px #181818',
                transition: 'transform 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-3px)')}
              onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
            >
              <span>Conhecer o Professor</span>
            </Link>
          </div>
        </section>

        {/* 2. SEÇÃO INTERATIVA: PRONÚNCIA IPA NA PRÁTICA */}
        <section
          id="ipa-pratica"
          style={{
            maxWidth: '1040px',
            margin: '0 auto 4.5rem',
            padding: '0 1.5rem',
            scrollMarginTop: '105px',
          }}
        >
          <RevealOnScroll>
            <div
              style={{
                backgroundColor: '#FFFFFF',
                border: '3px solid #181818',
                borderRadius: '20px',
                padding: '2.5rem 2rem',
                boxShadow: '8px 8px 0px #181818',
              }}
            >
              <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                <span
                  style={{
                    display: 'inline-block',
                    backgroundColor: '#FEE2E2',
                    color: '#E05A67',
                    border: '2px solid #181818',
                    borderRadius: '20px',
                    padding: '0.25rem 0.9rem',
                    fontSize: '0.8rem',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    marginBottom: '0.6rem',
                  }}
                >
                  Experimente Agora
                </span>
                <h2 style={{ fontSize: '1.8rem', textTransform: 'uppercase', marginBottom: '0.4rem' }}>
                  Domine os Sons Reais do Inglês (IPA)
                </h2>
                <p style={{ color: '#555555', fontSize: '0.98rem', margin: 0 }}>
                  Clique nos cartões (ou nos símbolos flutuantes pela página) para ouvir a pronúncia.
                </p>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(215px, 1fr))',
                  gap: '1.25rem',
                }}
              >
                {IPA_SHOWCASE.map((item, idx) => {
                  const isPlaying = speakingWord === item.example;
                  return (
                    <RevealOnScroll key={item.symbol} delayMs={idx * 90} style={{ display: 'flex' }}>
                      <button
                        type="button"
                        onClick={() => playPronunciation(item.example)}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          backgroundColor: item.bg,
                          border: '2.5px solid #181818',
                          borderRadius: '14px',
                          padding: '1.25rem',
                          cursor: 'pointer',
                          boxShadow: isPlaying ? '2px 2px 0px #181818' : '4px 4px 0px #181818',
                          transform: isPlaying ? 'translate(2px, 2px)' : 'none',
                          transition: 'all 0.15s ease',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                        }}
                      >
                        <div>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              marginBottom: '0.85rem',
                            }}
                          >
                            <span
                              style={{
                                fontSize: '2.2rem',
                                fontWeight: 800,
                                fontFamily: 'serif',
                                color: '#181818',
                                lineHeight: 1.1,
                              }}
                            >
                              {item.symbol}
                            </span>

                            <span
                              style={{
                                width: '36px',
                                height: '36px',
                                borderRadius: '50%',
                                backgroundColor: isPlaying ? '#E05A67' : '#FFFFFF',
                                color: isPlaying ? '#FFFFFF' : '#181818',
                                border: '2px solid #181818',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                              }}
                            >
                              <Volume2 size={18} />
                            </span>
                          </div>

                          <div style={{ fontWeight: 800, fontSize: '1.1rem', color: '#181818' }}>
                            {item.example}{' '}
                            <span style={{ fontWeight: 600, fontSize: '0.9rem', color: '#555555' }}>
                              {item.phonetic}
                            </span>
                          </div>
                          <p
                            style={{
                              fontSize: '0.85rem',
                              color: '#333333',
                              lineHeight: 1.45,
                              marginTop: '0.5rem',
                              marginBottom: 0,
                            }}
                          >
                            {item.tip}
                          </p>
                        </div>
                      </button>
                    </RevealOnScroll>
                  );
                })}
              </div>
            </div>
          </RevealOnScroll>
        </section>

        {/* 3. RECURSOS DA PLATAFORMA */}
        <section
          id="recursos"
          style={{
            maxWidth: '1040px',
            margin: '0 auto 4.5rem',
            padding: '0 1.5rem',
            scrollMarginTop: '105px',
          }}
        >
          <RevealOnScroll>
            <div style={{ textAlign: 'center', marginBottom: '2.25rem' }}>
              <h2
                style={{
                  fontSize: '1.9rem',
                  textTransform: 'uppercase',
                  marginBottom: '0.5rem',
                  textShadow: '2px 2px 0px #FFFFFF',
                }}
              >
                Tudo o que Você Precisa em um Só Lugar
              </h2>
              <p style={{ color: '#444444', fontSize: '1rem', margin: 0 }}>
                Uma experiência completa pensada para manter sua constância nos estudos.
              </p>
            </div>
          </RevealOnScroll>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
              gap: '1.5rem',
            }}
          >
            <RevealOnScroll delayMs={0}>
              <div
                style={{
                  height: '100%',
                  backgroundColor: '#FFFFFF',
                  border: '3px solid #181818',
                  borderRadius: '14px',
                  padding: '1.6rem',
                  boxShadow: '5px 5px 0px #181818',
                }}
              >
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '12px',
                    backgroundColor: '#FEE2E2',
                    border: '2px solid #181818',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '1rem',
                  }}
                >
                  <BookOpen size={24} color="#E05A67" />
                </div>
                <h3 style={{ fontSize: '1.15rem', marginBottom: '0.5rem' }}>Biblioteca de Aulas</h3>
                <p style={{ color: '#555555', fontSize: '0.92rem', lineHeight: 1.5, margin: 0 }}>
                  Slides interativos organizados por módulo, com filtros por tema e marcação
                  individual de conclusão.
                </p>
              </div>
            </RevealOnScroll>

            <RevealOnScroll delayMs={90}>
              <div
                style={{
                  height: '100%',
                  backgroundColor: '#FFFFFF',
                  border: '3px solid #181818',
                  borderRadius: '14px',
                  padding: '1.6rem',
                  boxShadow: '5px 5px 0px #181818',
                }}
              >
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '12px',
                    backgroundColor: '#F4EFE6',
                    border: '2px solid #181818',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '1rem',
                  }}
                >
                  <Play size={24} color="#181818" />
                </div>
                <h3 style={{ fontSize: '1.15rem', marginBottom: '0.5rem' }}>Tabela IPA Interativa</h3>
                <p style={{ color: '#555555', fontSize: '0.92rem', lineHeight: 1.5, margin: 0 }}>
                  Explore vogais, ditongos e consoantes do inglês com exemplos em áudio para treinar o
                  ouvido e a fala.
                </p>
              </div>
            </RevealOnScroll>

            <RevealOnScroll delayMs={180}>
              <div
                style={{
                  height: '100%',
                  backgroundColor: '#FFFFFF',
                  border: '3px solid #181818',
                  borderRadius: '14px',
                  padding: '1.6rem',
                  boxShadow: '5px 5px 0px #181818',
                }}
              >
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '12px',
                    backgroundColor: '#DCFCE7',
                    border: '2px solid #181818',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '1rem',
                  }}
                >
                  <CheckSquare size={24} color="#166534" />
                </div>
                <h3 style={{ fontSize: '1.15rem', marginBottom: '0.5rem' }}>Tarefas & Correção</h3>
                <p style={{ color: '#555555', fontSize: '0.92rem', lineHeight: 1.5, margin: 0 }}>
                  Envie suas atividades diretamente pela plataforma e receba notas e feedback
                  personalizado do professor.
                </p>
              </div>
            </RevealOnScroll>

            <RevealOnScroll delayMs={270}>
              <div
                style={{
                  height: '100%',
                  backgroundColor: '#FFFFFF',
                  border: '3px solid #181818',
                  borderRadius: '14px',
                  padding: '1.6rem',
                  boxShadow: '5px 5px 0px #181818',
                }}
              >
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '12px',
                    backgroundColor: '#FEF3C7',
                    border: '2px solid #181818',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '1rem',
                  }}
                >
                  <BookMarked size={24} color="#B45309" />
                </div>
                <h3 style={{ fontSize: '1.15rem', marginBottom: '0.5rem' }}>E-books de Apoio</h3>
                <p style={{ color: '#555555', fontSize: '0.92rem', lineHeight: 1.5, margin: 0 }}>
                  Guias práticos de vocabulário, verbos e expressões prontos para download e estudo
                  offline.
                </p>
              </div>
            </RevealOnScroll>
          </div>
        </section>

        {/* 4. MISSÃO, VISÃO E VALORES */}
        <section
          id="sobre-nos"
          style={{
            maxWidth: '1040px',
            margin: '0 auto 5rem',
            padding: '0 1.5rem',
            scrollMarginTop: '105px',
          }}
        >
          <RevealOnScroll>
            <div style={{ textAlign: 'center', marginBottom: '2.25rem' }}>
              <span
                style={{
                  display: 'inline-block',
                  backgroundColor: '#F4EFE6',
                  color: '#181818',
                  border: '2px solid #181818',
                  borderRadius: '20px',
                  padding: '0.25rem 0.9rem',
                  fontSize: '0.8rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  boxShadow: '2px 2px 0px #181818',
                  marginBottom: '0.6rem',
                }}
              >
                Nossos Pilares
              </span>
              <h2
                style={{
                  fontSize: '1.9rem',
                  textTransform: 'uppercase',
                  margin: 0,
                  textShadow: '2px 2px 0px #FFFFFF',
                }}
              >
                Missão, Visão e Valores
              </h2>
            </div>
          </RevealOnScroll>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '1.75rem',
            }}
          >
            {/* Missão */}
            <RevealOnScroll delayMs={0}>
              <div
                style={{
                  height: '100%',
                  backgroundColor: '#FFFFFF',
                  border: '3px solid #181818',
                  borderRadius: '16px',
                  padding: '2rem',
                  boxShadow: '6px 6px 0px #181818',
                }}
              >
                <div
                  style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '12px',
                    backgroundColor: '#FEE2E2',
                    border: '2px solid #181818',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '1.1rem',
                  }}
                >
                  <Target size={24} color="#E05A67" />
                </div>
                <h3 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '0.75rem', color: '#181818' }}>
                  Missão
                </h3>
                <p style={{ color: '#444444', fontSize: '0.96rem', lineHeight: 1.6, margin: 0 }}>
                  Proporcionar um aprendizado de inglês estruturado e acessível, capacitando alunos a
                  se comunicarem com confiança no mundo globalizado.
                </p>
              </div>
            </RevealOnScroll>

            {/* Visão */}
            <RevealOnScroll delayMs={100}>
              <div
                style={{
                  height: '100%',
                  backgroundColor: '#FFFFFF',
                  border: '3px solid #181818',
                  borderRadius: '16px',
                  padding: '2rem',
                  boxShadow: '6px 6px 0px #181818',
                }}
              >
                <div
                  style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '12px',
                    backgroundColor: '#FEE2E2',
                    border: '2px solid #181818',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '1.1rem',
                  }}
                >
                  <Eye size={24} color="#E05A67" />
                </div>
                <h3 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '0.75rem', color: '#181818' }}>
                  Visão
                </h3>
                <p style={{ color: '#444444', fontSize: '0.96rem', lineHeight: 1.6, margin: 0 }}>
                  Ser referência em ensino de idiomas pela excelência pedagógica, inovação
                  tecnológica e foco no engajamento do aluno.
                </p>
              </div>
            </RevealOnScroll>

            {/* Valores */}
            <RevealOnScroll delayMs={200}>
              <div
                style={{
                  height: '100%',
                  backgroundColor: '#FFFFFF',
                  border: '3px solid #181818',
                  borderRadius: '16px',
                  padding: '2rem',
                  boxShadow: '6px 6px 0px #181818',
                }}
              >
                <div
                  style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '12px',
                    backgroundColor: '#FEE2E2',
                    border: '2px solid #181818',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '1.1rem',
                  }}
                >
                  <Heart size={24} color="#E05A67" />
                </div>
                <h3 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '0.75rem', color: '#181818' }}>
                  Valores
                </h3>
                <p style={{ color: '#444444', fontSize: '0.96rem', lineHeight: 1.6, margin: 0 }}>
                  Comprometimento com o aluno, transparência nas métricas pedagógicas, constante
                  inovação e respeito ao ritmo individual.
                </p>
              </div>
            </RevealOnScroll>
          </div>
        </section>
      </main>

      {/* CANTO FLUTUANTE INFERIOR DIREITO: WHATSAPP + COMENTÁRIOS DOS ALUNOS */}
      <div
        style={{
          position: 'fixed',
          bottom: '18px',
          right: '18px',
          zIndex: 30,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: '0.65rem',
          maxWidth: isCommentMinimized ? 'auto' : '335px',
          width: isCommentMinimized ? 'auto' : 'calc(100vw - 36px)',
        }}
      >
        {/* Botão Flutuante WhatsApp */}
        <a
          href={WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Falar pelo WhatsApp (61) 99824-6030"
          title="Chamar no WhatsApp: (61) 99824-6030"
          className="whatsapp-doodle-btn"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.55rem',
            backgroundColor: '#25D366',
            color: '#181818',
            border: '2.5px solid #181818',
            borderRadius: '999px',
            padding: '0.6rem 1.1rem',
            fontWeight: 800,
            fontSize: '0.86rem',
            textDecoration: 'none',
            boxShadow: '4px 4px 0px #181818',
          }}
        >
          <WhatsAppIcon size={19} />
          <span>WhatsApp</span>
        </a>

        {/* Balão de Comentários das Aulas */}
        <aside
          aria-label="Comentários dos alunos sobre as aulas"
          onMouseEnter={() => setIsCommentPaused(true)}
          onMouseLeave={() => setIsCommentPaused(false)}
          style={{
            width: isCommentMinimized ? 'auto' : '100%',
          }}
        >
          {isCommentMinimized ? (
            <button
              type="button"
              onClick={() => setIsCommentMinimized(false)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                backgroundColor: '#FFFFFF',
                color: '#181818',
                border: '2.5px solid #181818',
                borderRadius: '999px',
                padding: '0.6rem 1rem',
                fontWeight: 800,
                fontSize: '0.84rem',
                cursor: 'pointer',
                boxShadow: '4px 4px 0px #181818',
              }}
            >
              <MessageSquareQuote size={17} color="#E05A67" />
              <span>Comentários das Aulas</span>
            </button>
          ) : (
            <div
              style={{
                backgroundColor: '#FFFFFF',
                border: '2.5px solid #181818',
                borderRadius: '16px',
                padding: '0.9rem 1rem',
                boxShadow: '5px 5px 0px #181818',
              }}
            >
              {/* Topo do balão */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.5rem',
                  marginBottom: '0.55rem',
                }}
              >
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    backgroundColor: currentComment.accentBg,
                    color: '#181818',
                    border: '1.5px solid #181818',
                    borderRadius: '999px',
                    padding: '0.15rem 0.6rem',
                    fontSize: '0.72rem',
                    fontWeight: 800,
                  }}
                >
                  <MessageSquareQuote size={13} color="#E05A67" />
                  {currentComment.lessonTag}
                </span>

                <button
                  type="button"
                  onClick={() => setIsCommentMinimized(true)}
                  title="Minimizar comentários"
                  aria-label="Minimizar comentários"
                  style={{
                    background: '#F4EFE6',
                    border: '1.5px solid #181818',
                    borderRadius: '6px',
                    width: '24px',
                    height: '24px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <Minus size={14} />
                </button>
              </div>

              {/* Texto do comentário */}
              <p
                key={activeCommentIdx}
                className="comment-text-fade"
                style={{
                  margin: '0 0 0.65rem 0',
                  fontSize: '0.88rem',
                  lineHeight: 1.45,
                  color: '#181818',
                }}
              >
                <strong style={{ color: '#E05A67' }}>
                  Comentário de {currentComment.studentName}:
                </strong>{' '}
                “{currentComment.comment}”
              </p>

              {/* Navegação entre comentários */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  borderTop: '1.5px dashed rgba(24, 24, 24, 0.2)',
                  paddingTop: '0.45rem',
                }}
              >
                <div style={{ display: 'flex', gap: '5px' }}>
                  {STUDENT_LESSON_COMMENTS.map((item, idx) => (
                    <button
                      key={item.studentName}
                      type="button"
                      aria-label={`Ver comentário de ${item.studentName}`}
                      onClick={() => setActiveCommentIdx(idx)}
                      style={{
                        width: idx === activeCommentIdx ? '18px' : '8px',
                        height: '8px',
                        borderRadius: '999px',
                        border: '1.5px solid #181818',
                        backgroundColor: idx === activeCommentIdx ? '#E05A67' : '#F4EFE6',
                        padding: 0,
                        cursor: 'pointer',
                        transition: 'width 0.2s ease',
                      }}
                    />
                  ))}
                </div>

                <div style={{ display: 'flex', gap: '0.3rem' }}>
                  <button
                    type="button"
                    aria-label="Comentário anterior"
                    onClick={() =>
                      setActiveCommentIdx(
                        (prev) =>
                          (prev - 1 + STUDENT_LESSON_COMMENTS.length) %
                          STUDENT_LESSON_COMMENTS.length
                      )
                    }
                    style={{
                      backgroundColor: '#F4EFE6',
                      border: '1.5px solid #181818',
                      borderRadius: '6px',
                      width: '24px',
                      height: '24px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                    }}
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <button
                    type="button"
                    aria-label="Próximo comentário"
                    onClick={() =>
                      setActiveCommentIdx((prev) => (prev + 1) % STUDENT_LESSON_COMMENTS.length)
                    }
                    style={{
                      backgroundColor: '#F4EFE6',
                      border: '1.5px solid #181818',
                      borderRadius: '6px',
                      width: '24px',
                      height: '24px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                    }}
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* RODAPÉ ESCURO COM NAVEGAÇÃO E CONTATO */}
      <footer
        style={{
          position: 'relative',
          zIndex: 10,
          backgroundColor: '#181818',
          color: '#FFFFFF',
          borderTop: '4px solid #070707',
          padding: '3.5rem 2rem 2rem',
        }}
      >
        <div
          style={{
            maxWidth: '1040px',
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '2.5rem',
            paddingBottom: '2.5rem',
          }}
        >
          {/* Coluna 1: Marca e Descrição */}
          <div>
            <div
              style={{
                display: 'inline-block',
                backgroundColor: '#F4EFE6',
                padding: '0.55rem 1.25rem',
                borderRadius: '10px',
                border: '2px solid #FFFFFF',
                marginBottom: '1.25rem',
              }}
            >
              <T4Logo variant="footer" />
            </div>
            <p style={{ color: '#D4D4D4', fontSize: '0.92rem', lineHeight: 1.6, maxWidth: '300px', margin: 0 }}>
              Transformando o ensino de idiomas através de acompanhamento pedagógico contínuo e
              prático.
            </p>
          </div>

          {/* Coluna 2: Navegação */}
          <div>
            <h4 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '1.15rem', color: '#FFFFFF' }}>
              Navegação
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              <li>
                <Link
                  to="/quem-somos"
                  style={{ color: '#D4D4D4', textDecoration: 'none', fontWeight: 600, fontSize: '0.95rem' }}
                >
                  Quem Somos
                </Link>
              </li>
              <li>
                <a
                  href="#sobre-nos"
                  style={{ color: '#D4D4D4', textDecoration: 'none', fontWeight: 600, fontSize: '0.95rem' }}
                >
                  Sobre Nós
                </a>
              </li>
              <li>
                <Link
                  to="/login"
                  style={{ color: '#E05A67', textDecoration: 'none', fontWeight: 700, fontSize: '0.95rem' }}
                >
                  Área do Aluno / Professor
                </Link>
              </li>
            </ul>
          </div>

          {/* Coluna 3: Contato */}
          <div>
            <h4 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '1.15rem', color: '#FFFFFF' }}>
              Contato
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <li style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', color: '#D4D4D4', fontSize: '0.95rem' }}>
                <Mail size={18} color="#E05A67" />
                <a
                  href="mailto:contato@t4english.com"
                  style={{ color: '#D4D4D4', textDecoration: 'none' }}
                >
                  contato@t4english.com
                </a>
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', color: '#D4D4D4', fontSize: '0.95rem' }}>
                <Phone size={18} color="#E05A67" />
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: '#D4D4D4', textDecoration: 'none' }}
                >
                  (61) 99824-6030 (WhatsApp)
                </a>
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', color: '#D4D4D4', fontSize: '0.95rem' }}>
                <MapPin size={18} color="#E05A67" />
                <span>Brasília, DF</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Linha de Copyright */}
        <div
          style={{
            maxWidth: '1040px',
            margin: '0 auto',
            borderTop: '1px solid rgba(255, 255, 255, 0.15)',
            paddingTop: '1.5rem',
            textAlign: 'center',
            color: '#A3A3A3',
            fontSize: '0.85rem',
          }}
        >
          © 2026 T4 English. Todos os direitos reservados.
        </div>
      </footer>
    </div>
  );
}