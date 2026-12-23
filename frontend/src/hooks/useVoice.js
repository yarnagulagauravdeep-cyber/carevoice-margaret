import { useCallback, useEffect, useRef, useState } from 'react';

// Send once the student stops speaking for ~1.1s instead of waiting for Chrome's slower default VAD.
const END_OF_SPEECH_SILENCE_MS = 1100;

const PREFERRED_VOICE_KEYWORDS = [
  'google uk english female',
  'microsoft libby',
  'microsoft sonia',
  'microsoft hazel',
  'microsoft susan',
  'microsoft catherine',
  'microsoft linda',
  'microsoft aria',
  'microsoft jenny',
  'microsoft zira',
  'samantha',
  'karen',
  'moira',
  'tessa',
  'fiona',
  'serena',
  'martha',
  'victoria',
  'allison',
  'ava',
  'natural',
];

const EXCLUDED_MALE_HINTS = [
  'david',
  'mark',
  'george',
  'daniel',
  'james',
  'richard',
  'ryan',
  'guy',
  'male',
  'oliver',
  'arthur',
  'rishi',
  'alex',
  'fred',
  'lee',
  'thomas',
];

function scoreVoice(voice) {
  const lang = (voice.lang || '').toLowerCase();
  if (!lang.startsWith('en')) return -1;

  const name = (voice.name || '').toLowerCase();
  let score = 10;

  if (lang === 'en-gb') score += 16;
  else if (lang === 'en-au') score += 14;
  else if (lang === 'en-ie' || lang === 'en-nz') score += 12;
  else if (lang === 'en-us') score += 8;

  if (name.includes('female') || name.includes('woman')) score += 20;
  if (name.includes('neural') || name.includes('natural')) score += 12;
  if (voice.localService) score += 2;

  for (let i = 0; i < PREFERRED_VOICE_KEYWORDS.length; i += 1) {
    if (name.includes(PREFERRED_VOICE_KEYWORDS[i])) {
      score += 45 - i;
      break;
    }
  }

  if (EXCLUDED_MALE_HINTS.some((hint) => name.includes(hint))) {
    score -= 40;
  }

  return score;
}

function selectBestVoice(voices) {
  if (!voices || voices.length === 0) return null;
  let bestVoice = null;
  let bestScore = -1;

  for (const voice of voices) {
    const score = scoreVoice(voice);
    if (score > bestScore) {
      bestScore = score;
      bestVoice = voice;
    }
  }

  return bestVoice || voices.find((v) => (v.lang || '').toLowerCase().startsWith('en')) || voices[0];
}

