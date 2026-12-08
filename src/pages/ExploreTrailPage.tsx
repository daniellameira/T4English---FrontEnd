import { useMemo, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  CheckCircle2,
  RotateCcw,
  Calendar,
  Volume2,
  Sparkles,
  LogIn,
  Layers,
  Award,
  Mail,
  Phone,
  MapPin,
  Headphones,
  MessageCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

const WHATSAPP_BASE = 'https://wa.me/5561998246030';

function WhatsAppIcon({ size = 19 }: { size?: number }) {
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

interface PlacementQuestion {
  id: string;
  skillTag: 'Estrutura' | 'Listening (Áudio)' | 'Contexto Real';
  levelTag: string;
  prompt: string;
  audioPrompt?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const PLACEMENT_QUESTIONS: PlacementQuestion[] = [
  {
    id: 'q1',
    skillTag: 'Estrutura',
    levelTag: 'First Step',
    prompt: 'Escolha a forma correta para se apresentar em inglês:',
    options: [
      'I have 28 years and I work with technology.',
      'I am 28 years old and I work in technology.',
      'I am with 28 years and work in technology.',
    ],
    correctIndex: 1,
    explanation: 'Em inglês usamos o verbo "to be" (I am ... years old) para falar de idade.',
  },
  {
    id: 'q2',
    skillTag: 'Listening (Áudio)',
    levelTag: 'First Step',
    prompt: 'Ouça a frase e escolha a resposta mais adequada para continuar a conversa:',
    audioPrompt: 'Hi! Nice to meet you. Where are you from?',
    options: [
      'I am from Brasília, Brazil.',
      'I go to work at eight o’clock.',
      'Yes, I like coffee very much.',
    ],
    correctIndex: 0,
    explanation: '"Where are you from?" pergunta sua origem ou cidade onde mora.',
  },
  {
    id: 'q3',
    skillTag: 'Estrutura',
    levelTag: 'Basic 02',
    prompt: 'Complete a pergunta no passado: "_____ you watch the movie yesterday?"',
    options: ['Do', 'Was', 'Did'],
    correctIndex: 2,
    explanation: 'Para perguntas no Simple Past com verbos de ação (watch), usamos o auxiliar "Did".',
  },
  {
    id: 'q4',
    skillTag: 'Contexto Real',
    levelTag: 'Basic 02',
    prompt: 'Você está em um restaurante e quer pedir a conta com educação. O que dizer?',
    options: [
      'Give me the money now.',
      'Could we have the check, please?',
      'I want to pay the menu.',
    ],
    correctIndex: 1,
    explanation: '"Could we have the check, please?" é a forma natural e educada de pedir a conta.',
  },
  {
    id: 'q5',
    skillTag: 'Estrutura',
    levelTag: 'Intermediate 01',
    prompt: 'Qual frase expressa uma experiência de vida sem data específica?',
    options: [
      'I have visited Chile twice.',
      'I visit Chile last year.',
      'I am visiting Chile two times.',
    ],
    correctIndex: 0,
    explanation: 'O Present Perfect ("have visited") conecta experiências passadas ao presente sem definir quando ocorreram.',
  },
  {
    id: 'q6',
    skillTag: 'Listening (Áudio)',
    levelTag: 'Intermediate 01',
    prompt: 'Ouça o recado e identifique o que a pessoa decidiu fazer:',
    audioPrompt: 'I was going to take the bus, but it started raining heavily, so I called a ride.',
    options: [
      'Ela pegou o ônibus mesmo com chuva.',
      'Ela chamou um carro por aplicativo por causa da chuva forte.',
      'Ela cancelou o compromisso e ficou em casa.',
    ],
    correctIndex: 1,
    explanation: '"It started raining heavily, so I called a ride" indica que ela pediu um transporte por causa da chuva.',
  },
  {
    id: 'q7',
    skillTag: 'Estrutura',
    levelTag: 'Intermediate 02',
    prompt: 'Complete a condicional: "If I _____ more free time, I would practice speaking every day."',
    options: ['have', 'had', 'will have'],
    correctIndex: 1,
    explanation: 'Na Second Conditional (situação hipotética no presente), usamos "If + Past Simple (had)" e "would + verbo".',
  },
  {
    id: 'q8',
    skillTag: 'Contexto Real',
    levelTag: 'Intermediate 02',
    prompt: 'Em uma reunião online, alguém fala rápido demais. Como pedir para repetir com naturalidade?',
    options: [
      'Repeat again, I no understand.',
      'Sorry, could you go over that last point again?',
      'Speak slow because I am lost.',
    ],
    correctIndex: 1,
    explanation: '"Could you go over that last point again?" é educado e muito comum em ambientes profissionais.',
  },
  {
    id: 'q9',
    skillTag: 'Listening (Áudio)',
    levelTag: 'Advanced 01',
    prompt: 'Ouça a frase e escolha o sentido mais próximo da expressão usada:',
    audioPrompt: 'We need to wrap up the presentation before noon so the team has time for questions.',
    options: [
      'Precisamos adiar a apresentação para a tarde.',
      'Precisamos concluir a apresentação antes do meio-dia.',
      'Precisamos cancelar a sessão de perguntas.',
    ],
    correctIndex: 1,
    explanation: 'O phrasal verb "wrap up" significa finalizar ou concluir uma reunião, tarefa ou apresentação.',
  },
  {
    id: 'q10',
    skillTag: 'Estrutura',
    levelTag: 'Advanced 02',
    prompt: 'Escolha a construção mais natural em contextos formais e corporativos:',
    options: [
      'Had I known about the deadline, I would have submitted the report earlier.',
      'If I knew about the deadline yesterday, I will submit it earlier.',
      'Have I known about the deadline, I had submitted earlier.',
    ],
    correctIndex: 0,
    explanation: 'A inversão condicional ("Had I known...") substitui "If I had known" com elegância em contextos formais.',
  },
];

interface MinimalPairItem {
  pairTitle: string;
  focus: string;
  wordA: { text: string; ipa: string; meaning: string };
  wordB: { text: string; ipa: string; meaning: string };
  bg: string;
}

const MINIMAL_PAIRS: MinimalPairItem[] = [
  {
    pairTitle: 'Vogal Curta vs. Vogal Longa',
    focus: '/ɪ/ vs /iː/',
    wordA: { text: 'Ship', ipa: '/ʃɪp/', meaning: 'Navio (som curto e relaxado)' },
    wordB: { text: 'Sheep', ipa: '/ʃiːp/', meaning: 'Ovelha (som longo e firme)' },
    bg: '#FFF1F2',
  },
  {
    pairTitle: 'Consoante Dental vs. Alveolar',
    focus: '/θ/ vs /s/',
    wordA: { text: 'Think', ipa: '/θɪŋk/', meaning: 'Pensar (língua entre os dentes)' },
    wordB: { text: 'Sink', ipa: '/sɪŋk/', meaning: 'Pia / Afundar (som de "s")' },
    bg: '#EFF6FF',
  },
  {
    pairTitle: 'Abertura de Vogal Frontal',
    focus: '/æ/ vs /e/',
    wordA: { text: 'Bad', ipa: '/bæd/', meaning: 'Ruim (boca mais aberta)' },
    wordB: { text: 'Bed', ipa: '/bed/', meaning: 'Cama (som mais fechado)' },
    bg: '#FEF3C7',
  },
];

interface JourneyStage {
  index: number;
  name: string;
  tagline: string;
  bg: string;
  badgeText: string;
  goal: string;
  highlights: string[];
}

const JOURNEY_STAGES: JourneyStage[] = [
  {
    index: 0,
    name: 'Módulo 1: First Step',
    tagline: 'Base & Pronúncia IPA',
    bg: '#FFF1F2',
    badgeText: '#991B1B',
    goal: 'Construir segurança desde o zero, dominar os sons essenciais do inglês com o alfabeto fonético (IPA) e formar frases do dia a dia.',
    highlights: ['Apresentações e rotina', 'Sons reais do inglês (IPA)', 'Primeiros diálogos guiados'],
  },
  {
    index: 1,
    name: 'Módulo 2: Basic 02',
    tagline: 'Passado, Futuro & Autonomia',
    bg: '#FEF3C7',
    badgeText: '#92400E',
    goal: 'Expandir vocabulário prático para viagens, compras e experiências, ganhando agilidade para falar sobre o passado e planos futuros.',
    highlights: ['Histórias no passado', 'Planos e compromissos', 'Situações de viagem'],
  },
  {
    index: 2,
    name: 'Módulo 3: Intermediate 01',
    tagline: 'Fluidez & Conexão de Ideias',
    bg: '#EFF6FF',
    badgeText: '#1E40AF',
    goal: 'Destravar a conversação contínua conectando experiências passadas ao presente e compreendendo áudios em ritmo mais natural.',
    highlights: ['Experiências de vida', 'Compreensão auditiva real', 'Expressões do cotidiano'],
  },
  {
    index: 3,
    name: 'Módulo 4: Intermediate 02',
    tagline: 'Argumentação & Trabalho',
    bg: '#F0FDFA',
    badgeText: '#115E59',
    goal: 'Defender pontos de vista, lidar com situações hipotéticas e se comunicar com clareza em entrevistas e reuniões.',
    highlights: ['Opiniões e debates', 'Situações hipotéticas', 'Inglês para o trabalho'],
  },
  {
    index: 4,
    name: 'Módulo 5: Advanced 01',
    tagline: 'Precisão & Naturalidade',
    bg: '#F5F3FF',
    badgeText: '#5B21B6',
    goal: 'Refinar nuances gramaticais, phrasal verbs e vocabulário corporativo para compreender nativos sem depender de tradução mental.',
    highlights: ['Nuances e phrasal verbs', 'Apresentações profissionais', 'Escuta ativa sem legendas'],
  },
  {
    index: 5,
    name: 'Módulo 6: Advanced 02',
    tagline: 'Alta Performance & Domínio',
    bg: '#ECFDF5',
    badgeText: '#166534',
    goal: 'Consolidar fluência espontânea, sofisticação na fala e escrita para atuar com segurança em ambientes globais.',
    highlights: ['Comunicação espontânea', 'Inglês executivo e formal', 'Autonomia total no idioma'],
  },
];

const PACE_PROFILES: Record<
  number,
  {
    title: string;
    rhythmLabel: string;
    moduleEstimate: string;
    description: string;
  }
> = {
  1: {
    title: 'Ritmo Constante (1 aula/semana + prática leve)',
    rhythmLabel: 'Evolução gradual e sustentável',
    moduleEstimate: 'Ideal para quem tem agenda apertada e quer manter contato semanal sem perder o fio da meada.',
    description: 'Com 1 encontro semanal e revisões curtas na plataforma, você consolida cada tema no seu tempo.',
  },
  2: {
    title: 'Ritmo Equilibrado (2 aulas/semana)',
    rhythmLabel: 'Avanço consistente mês a mês',
    moduleEstimate: 'O ritmo mais escolhido pelos alunos para ganhar vocabulário e destravar a fala com regularidade.',
    description: 'Permite alternar teoria aplicada, treino de pronúncia IPA e prática de conversação toda semana.',
  },
  3: {
    title: 'Ritmo Acelerado (3 aulas/semana)',
    rhythmLabel: 'Alta retenção e ganho rápido de confiança',
    moduleEstimate: 'Excelente para quem busca evolução visível em poucos meses para trabalho, viagens ou entrevistas.',
    description: 'A frequência maior reduz o esquecimento entre aulas e acelera a naturalidade na fala.',
  },
  4: {
    title: 'Imersão Intensiva (4+ aulas/semana)',
    rhythmLabel: 'Máxima velocidade de evolução',
    moduleEstimate: 'Focado em metas de curto prazo, preparação intensiva e imersão diária no idioma.',
    description: 'Contato quase diário com o inglês, tarefas guiadas e acompanhamento próximo do professor.',
  },
};

export function ExploreTrailPage() {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState<number>(0);
  const [weeklyLessons, setWeeklyLessons] = useState<number>(2);
  const [selectedStageIndex, setSelectedStageIndex] = useState<number>(0);
  const [speakingWord, setSpeakingWord] = useState<string | null>(null);

  const currentQuestion = PLACEMENT_QUESTIONS[currentQuestionIdx];

  const quizResult = useMemo(() => {
    const answeredCount = Object.keys(answers).length;
    const score = PLACEMENT_QUESTIONS.reduce(
      (acc, q) => (answers[q.id] === q.correctIndex ? acc + 1 : acc),
      0
    );

    const isComplete = answeredCount === PLACEMENT_QUESTIONS.length;

    let recommendedStage = JOURNEY_STAGES[0];
    let headline = 'First Step — Comece com base forte e pronúncia clara';
    let summary =
      'Este pré-diagnóstico indica o ponto ideal para estruturar sua pronúncia com o alfabeto fonético (IPA) e ganhar segurança para formar frases desde as primeiras aulas.';

    if (score >= 3 && score <= 4) {
      recommendedStage = JOURNEY_STAGES[1];
      headline = 'Basic 02 — Consolide fundamentos e destrave o passado';
      summary =
        'Você já reconhece estruturas básicas! O próximo passo é ganhar agilidade com tempos passados, compreensão auditiva e diálogos do cotidiano.';
    } else if (score >= 5 && score <= 6) {
      recommendedStage = JOURNEY_STAGES[2];
      headline = 'Intermediate 01 — Hora de conectar ideias e ganhar fluidez';
      summary =
        'Ótima base! Você já entende contextos e estruturas essenciais e está pronto para expandir fluidez e compreensão auditiva.';
    } else if (score >= 7 && score <= 8) {
      recommendedStage = JOURNEY_STAGES[3];
      headline = 'Intermediate 02 — Aprimore precisão e argumentação';
      summary =
        'Seu domínio estrutural e auditivo já é sólido. O foco agora é refinar situações hipotéticas, vocabulário profissional e naturalidade.';
    } else if (score >= 9) {
      recommendedStage = JOURNEY_STAGES[4];
      headline = 'Advanced 01 / 02 — Lapidação de fluência e alta performance';
      summary =
        'Excelente desempenho! Você já domina nuances avançadas e pode focar em conversação de alto nível, phrasal verbs e inglês corporativo.';
    }

    return {
      answeredCount,
      score,
      isComplete,
      recommendedStage,
      headline,
      summary,
    };
  }, [answers]);

  const playPronunciation = (text: string, rate = 0.88) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = rate;
    setSpeakingWord(text);
    utterance.onend = () => setSpeakingWord(null);
    utterance.onerror = () => setSpeakingWord(null);
    window.speechSynthesis.speak(utterance);
  };

  const whatsappUrl = useMemo(() => {
    const text = quizResult.isComplete
      ? `Olá! Fiz o pré-nivelamento no site da T4 English (${quizResult.score}/${PLACEMENT_QUESTIONS.length} acertos — sugestão inicial: ${quizResult.recommendedStage.name}) e gostaria de agendar minha conversa diagnóstica!`
      : 'Olá! Estava explorando a trilha de estudos no site da T4 English e gostaria de saber mais sobre as aulas!';
    return `${WHATSAPP_BASE}?text=${encodeURIComponent(text)}`;
  }, [quizResult]);

  const activeStage = JOURNEY_STAGES[selectedStageIndex] ?? JOURNEY_STAGES[0];
  const activePace = PACE_PROFILES[weeklyLessons] ?? PACE_PROFILES[2];

  const cardStyle: CSSProperties = {
    backgroundColor: '#FFFFFF',
    border: '3px solid #181818',
    borderRadius: '20px',
    padding: '2rem',
    boxShadow: '7px 7px 0px #181818',
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#FDFBF7',
        backgroundImage: 'radial-gradient(#D6CFC2 1.5px, transparent 1.5px)',
        backgroundSize: '22px 22px',
        color: '#181818',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <style>{`
        .whatsapp-lateral-btn {
          transition: transform 0.16s ease, box-shadow 0.16s ease, background-color 0.16s ease;
        }
        .whatsapp-lateral-btn:hover {
          transform: translate(-2px, -2px);
          background-color: #1EBE5D !important;
          box-shadow: 6px 6px 0px #181818 !important;
        }
        .whatsapp-lateral-btn:active {
          transform: translate(1px, 1px);
          box-shadow: 2px 2px 0px #181818 !important;
        }
        .header-doodle-btn {
          transition: transform 0.15s ease, box-shadow 0.15s ease;
        }
        .header-doodle-btn:hover {
          transform: translate(-2px, -2px);
          box-shadow: 5px 5px 0px #181818 !important;
        }
      `}</style>

      {/* Cabeçalho Doodle Público */}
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
            padding: '0.65rem 1.35rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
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
                backgroundColor: '#FEF3C7',
                boxShadow: '3px 3px 0px #181818',
              }}
            >
              <ArrowLeft size={16} /> Voltar à Home
            </Link>

            <span style={{ fontWeight: 900, fontSize: '1.05rem', color: '#181818' }}>
              T4 English • <span style={{ color: '#E05A67' }}>Trilha & Nivelamento</span>
            </span>
          </div>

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
              Quem Somos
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
      </header>

      <main
        style={{
          flex: 1,
          maxWidth: '1080px',
          width: '100%',
          margin: '0 auto',
          padding: '2.5rem 1.5rem 5rem',
        }}
      >
        {/* Hero da Página */}
        <section style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              backgroundColor: '#FEE2E2',
              color: '#991B1B',
              border: '2px solid #181818',
              borderRadius: '999px',
              padding: '0.4rem 1.1rem',
              fontSize: '0.85rem',
              fontWeight: 900,
              boxShadow: '3px 3px 0px #181818',
              marginBottom: '1rem',
            }}
          >
            <Compass size={16} color="#E05A67" />
            <span>Pré-Nivelamento Interativo & Jornada de Estudos</span>
          </div>

          <h1
            style={{
              fontSize: 'clamp(1.9rem, 4.2vw, 3rem)',
              margin: '0 0 0.85rem 0',
              textTransform: 'uppercase',
              lineHeight: 1.12,
              textShadow: '2px 2px 0px #FFFFFF',
            }}
          >
            Descubra Seu Ponto de Partida na T4 English
          </h1>

          <p
            style={{
              maxWidth: '700px',
              margin: '0 auto',
              fontSize: '1.05rem',
              lineHeight: 1.6,
              color: '#333333',
              backgroundColor: 'rgba(255, 255, 255, 0.88)',
              padding: '0.85rem 1.25rem',
              borderRadius: '12px',
              border: '2px dashed rgba(24, 24, 24, 0.25)',
            }}
          >
            Faça nosso pré-nivelamento de 10 questões (com áudio, estrutura e situações reais) e
            conheça as etapas da nossa metodologia antes de conversar com o professor.
          </p>
        </section>

        {/* BLOCO 1: PRÉ-NIVELAMENTO PROGRESSIVO (1 QUESTÃO POR VEZ) */}
        <section style={{ ...cardStyle, marginBottom: '3rem' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem',
              marginBottom: '1.25rem',
              paddingBottom: '1rem',
              borderBottom: '2px dashed #E2D7C5',
            }}
          >
            <div>
              <span
                style={{
                  display: 'inline-block',
                  backgroundColor: '#FEF3C7',
                  border: '1.5px solid #181818',
                  borderRadius: '999px',
                  padding: '0.2rem 0.75rem',
                  fontSize: '0.75rem',
                  fontWeight: 900,
                  marginBottom: '0.4rem',
                }}
              >
                PASSO 1 • PRÉ-DIAGNÓSTICO ONLINE
              </span>
              <h2 style={{ margin: 0, fontSize: '1.55rem', fontWeight: 900 }}>
                Teste de Pré-Nivelamento ({PLACEMENT_QUESTIONS.length} Questões)
              </h2>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <span
                style={{
                  backgroundColor: '#F4EFE6',
                  border: '2px solid #181818',
                  borderRadius: '10px',
                  padding: '0.4rem 0.85rem',
                  fontWeight: 800,
                  fontSize: '0.85rem',
                }}
              >
                Progresso: {quizResult.answeredCount}/{PLACEMENT_QUESTIONS.length}
              </span>

              {quizResult.answeredCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setAnswers({});
                    setCurrentQuestionIdx(0);
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    backgroundColor: '#FFFFFF',
                    border: '2px solid #181818',
                    borderRadius: '10px',
                    padding: '0.4rem 0.75rem',
                    fontWeight: 800,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                  }}
                >
                  <RotateCcw size={14} /> Reiniciar
                </button>
              )}
            </div>
          </div>

          {/* Barra de navegação rápida entre as 10 questões */}
          <div
            style={{
              display: 'flex',
              gap: '0.45rem',
              flexWrap: 'wrap',
              marginBottom: '1.35rem',
            }}
          >
            {PLACEMENT_QUESTIONS.map((q, idx) => {
              const isCurrent = idx === currentQuestionIdx;
              const isAnswered = typeof answers[q.id] === 'number';
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentQuestionIdx(idx)}
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '10px',
                    border: isCurrent ? '2.5px solid #181818' : '1.5px solid #181818',
                    backgroundColor: isCurrent
                      ? '#E05A67'
                      : isAnswered
                        ? '#DCFCE7'
                        : '#FDFBF7',
                    color: isCurrent ? '#FFFFFF' : '#181818',
                    fontWeight: 900,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    boxShadow: isCurrent ? '2px 2px 0px #181818' : 'none',
                  }}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          {/* Cartão da Questão Atual */}
          {currentQuestion && (() => {
            const chosen = answers[currentQuestion.id];
            const hasAnswered = typeof chosen === 'number';
            const isAudioPlaying = speakingWord === currentQuestion.audioPrompt;

            return (
              <div
                style={{
                  backgroundColor: '#FDFBF7',
                  border: '2.5px solid #181818',
                  borderRadius: '16px',
                  padding: '1.4rem',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.5rem',
                    marginBottom: '0.85rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <span
                    style={{
                      fontSize: '0.76rem',
                      fontWeight: 900,
                      backgroundColor: '#FEF3C7',
                      color: '#92400E',
                      border: '1.5px solid #181818',
                      borderRadius: '999px',
                      padding: '0.2rem 0.65rem',
                    }}
                  >
                    Questão {currentQuestionIdx + 1} de {PLACEMENT_QUESTIONS.length} •{' '}
                    {currentQuestion.skillTag}
                  </span>

                  <span
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 800,
                      backgroundColor: '#EFF6FF',
                      color: '#1E40AF',
                      border: '1.5px solid #181818',
                      borderRadius: '999px',
                      padding: '0.2rem 0.65rem',
                    }}
                  >
                    Faixa: {currentQuestion.levelTag}
                  </span>
                </div>

                <div
                  style={{
                    fontWeight: 800,
                    fontSize: '1.08rem',
                    color: '#181818',
                    marginBottom: currentQuestion.audioPrompt ? '0.9rem' : '1rem',
                  }}
                >
                  {currentQuestion.prompt}
                </div>

                {/* Botão de Áudio para Questões de Listening */}
                {currentQuestion.audioPrompt && (
                  <div style={{ marginBottom: '1rem' }}>
                    <button
                      type="button"
                      onClick={() => playPronunciation(currentQuestion.audioPrompt!, 0.85)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.6rem',
                        backgroundColor: isAudioPlaying ? '#E05A67' : '#DBEAFE',
                        color: isAudioPlaying ? '#FFFFFF' : '#181818',
                        border: '2px solid #181818',
                        borderRadius: '12px',
                        padding: '0.6rem 1.1rem',
                        fontWeight: 900,
                        fontSize: '0.9rem',
                        cursor: 'pointer',
                        boxShadow: '3px 3px 0px #181818',
                      }}
                    >
                      <Headphones size={18} />
                      <span>{isAudioPlaying ? 'Reproduzindo áudio...' : 'Ouvir Áudio da Questão'}</span>
                    </button>
                  </div>
                )}

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                    gap: '0.75rem',
                  }}
                >
                  {currentQuestion.options.map((opt, optIdx) => {
                    const isSelected = chosen === optIdx;
                    const isCorrect = optIdx === currentQuestion.correctIndex;

                    let bg = '#FFFFFF';
                    if (hasAnswered && isSelected && isCorrect) bg = '#DCFCE7';
                    else if (hasAnswered && isSelected && !isCorrect) bg = '#FEE2E2';
                    else if (hasAnswered && isCorrect) bg = '#F0FDF4';

                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optIdx }))
                        }
                        style={{
                          textAlign: 'left',
                          backgroundColor: bg,
                          border: isSelected ? '2.5px solid #181818' : '2px solid #181818',
                          borderRadius: '11px',
                          padding: '0.8rem 0.95rem',
                          fontWeight: isSelected ? 800 : 600,
                          fontSize: '0.92rem',
                          color: '#181818',
                          cursor: 'pointer',
                          boxShadow: isSelected ? '3px 3px 0px #181818' : 'none',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '0.5rem',
                        }}
                      >
                        <span>{opt}</span>
                        {hasAnswered && isCorrect && (
                          <CheckCircle2 size={17} color="#166534" style={{ flexShrink: 0 }} />
                        )}
                      </button>
                    );
                  })}
                </div>

                {hasAnswered && (
                  <div
                    style={{
                      marginTop: '0.85rem',
                      fontSize: '0.86rem',
                      color: '#333333',
                      backgroundColor: '#FFFFFF',
                      border: '1.5px dashed #181818',
                      borderRadius: '9px',
                      padding: '0.65rem 0.85rem',
                    }}
                  >
                    <strong>Explicação:</strong> {currentQuestion.explanation}
                  </div>
                )}

                {/* Controles Anterior / Próxima */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginTop: '1.15rem',
                    paddingTop: '0.85rem',
                    borderTop: '1.5px dashed #D6CFC2',
                  }}
                >
                  <button
                    type="button"
                    disabled={currentQuestionIdx === 0}
                    onClick={() => setCurrentQuestionIdx((prev) => Math.max(0, prev - 1))}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      backgroundColor: '#FFFFFF',
                      border: '2px solid #181818',
                      borderRadius: '10px',
                      padding: '0.45rem 0.9rem',
                      fontWeight: 800,
                      fontSize: '0.85rem',
                      opacity: currentQuestionIdx === 0 ? 0.45 : 1,
                      cursor: currentQuestionIdx === 0 ? 'not-allowed' : 'pointer',
                    }}
                  >
                    <ChevronLeft size={16} /> Anterior
                  </button>

                  {currentQuestionIdx < PLACEMENT_QUESTIONS.length - 1 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentQuestionIdx((prev) =>
                          Math.min(PLACEMENT_QUESTIONS.length - 1, prev + 1)
                        )
                      }
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        backgroundColor: '#FEF3C7',
                        border: '2px solid #181818',
                        borderRadius: '10px',
                        padding: '0.45rem 0.95rem',
                        fontWeight: 800,
                        fontSize: '0.85rem',
                        cursor: 'pointer',
                        boxShadow: '2px 2px 0px #181818',
                      }}
                    >
                      Próxima Questão <ChevronRight size={16} />
                    </button>
                  ) : (
                    <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#555555' }}>
                      Última questão do teste
                    </span>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Card de Resultado do Pré-Nivelamento */}
          {quizResult.isComplete && (
            <div
              style={{
                marginTop: '1.75rem',
                backgroundColor: '#ECFDF5',
                border: '3px solid #181818',
                borderRadius: '16px',
                padding: '1.5rem',
                boxShadow: '5px 5px 0px #181818',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.55rem',
                  fontSize: '0.8rem',
                  fontWeight: 900,
                  color: '#065F46',
                  textTransform: 'uppercase',
                  marginBottom: '0.35rem',
                }}
              >
                <Award size={18} color="#059669" />
                <span>
                  Pré-Diagnóstico: {quizResult.score} de {PLACEMENT_QUESTIONS.length} acertos
                </span>
              </div>

              <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.35rem', fontWeight: 900 }}>
                {quizResult.headline}
              </h3>
              <p style={{ margin: '0 0 0.75rem 0', color: '#1F2937', lineHeight: 1.55 }}>
                {quizResult.summary}
              </p>
              <p
                style={{
                  margin: '0 0 1.2rem 0',
                  fontSize: '0.85rem',
                  color: '#065F46',
                  backgroundColor: '#FFFFFF',
                  border: '1.5px solid #181818',
                  borderRadius: '10px',
                  padding: '0.6rem 0.85rem',
                }}
              >
                <strong>Importante:</strong> Este resultado é uma estimativa inicial de estrutura e
                compreensão. A definição exata da sua turma/módulo é confirmada em uma breve
                conversa oral com o professor.
              </p>

              <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap' }}>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.55rem',
                    backgroundColor: '#25D366',
                    color: '#181818',
                    border: '2.5px solid #181818',
                    borderRadius: '12px',
                    padding: '0.75rem 1.25rem',
                    fontWeight: 900,
                    fontSize: '0.92rem',
                    textDecoration: 'none',
                    boxShadow: '3px 3px 0px #181818',
                  }}
                >
                  <WhatsAppIcon size={18} />
                  <span>Agendar Conversa Diagnóstica</span>
                </a>

                <Link
                  to="/login"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    backgroundColor: '#E05A67',
                    color: '#FFFFFF',
                    border: '2.5px solid #181818',
                    borderRadius: '12px',
                    padding: '0.75rem 1.25rem',
                    fontWeight: 900,
                    fontSize: '0.92rem',
                    textDecoration: 'none',
                    boxShadow: '3px 3px 0px #181818',
                  }}
                >
                  <span>Acessar Plataforma</span>
                  <ArrowRight size={17} />
                </Link>
              </div>
            </div>
          )}
        </section>

        {/* BLOCO 2: JORNADA EM 6 ETAPAS (SEM EXPOR CONTEÚDO INTERNO) */}
        <section style={{ ...cardStyle, marginBottom: '3rem' }}>
          <div style={{ marginBottom: '1.5rem' }}>
            <span
              style={{
                display: 'inline-block',
                backgroundColor: '#DBEAFE',
                color: '#1E40AF',
                border: '1.5px solid #181818',
                borderRadius: '999px',
                padding: '0.2rem 0.75rem',
                fontSize: '0.75rem',
                fontWeight: 900,
                marginBottom: '0.4rem',
              }}
            >
              JORNADA DE EVOLUÇÃO
            </span>
            <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 900 }}>
              Conheça as 6 Etapas Até a Fluência
            </h2>
            <p style={{ margin: '0.35rem 0 0 0', color: '#4B5563', fontSize: '0.95rem' }}>
              Selecione uma etapa para ver quais habilidades práticas você desenvolve em cada fase.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))',
              gap: '0.75rem',
              marginBottom: '1.5rem',
            }}
          >
            {JOURNEY_STAGES.map((stage) => {
              const isSelected = stage.index === selectedStageIndex;
              return (
                <button
                  key={stage.name}
                  type="button"
                  onClick={() => setSelectedStageIndex(stage.index)}
                  style={{
                    textAlign: 'left',
                    backgroundColor: isSelected ? stage.bg : '#FDFBF7',
                    border: isSelected ? '2.5px solid #181818' : '2px solid #181818',
                    borderRadius: '12px',
                    padding: '0.85rem',
                    cursor: 'pointer',
                    boxShadow: isSelected ? '4px 4px 0px #181818' : 'none',
                  }}
                >
                  <div style={{ fontSize: '0.72rem', fontWeight: 900, color: stage.badgeText }}>
                    ETAPA {stage.index + 1}
                  </div>
                  <div style={{ fontWeight: 900, fontSize: '0.95rem', margin: '0.2rem 0' }}>
                    {stage.name}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#555555', fontWeight: 700 }}>
                    {stage.tagline}
                  </div>
                </button>
              );
            })}
          </div>

          <div
            style={{
              backgroundColor: activeStage.bg,
              border: '2.5px solid #181818',
              borderRadius: '14px',
              padding: '1.35rem',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.5rem',
                marginBottom: '0.6rem',
              }}
            >
              <h3
                style={{
                  margin: 0,
                  fontSize: '1.25rem',
                  fontWeight: 900,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                <Layers size={20} color="#E05A67" />
                <span>{activeStage.name}</span>
              </h3>

              <span
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '1.5px solid #181818',
                  borderRadius: '999px',
                  padding: '0.2rem 0.75rem',
                  fontSize: '0.78rem',
                  fontWeight: 800,
                }}
              >
                {activeStage.tagline}
              </span>
            </div>

            <p style={{ margin: '0 0 1rem 0', color: '#1F2937', lineHeight: 1.55 }}>
              <strong>O que você conquista:</strong> {activeStage.goal}
            </p>

            <div>
              <div
                style={{
                  fontSize: '0.76rem',
                  fontWeight: 900,
                  textTransform: 'uppercase',
                  marginBottom: '0.45rem',
                }}
              >
                Foco prático desta etapa:
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {activeStage.highlights.map((item) => (
                  <span
                    key={item}
                    style={{
                      backgroundColor: '#FFFFFF',
                      border: '1.5px solid #181818',
                      borderRadius: '8px',
                      padding: '0.35rem 0.75rem',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                    }}
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* BLOCO 3: SIMULADOR DE RITMO DE ESTUDO */}
        <section style={{ ...cardStyle, backgroundColor: '#FFFBEB', marginBottom: '3rem' }}>
          <div style={{ marginBottom: '1.25rem' }}>
            <span
              style={{
                display: 'inline-block',
                backgroundColor: '#FDE68A',
                border: '1.5px solid #181818',
                borderRadius: '999px',
                padding: '0.2rem 0.75rem',
                fontSize: '0.75rem',
                fontWeight: 900,
                marginBottom: '0.4rem',
              }}
            >
              ROTINA PERSONALIZADA
            </span>
            <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 900 }}>
              Escolha o Ritmo Ideal Para Sua Rotina
            </h2>
            <p style={{ margin: '0.35rem 0 0 0', color: '#4B5563', fontSize: '0.95rem' }}>
              Veja como funciona o acompanhamento conforme a sua disponibilidade semanal de aulas.
            </p>
          </div>

          <div
            style={{
              display: 'flex',
              gap: '0.65rem',
              flexWrap: 'wrap',
              marginBottom: '1.5rem',
            }}
          >
            {[1, 2, 3, 4].map((pace) => {
              const isSelected = weeklyLessons === pace;
              return (
                <button
                  key={pace}
                  type="button"
                  onClick={() => setWeeklyLessons(pace)}
                  style={{
                    backgroundColor: isSelected ? '#E05A67' : '#FFFFFF',
                    color: isSelected ? '#FFFFFF' : '#181818',
                    border: '2.5px solid #181818',
                    borderRadius: '12px',
                    padding: '0.65rem 1.15rem',
                    fontWeight: 900,
                    fontSize: '0.95rem',
                    cursor: 'pointer',
                    boxShadow: isSelected ? '3px 3px 0px #181818' : '2px 2px 0px #181818',
                  }}
                >
                  {pace === 4 ? '4+ aulas / semana' : `${pace} ${pace === 1 ? 'aula' : 'aulas'} / semana`}
                </button>
              );
            })}
          </div>

          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '2px solid #181818',
              borderRadius: '14px',
              padding: '1.25rem',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                fontSize: '0.78rem',
                fontWeight: 900,
                color: '#991B1B',
              }}
            >
              <Calendar size={16} color="#E05A67" />
              <span>{activePace.rhythmLabel.toUpperCase()}</span>
            </div>
            <div style={{ fontSize: '1.25rem', fontWeight: 900, margin: '0.35rem 0' }}>
              {activePace.title}
            </div>
            <p style={{ margin: '0 0 0.45rem 0', fontSize: '0.92rem', color: '#1F2937' }}>
              {activePace.moduleEstimate}
            </p>
            <p style={{ margin: 0, fontSize: '0.86rem', color: '#555555' }}>
              {activePace.description}
            </p>
          </div>
        </section>

        {/* BLOCO 4: LABORATÓRIO DE PARES MÍNIMOS (IPA) */}
        <section style={cardStyle}>
          <div style={{ marginBottom: '1.5rem' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                backgroundColor: '#FEE2E2',
                color: '#991B1B',
                border: '1.5px solid #181818',
                borderRadius: '999px',
                padding: '0.2rem 0.75rem',
                fontSize: '0.75rem',
                fontWeight: 900,
                marginBottom: '0.4rem',
              }}
            >
              <Sparkles size={13} /> TREINO AUDITIVO IPA
            </span>
            <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 900 }}>
              Pares Mínimos: Ouça a Diferença Entre Sons Parecidos
            </h2>
            <p style={{ margin: '0.35rem 0 0 0', color: '#4B5563', fontSize: '0.95rem' }}>
              Clique nas palavras abaixo para comparar sons que costumam gerar confusão para
              brasileiros.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
              gap: '1.15rem',
            }}
          >
            {MINIMAL_PAIRS.map((pair) => (
              <div
                key={pair.pairTitle}
                style={{
                  backgroundColor: pair.bg,
                  border: '2.5px solid #181818',
                  borderRadius: '14px',
                  padding: '1.15rem',
                  boxShadow: '4px 4px 0px #181818',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '0.85rem',
                  }}
                >
                  <span style={{ fontWeight: 900, fontSize: '0.9rem' }}>{pair.pairTitle}</span>
                  <span
                    style={{
                      backgroundColor: '#FFFFFF',
                      border: '1.5px solid #181818',
                      borderRadius: '999px',
                      padding: '0.15rem 0.55rem',
                      fontFamily: 'serif',
                      fontWeight: 900,
                      fontSize: '0.82rem',
                    }}
                  >
                    {pair.focus}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  {[pair.wordA, pair.wordB].map((w) => {
                    const isPlaying = speakingWord === w.text;
                    return (
                      <button
                        key={w.text}
                        type="button"
                        onClick={() => playPronunciation(w.text)}
                        style={{
                          textAlign: 'left',
                          backgroundColor: '#FFFFFF',
                          border: '2px solid #181818',
                          borderRadius: '10px',
                          padding: '0.65rem 0.85rem',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '0.6rem',
                          boxShadow: isPlaying ? '1px 1px 0px #181818' : '3px 3px 0px #181818',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 900, fontSize: '1rem', color: '#181818' }}>
                            {w.text}{' '}
                            <span style={{ fontFamily: 'serif', color: '#E05A67' }}>{w.ipa}</span>
                          </div>
                          <div style={{ fontSize: '0.78rem', color: '#555555' }}>{w.meaning}</div>
                        </div>

                        <span
                          style={{
                            width: '34px',
                            height: '34px',
                            borderRadius: '50%',
                            backgroundColor: isPlaying ? '#E05A67' : '#FEF3C7',
                            color: isPlaying ? '#FFFFFF' : '#181818',
                            border: '1.5px solid #181818',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <Volume2 size={16} />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* BOTÃO FLUTUANTE DO WHATSAPP NA LATERAL DIREITA */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Falar pelo WhatsApp (61) 99824-6030"
        title="Tirar dúvidas no WhatsApp: (61) 99824-6030"
        className="whatsapp-lateral-btn"
        style={{
          position: 'fixed',
          right: '18px',
          bottom: '22px',
          zIndex: 35,
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.55rem',
          backgroundColor: '#25D366',
          color: '#181818',
          border: '2.5px solid #181818',
          borderRadius: '999px',
          padding: '0.68rem 1.2rem',
          fontWeight: 900,
          fontSize: '0.88rem',
          textDecoration: 'none',
          boxShadow: '4px 4px 0px #181818',
        }}
      >
        <WhatsAppIcon size={20} />
        <span>WhatsApp</span>
      </a>

      {/* Rodapé Padrão */}
      <footer
        style={{
          backgroundColor: '#181818',
          color: '#FFFFFF',
          borderTop: '4px solid #070707',
          padding: '2.5rem 1.5rem 1.75rem',
        }}
      >
        <div
          style={{
            maxWidth: '1040px',
            margin: '0 auto',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1.25rem',
          }}
        >
          <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap', fontSize: '0.9rem' }}>
            <Link to="/" style={{ color: '#D4D4D4', textDecoration: 'none', fontWeight: 700 }}>
              Início
            </Link>
            <Link
              to="/quem-somos"
              style={{ color: '#D4D4D4', textDecoration: 'none', fontWeight: 700 }}
            >
              Quem Somos
            </Link>
            <Link to="/login" style={{ color: '#E05A67', textDecoration: 'none', fontWeight: 800 }}>
              Entrar na Plataforma
            </Link>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '1.25rem',
              flexWrap: 'wrap',
              color: '#D4D4D4',
              fontSize: '0.88rem',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
              <Mail size={15} color="#E05A67" /> contato@t4english.com
            </span>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                color: '#D4D4D4',
                textDecoration: 'none',
              }}
            >
              <Phone size={15} color="#E05A67" /> (61) 99824-6030
            </a>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
              <MapPin size={15} color="#E05A67" /> Brasília, DF
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}