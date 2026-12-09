import { useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, Info, Sparkles, Filter, Gauge, Play, Square } from 'lucide-react';
import {
  IPA_PHONEMES,
  IPA_SUBGROUP_STYLES,
  type IpaCategory,
  type IpaPhoneme,
  type IpaSubGroup,
} from '../data/ipaCatalog';
import {
  speakEnglish,
  stopEnglishSpeech,
  type SpeechSpeed,
} from '../utils/pronunciation';

export function IpaDetailViewer() {
  const [selectedPhoneme, setSelectedPhoneme] = useState<IpaPhoneme>(IPA_PHONEMES[1]); // /i:/
  const [activeFilter, setActiveFilter] = useState<'all' | IpaCategory>('all');
  const [speakingText, setSpeakingText] = useState<string | null>(null);
  const [speechSpeed, setSpeechSpeed] = useState<SpeechSpeed>('normal');
  const [isPlayingSequence, setIsPlayingSequence] = useState(false);

  const sequenceRunIdRef = useRef(0);

  // Garante carregamento inicial da lista de vozes do navegador e limpa áudio ao sair da tela
  useEffect(() => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    }

    return () => {
      sequenceRunIdRef.current += 1;
      stopEnglishSpeech();
    };
  }, []);

  const stopAllAudio = () => {
    sequenceRunIdRef.current += 1;
    setIsPlayingSequence(false);
    setSpeakingText(null);
    stopEnglishSpeech();
  };

  const speakWord = (word: string) => {
    sequenceRunIdRef.current += 1;
    setIsPlayingSequence(false);

    speakEnglish(word, {
      speed: speechSpeed,
      onStart: () => setSpeakingText(word),
      onEnd: () => setSpeakingText((prev) => (prev === word ? null : prev)),
    });
  };

  const speakAllExamplesSequentially = async () => {
    if (isPlayingSequence) {
      stopAllAudio();
      return;
    }

    const runId = sequenceRunIdRef.current + 1;
    sequenceRunIdRef.current = runId;
    setIsPlayingSequence(true);

    const wordsToRead = selectedPhoneme.examples;

    for (let i = 0; i < wordsToRead.length; i += 1) {
      if (sequenceRunIdRef.current !== runId) return;

      const word = wordsToRead[i];
      await new Promise<void>((resolve) => {
        speakEnglish(word, {
          speed: speechSpeed,
          onStart: () => {
            if (sequenceRunIdRef.current === runId) {
              setSpeakingText(word);
            }
          },
          onEnd: () => {
            if (sequenceRunIdRef.current === runId) {
              setSpeakingText(null);
            }
            resolve();
          },
        });
      });

      // Pausa didática entre uma palavra e outra
      if (i < wordsToRead.length - 1 && sequenceRunIdRef.current === runId) {
        await new Promise<void>((resolve) => window.setTimeout(resolve, 650));
      }
    }

    if (sequenceRunIdRef.current === runId) {
      setIsPlayingSequence(false);
      setSpeakingText(null);
    }
  };

  const handleSelectPhoneme = (item: IpaPhoneme) => {
    stopAllAudio();
    setSelectedPhoneme(item);
  };

  const filteredPhonemes = useMemo(() => {
    if (activeFilter === 'all') return IPA_PHONEMES;
    return IPA_PHONEMES.filter((item) => item.category === activeFilter);
  }, [activeFilter]);

  const counts = useMemo(
    () => ({
      vowel: IPA_PHONEMES.filter((p) => p.category === 'vowel').length,
      diphthong: IPA_PHONEMES.filter((p) => p.category === 'diphthong').length,
      consonant: IPA_PHONEMES.filter((p) => p.category === 'consonant').length,
      all: IPA_PHONEMES.length,
    }),
    []
  );

  const selectedStyle = IPA_SUBGROUP_STYLES[selectedPhoneme.subGroup];
  const isMainWordPlaying = speakingText === selectedPhoneme.mainWord;

  const filterTitleMap: Record<'all' | IpaCategory, string> = {
    all: 'Todos os Sons (44)',
    vowel: 'Vogais (Vowels)',
    diphthong: 'Ditongos (Diphthongs)',
    consonant: 'Consoantes (Consonants)',
  };

  return (
    <div style={{ paddingBottom: '3rem' }}>
      {/* Cabeçalho */}
      <div style={{ marginBottom: '1.25rem' }}>
        <h1
          style={{
            fontSize: '2rem',
            color: 'var(--text-main)',
            marginBottom: '0.25rem',
            textTransform: 'uppercase',
          }}
        >
          Tabela de Sons IPA
        </h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>
          Explore os sons, veja como articular cada símbolo fonético e pratique com pronúncia pausada.
        </p>

        {/* Barra de Dica + Seletor de Ritmo da Pronúncia */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.85rem',
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              backgroundColor: '#FFFFFF',
              border: '2px solid #181818',
              borderRadius: '10px',
              padding: '0.55rem 1rem',
              boxShadow: '3px 3px 0px #181818',
              fontSize: '0.9rem',
            }}
          >
            <Sparkles size={16} color="#E05A67" />
            <span>
              <strong>Dica:</strong> escolha um símbolo abaixo e ouça no ritmo ideal para treinar sua fala.
            </span>
          </div>

          {/* Controle de Velocidade */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              backgroundColor: '#F4EFE6',
              border: '2px solid #181818',
              borderRadius: '12px',
              padding: '0.3rem 0.45rem',
              boxShadow: '3px 3px 0px #181818',
            }}
          >
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                fontSize: '0.78rem',
                fontWeight: 800,
                padding: '0 0.35rem',
                color: '#181818',
              }}
            >
              <Gauge size={15} color="#E05A67" />
              Ritmo:
            </span>

            <button
              type="button"
              onClick={() => {
                stopAllAudio();
                setSpeechSpeed('normal');
              }}
              style={{
                padding: '0.32rem 0.7rem',
                borderRadius: '8px',
                border:
                  speechSpeed === 'normal'
                    ? '2px solid #181818'
                    : '2px solid transparent',
                backgroundColor:
                  speechSpeed === 'normal' ? '#FFFFFF' : 'transparent',
                color: '#181818',
                fontWeight: 800,
                fontSize: '0.8rem',
                cursor: 'pointer',
              }}
            >
              Pausado (0.7x)
            </button>

            <button
              type="button"
              onClick={() => {
                stopAllAudio();
                setSpeechSpeed('slow');
              }}
              style={{
                padding: '0.32rem 0.7rem',
                borderRadius: '8px',
                border:
                  speechSpeed === 'slow'
                    ? '2px solid #181818'
                    : '2px solid transparent',
                backgroundColor:
                  speechSpeed === 'slow' ? '#FEF3C7' : 'transparent',
                color: '#181818',
                fontWeight: 800,
                fontSize: '0.8rem',
                cursor: 'pointer',
              }}
            >
              Bem Lento (0.5x)
            </button>
          </div>
        </div>
      </div>

      {/* CARTÃO DE DESTAQUE DO SÍMBOLO SELECIONADO */}
      <div
        className="doodle-card"
        style={{
          backgroundColor: '#FFFFFF',
          border: '3px solid #181818',
          borderRadius: '18px',
          padding: '1.75rem',
          boxShadow: '7px 7px 0px #181818',
          marginBottom: '2rem',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '1rem',
            marginBottom: '1.25rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.1rem', flexWrap: 'wrap' }}>
            <div
              style={{
                backgroundColor: selectedStyle.bg,
                border: '3px solid #181818',
                borderRadius: '14px',
                padding: '0.75rem 1.25rem',
                boxShadow: '3px 3px 0px #181818',
                fontSize: '2.1rem',
                fontWeight: 800,
                fontFamily: 'serif',
                color: '#181818',
                lineHeight: 1,
              }}
            >
              {selectedPhoneme.symbol}
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span
                  style={{
                    backgroundColor: selectedStyle.badgeBg,
                    border: '1.5px solid #181818',
                    borderRadius: '999px',
                    padding: '0.15rem 0.65rem',
                    fontSize: '0.75rem',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                  }}
                >
                  {selectedStyle.label}
                </span>
                {selectedPhoneme.name && (
                  <span
                    style={{
                      fontSize: '1.15rem',
                      fontWeight: 800,
                      color: '#E05A67',
                    }}
                  >
                    {selectedPhoneme.name}
                  </span>
                )}
              </div>

              <div
                style={{
                  fontSize: '1.45rem',
                  fontWeight: 800,
                  color: '#181818',
                  marginTop: '0.25rem',
                }}
              >
                {selectedPhoneme.mainWord}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => speakWord(selectedPhoneme.mainWord)}
            title={`Ouvir "${selectedPhoneme.mainWord}"`}
            style={{
              width: '50px',
              height: '50px',
              borderRadius: '50%',
              backgroundColor: isMainWordPlaying ? '#181818' : '#E05A67',
              color: '#FFFFFF',
              border: '2.5px solid #181818',
              boxShadow: isMainWordPlaying ? '1px 1px 0px #181818' : '3px 3px 0px #181818',
              transform: isMainWordPlaying ? 'translate(2px, 2px)' : 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
              transition: 'all 0.15s ease',
            }}
          >
            <Volume2 size={22} />
          </button>
        </div>

        <div style={{ marginBottom: '1.25rem' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontWeight: 800,
              fontSize: '0.9rem',
              marginBottom: '0.35rem',
            }}
          >
            <Info size={16} color="#181818" />
            <span>Como fazer o som?</span>
          </div>
          <p style={{ color: '#333333', fontSize: '0.95rem', margin: '0 0 0.9rem 0' }}>
            {selectedPhoneme.description}
          </p>

          <div
            style={{
              display: 'inline-block',
              backgroundColor: '#F4EFE6',
              border: '2px solid #181818',
              borderRadius: '10px',
              padding: '0.75rem 1.25rem',
              fontWeight: 800,
              fontSize: '0.95rem',
              color: '#181818',
            }}
          >
            {selectedPhoneme.mouthCue}
          </div>
        </div>

        <div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.5rem',
              marginBottom: '0.65rem',
            }}
          >
            <span style={{ fontWeight: 800, fontSize: '0.9rem' }}>
              Exemplos de palavras
            </span>

            <button
              type="button"
              onClick={speakAllExamplesSequentially}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                backgroundColor: isPlayingSequence ? '#FEE2E2' : '#F4EFE6',
                color: '#181818',
                border: '2px solid #181818',
                borderRadius: '8px',
                padding: '0.3rem 0.7rem',
                fontSize: '0.78rem',
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: '2px 2px 0px #181818',
              }}
            >
              {isPlayingSequence ? (
                <>
                  <Square size={12} fill="#E05A67" color="#E05A67" />
                  <span>Parar leitura</span>
                </>
              ) : (
                <>
                  <Play size={13} fill="#E05A67" color="#E05A67" />
                  <span>Ouvir todos pausadamente</span>
                </>
              )}
            </button>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              gap: '0.75rem',
            }}
          >
            {selectedPhoneme.examples.map((word) => {
              const isPlaying = speakingText === word;
              return (
                <button
                  key={word}
                  type="button"
                  onClick={() => speakWord(word)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: isPlaying ? '#FEE2E2' : '#FFFFFF',
                    border: '2px solid #181818',
                    borderRadius: '10px',
                    padding: '0.6rem 0.9rem',
                    fontWeight: 700,
                    fontSize: '0.95rem',
                    color: '#181818',
                    cursor: 'pointer',
                    boxShadow: isPlaying ? '1px 1px 0px #181818' : '2px 2px 0px #181818',
                    transform: isPlaying ? 'translate(1px, 1px)' : 'none',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <span>{word}</span>
                  <span
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '50%',
                      backgroundColor: isPlaying ? '#181818' : '#E05A67',
                      color: '#FFFFFF',
                      border: '1.5px solid #181818',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Volume2 size={14} />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* BARRA DE FILTROS + LEGENDA DE CORES */}
      <div style={{ marginBottom: '1.25rem' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontWeight: 800,
            fontSize: '1rem',
            marginBottom: '0.75rem',
          }}
        >
          <Filter size={17} color="#E05A67" />
          <span>Mais sons — {filterTitleMap[activeFilter]}</span>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
            marginBottom: '0.9rem',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
            <button
              type="button"
              onClick={() => setActiveFilter('vowel')}
              style={{
                backgroundColor: activeFilter === 'vowel' ? '#181818' : '#CFF4FC',
                color: activeFilter === 'vowel' ? '#FFFFFF' : '#181818',
                border: '2px solid #181818',
                borderRadius: '999px',
                padding: '0.45rem 1rem',
                fontWeight: 800,
                fontSize: '0.88rem',
                cursor: 'pointer',
                boxShadow: activeFilter === 'vowel' ? 'none' : '2px 2px 0px #181818',
              }}
            >
              Vogais ({counts.vowel})
            </button>

            <button
              type="button"
              onClick={() => setActiveFilter('diphthong')}
              style={{
                backgroundColor: activeFilter === 'diphthong' ? '#181818' : '#D4E6C3',
                color: activeFilter === 'diphthong' ? '#FFFFFF' : '#181818',
                border: '2px solid #181818',
                borderRadius: '999px',
                padding: '0.45rem 1rem',
                fontWeight: 800,
                fontSize: '0.88rem',
                cursor: 'pointer',
                boxShadow: activeFilter === 'diphthong' ? 'none' : '2px 2px 0px #181818',
              }}
            >
              Ditongos ({counts.diphthong})
            </button>

            <button
              type="button"
              onClick={() => setActiveFilter('consonant')}
              style={{
                backgroundColor: activeFilter === 'consonant' ? '#181818' : '#FCC484',
                color: activeFilter === 'consonant' ? '#FFFFFF' : '#181818',
                border: '2px solid #181818',
                borderRadius: '999px',
                padding: '0.45rem 1rem',
                fontWeight: 800,
                fontSize: '0.88rem',
                cursor: 'pointer',
                boxShadow: activeFilter === 'consonant' ? 'none' : '2px 2px 0px #181818',
              }}
            >
              Consoantes ({counts.consonant})
            </button>

            <button
              type="button"
              onClick={() => setActiveFilter('all')}
              style={{
                backgroundColor: activeFilter === 'all' ? '#181818' : '#FFFFFF',
                color: activeFilter === 'all' ? '#FFFFFF' : '#181818',
                border: '2px solid #181818',
                borderRadius: '999px',
                padding: '0.45rem 1rem',
                fontWeight: 800,
                fontSize: '0.88rem',
                cursor: 'pointer',
                boxShadow: activeFilter === 'all' ? 'none' : '2px 2px 0px #181818',
              }}
            >
              Todos ({counts.all})
            </button>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.65rem',
              fontSize: '0.78rem',
              fontWeight: 700,
            }}
          >
            {(Object.keys(IPA_SUBGROUP_STYLES) as IpaSubGroup[]).map((key) => (
              <span
                key={key}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  backgroundColor: '#FFFFFF',
                  border: '1.5px solid #181818',
                  borderRadius: '8px',
                  padding: '0.2rem 0.55rem',
                }}
              >
                <span
                  style={{
                    width: '12px',
                    height: '12px',
                    borderRadius: '3px',
                    backgroundColor: IPA_SUBGROUP_STYLES[key].bg,
                    border: '1.5px solid #181818',
                  }}
                />
                {IPA_SUBGROUP_STYLES[key].label}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* GRADE COLORIDA DOS 44 SÍMBOLOS IPA */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(115px, 1fr))',
          gap: '0.75rem',
        }}
      >
        {filteredPhonemes.map((item) => {
          const isSelected = selectedPhoneme.id === item.id;
          const styleInfo = IPA_SUBGROUP_STYLES[item.subGroup];

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectPhoneme(item)}
              style={{
                backgroundColor: styleInfo.bg,
                border: isSelected ? '3px solid #E05A67' : '2.5px solid #181818',
                borderRadius: '12px',
                padding: '0.85rem 0.5rem',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem',
                cursor: 'pointer',
                boxShadow: isSelected ? '4px 4px 0px #181818' : '2px 2px 0px #181818',
                transform: isSelected ? 'translateY(-3px)' : 'none',
                transition: 'all 0.15s ease',
              }}
            >
              <span
                style={{
                  fontSize: '1.45rem',
                  fontWeight: 800,
                  fontFamily: 'serif',
                  color: '#991B1B',
                  lineHeight: 1.1,
                }}
              >
                {item.symbol}
              </span>

              {item.name && (
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    color: '#181818',
                    backgroundColor: 'rgba(255, 255, 255, 0.85)',
                    lineHeight: 1.15,
                    maxWidth: '100%',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                  title={item.name}
                >
                  {item.name}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