export function useVoice({ onFinalTranscript, disabled = false }) {
  const [isSpeechSupported] = useState(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  });

  const [isTtsSupported] = useState(() => {
    if (typeof window === 'undefined') return false;
    return 'speechSynthesis' in window;
  });

  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [micError, setMicError] = useState('');

  const recognitionRef = useRef(null);
  const selectedVoiceRef = useRef(null);
  const finalBufferRef = useRef('');
  const latestTranscriptRef = useRef('');
  const silenceTimerRef = useRef(null);
  const flushedRef = useRef(false);
  const onFinalTranscriptRef = useRef(onFinalTranscript);
  const disabledRef = useRef(disabled);
  const isMutedRef = useRef(isMuted);

  const clearSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  const flushTranscript = useCallback(() => {
    if (flushedRef.current) return '';
    const captured = (latestTranscriptRef.current || finalBufferRef.current).trim();
    finalBufferRef.current = '';
    latestTranscriptRef.current = '';
    if (captured) {
      flushedRef.current = true;
    }
    return captured;
  }, []);

  useEffect(() => {
    onFinalTranscriptRef.current = onFinalTranscript;
  }, [onFinalTranscript]);

  useEffect(() => {
    disabledRef.current = disabled;
    if (disabled && recognitionRef.current) {
      clearSilenceTimer();
      flushedRef.current = true;
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore abort errors when recognition already stopped.
      }
      setIsListening(false);
      setInterimTranscript('');
    }
  }, [clearSilenceTimer, disabled]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    if (!isTtsSupported) return undefined;

    const updateVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      selectedVoiceRef.current = selectBestVoice(voices);
    };

    updateVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', updateVoices);
    const previousHandler = window.speechSynthesis.onvoiceschanged;
    window.speechSynthesis.onvoiceschanged = updateVoices;

    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', updateVoices);
      if (window.speechSynthesis.onvoiceschanged === updateVoices) {
        window.speechSynthesis.onvoiceschanged = previousHandler || null;
      }
      window.speechSynthesis.cancel();
    };
  }, [isTtsSupported]);

  const stopSpeaking = useCallback(() => {
    if (!isTtsSupported) return;
    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, [isTtsSupported]);

  const stopListening = useCallback(
    (abort = false) => {
      clearSilenceTimer();
      const recognition = recognitionRef.current;
      if (!recognition) {
        setIsListening(false);
        return;
      }
      try {
        if (abort) {
          flushedRef.current = true;
          finalBufferRef.current = '';
          latestTranscriptRef.current = '';
          recognition.abort();
        } else {
          recognition.stop();
        }
      } catch {
        // Ignore invalid state errors.
      }
      setIsListening(false);
    },
    [clearSilenceTimer]
  );

  const speak = useCallback(
    (text, { variant = 'margaret', force = false } = {}) => {
      if (!isTtsSupported || !text?.trim()) return;
      if (isMutedRef.current && !force) return;

      if (recognitionRef.current) {
        stopListening(true);
      }

      const wasSpeaking = window.speechSynthesis.speaking || window.speechSynthesis.pending;
      if (wasSpeaking) {
        window.speechSynthesis.cancel();
      }

      const utterance = new SpeechSynthesisUtterance(text.trim());
      if (selectedVoiceRef.current) {
        utterance.voice = selectedVoiceRef.current;
        utterance.lang = selectedVoiceRef.current.lang || 'en-GB';
      } else {
        utterance.lang = 'en-GB';
      }

      if (variant === 'safety') {
        utterance.rate = 0.93;
        utterance.pitch = 1.0;
      } else {
        utterance.rate = 0.89;
        utterance.pitch = 0.95;
      }
      utterance.volume = 1;

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      const trigger = () => {
        try {
          window.speechSynthesis.speak(utterance);
        } catch {
          setIsSpeaking(false);
        }
      };

      // Only yield a tick when interrupting active audio so fresh replies start immediately.
      if (wasSpeaking) {
        window.setTimeout(trigger, 25);
      } else {
        trigger();
      }
    },
    [isTtsSupported, stopListening]
  );

  const startListening = useCallback(() => {
    if (disabledRef.current) return;
    setMicError('');
    clearSilenceTimer();

    if (!isSpeechSupported) {
      setMicError('Voice input is not supported in this browser. Use Chrome or Edge, or type below.');
      return;
    }

    stopSpeaking();

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;
    finalBufferRef.current = '';
    latestTranscriptRef.current = '';
    flushedRef.current = false;

    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.lang =
      typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('en')
        ? navigator.language
        : 'en-US';

    recognition.onstart = () => {
      setIsListening(true);
      setInterimTranscript('');
    };

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const transcript = result[0]?.transcript || '';
        if (result.isFinal) {
          finalBufferRef.current += `${transcript} `;
        } else {
          interim += transcript;
        }
      }

      const combined = `${finalBufferRef.current}${interim}`.trim();
      latestTranscriptRef.current = combined;
      setInterimTranscript(combined);

      // Reset fast end-of-speech timer on every heard word/interim update.
      if (combined) {
        clearSilenceTimer();
        silenceTimerRef.current = window.setTimeout(() => {
          const captured = flushTranscript();
          setIsListening(false);
          setInterimTranscript('');
          try {
            recognition.stop();
          } catch {
            // Ignore stop errors.
          }
          if (captured && !disabledRef.current && onFinalTranscriptRef.current) {
            onFinalTranscriptRef.current(captured);
          }
        }, END_OF_SPEECH_SILENCE_MS);
      }
    };

    recognition.onerror = (event) => {
      clearSilenceTimer();
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setMicError('Microphone permission was denied. Allow mic access or use the text input below.');
      } else if (event.error === 'audio-capture') {
        setMicError('No microphone was found. You can type your response below.');
      } else if (event.error === 'no-speech') {
        setMicError('No speech detected. Try tapping the microphone again or type below.');
      } else if (event.error !== 'aborted') {
        setMicError('Voice recognition had an issue. You can try again or type below.');
      }
      setIsListening(false);
    };

    recognition.onend = () => {
      clearSilenceTimer();
      setIsListening(false);
      const captured = flushTranscript();
      setInterimTranscript('');
      recognitionRef.current = null;

      if (captured && !disabledRef.current && onFinalTranscriptRef.current) {
        onFinalTranscriptRef.current(captured);
      }
    };

    try {
      recognition.start();
    } catch {
      setIsListening(false);
      setMicError('Could not start the microphone. You can type your response below.');
    }
  }, [clearSilenceTimer, flushTranscript, isSpeechSupported, stopSpeaking]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening(false);
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (next && isTtsSupported) {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
      }
      return next;
    });
  }, [isTtsSupported]);

  useEffect(() => {
    return () => {
      clearSilenceTimer();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup errors.
        }
      }
    };
  }, [clearSilenceTimer]);

  return {
    isSpeechSupported,
    isListening,
    isSpeaking,
    isMuted,
    interimTranscript,
    micError,
    toggleListening,
    stopListening,
    speak,
    stopSpeaking,
    toggleMute,
    clearMicError: () => setMicError(''),
  };
}
