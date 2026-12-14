import { api } from './api';

let cancelCurrentSpeech: (() => void) | null = null;

const localeForLanguage = (language: string) => {
  if (language === 'ru') return 'ru-RU';
  if (language === 'en') return 'en-US';
  return 'uz-UZ';
};

export const stopAISpeech = () => {
  cancelCurrentSpeech?.();
  cancelCurrentSpeech = null;
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
};

export const playAISpeech = async (text: string, language = 'uz'): Promise<void> => {
  stopAISpeech();
  const response = await api.post('/ai/speech', { text: text.slice(0, 4000), language });
  const { audioBase64, mimeType } = response.data;

  if (audioBase64) {
    const audio = new Audio(`data:${mimeType || 'audio/mpeg'};base64,${audioBase64}`);
    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const finish = (error?: Error) => {
        if (settled) return;
        settled = true;
        cancelCurrentSpeech = null;
        audio.removeEventListener('ended', onEnded);
        audio.removeEventListener('error', onError);
        if (error) reject(error);
        else resolve();
      };
      const onEnded = () => finish();
      const onError = () => finish(new Error('Audio playback failed'));
      cancelCurrentSpeech = () => {
        audio.pause();
        audio.currentTime = 0;
        finish();
      };
      audio.addEventListener('ended', onEnded, { once: true });
      audio.addEventListener('error', onError, { once: true });
      audio.play().catch((error: Error) => finish(error));
    });
    return;
  }

  if (!('speechSynthesis' in window)) {
    throw new Error('Text-to-speech is not supported in this browser');
  }

  const utterance = new SpeechSynthesisUtterance(text);
  const locale = localeForLanguage(language);
  const voices = window.speechSynthesis.getVoices();
  const maleVoice = voices.find((voice) =>
    voice.lang.toLowerCase().startsWith(locale.slice(0, 2)) &&
    /male|man|onyx|david|mark|george/i.test(voice.name),
  );
  const localizedVoice = voices.find((voice) => voice.lang.toLowerCase().startsWith(locale.slice(0, 2)));
  if (maleVoice || localizedVoice) utterance.voice = maleVoice || localizedVoice || null;
  utterance.lang = locale;
  utterance.rate = 0.9;
  utterance.pitch = 0.82;

  await new Promise<void>((resolve, reject) => {
    let settled = false;
    const finish = (error?: Error) => {
      if (settled) return;
      settled = true;
      cancelCurrentSpeech = null;
      utterance.onend = null;
      utterance.onerror = null;
      if (error) reject(error);
      else resolve();
    };
    cancelCurrentSpeech = () => finish();
    utterance.onend = () => finish();
    utterance.onerror = (event) => finish(new Error(event.error || 'Speech playback failed'));
    window.speechSynthesis.speak(utterance);
  });
};
