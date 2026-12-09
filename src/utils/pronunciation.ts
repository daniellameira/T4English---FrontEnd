export type SpeechSpeed = 'normal' | 'slow';

export const SPEECH_RATES: Record<SpeechSpeed, number> = {
  normal: 0.68, // Pausado e articulado para estudo individual
  slow: 0.5,    // Bem lento para perceber cada fonema em detalhe
};

const PREFERRED_ENGLISH_VOICES = [
  'Google US English',
  'Microsoft Aria Online (Natural)',
  'Microsoft Jenny Online (Natural)',
  'Microsoft Guy Online (Natural)',
  'Samantha',
  'Alex',
];

export function getBestEnglishVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return null;
  }

  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  for (const preferred of PREFERRED_ENGLISH_VOICES) {
    const match = voices.find((v) => v.name.includes(preferred));
    if (match) return match;
  }

  return (
    voices.find((v) => v.lang === 'en-US') ||
    voices.find((v) => v.lang.startsWith('en-')) ||
    null
  );
}

interface SpeakOptions {
  speed?: SpeechSpeed;
  onStart?: () => void;
  onEnd?: () => void;
}

export function speakEnglish(text: string, options: SpeakOptions = {}) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

  const { speed = 'normal', onStart, onEnd } = options;

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text.trim());
  utterance.lang = 'en-US';
  utterance.rate = SPEECH_RATES[speed];
  utterance.pitch = 1.0;

  const voice = getBestEnglishVoice();
  if (voice) {
    utterance.voice = voice;
  }

  utterance.onstart = () => onStart?.();
  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onEnd?.();

  // Pequena pausa após cancel() evita corte na consoante inicial
  window.setTimeout(() => {
    window.speechSynthesis.speak(utterance);
  }, 60);
}

export function stopEnglishSpeech() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
