import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import TopBar from './components/TopBar.jsx';
import MargaretStage from './components/MargaretStage.jsx';
import SafetyBanner from './components/SafetyBanner.jsx';
import ControlsBar from './components/ControlsBar.jsx';
import TranscriptDrawer from './components/TranscriptDrawer.jsx';
import FeedbackView from './components/FeedbackView.jsx';
import { useVoice } from './hooks/useVoice.js';
import { requestSessionFeedback, sendChatMessage } from './services/api.js';

const INITIAL_TRUST_LEVEL = 45;
const INITIAL_EMOTIONAL_STATE = 'Hesitant';
const INITIAL_GREETING =
  "Oh, hello dear. I'm sorry, I was just sitting here with my cardigan on—it feels a little chilly today. I think I already had a wash earlier, so I don't really feel up for a shower just now.";

function createSessionId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `session-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function formatTime() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function createInitialMessages() {
  return [
    {
      role: 'assistant',
      content: INITIAL_GREETING,
      mode: 'in_character',
      timestamp: formatTime(),
    },
  ];
}

export default function App() {
  const [view, setView] = useState('simulator');
  const [sessionId, setSessionId] = useState(() => createSessionId());
  const [messages, setMessages] = useState(() => createInitialMessages());
  const [trustLevel, setTrustLevel] = useState(INITIAL_TRUST_LEVEL);
  const [emotionalState, setEmotionalState] = useState(INITIAL_EMOTIONAL_STATE);
  const [mode, setMode] = useState('in_character');
  const [safetyTriggered, setSafetyTriggered] = useState(false);
  const [safetyMessage, setSafetyMessage] = useState('');
  const [currentSubtitle, setCurrentSubtitle] = useState(INITIAL_GREETING);

  const [isThinking, setIsThinking] = useState(false);
  const [isEnding, setIsEnding] = useState(false);
  const [apiError, setApiError] = useState('');
  const [isTranscriptOpen, setIsTranscriptOpen] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const isSafety = mode === 'safety_breakout';

  // Refs prevent stale closures when voice callbacks fire asynchronously.
  const messagesRef = useRef(messages);
  const trustLevelRef = useRef(trustLevel);
  const sessionIdRef = useRef(sessionId);
  const isSafetyRef = useRef(isSafety);
  const isThinkingRef = useRef(isThinking);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);
  useEffect(() => {
    trustLevelRef.current = trustLevel;
  }, [trustLevel]);
  useEffect(() => {
    sessionIdRef.current = sessionId;
  }, [sessionId]);
  useEffect(() => {
    isSafetyRef.current = isSafety;
  }, [isSafety]);
  useEffect(() => {
    isThinkingRef.current = isThinking;
  }, [isThinking]);

  const sendMessageRef = useRef(null);

  const handleVoiceTranscript = useCallback((transcript) => {
    if (sendMessageRef.current) {
      sendMessageRef.current(transcript);
    }
  }, []);

  const {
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
    clearMicError,
  } = useVoice({
    onFinalTranscript: handleVoiceTranscript,
    disabled: isSafety || isThinking || view !== 'simulator',
  });

  const handleSendMessage = useCallback(
    async (rawText) => {
      const text = rawText.trim();
      if (!text || isSafetyRef.current || isThinkingRef.current) return;

      setApiError('');
      stopListening(true);
      stopSpeaking();

      const priorHistory = messagesRef.current;
      const userEntry = {
        role: 'user',
        content: text,
        timestamp: formatTime(),
      };

      setMessages((prev) => [...prev, userEntry]);
      setIsThinking(true);

      try {
        const result = await sendChatMessage({
          sessionId: sessionIdRef.current,
          message: text,
          history: priorHistory,
          trustLevel: trustLevelRef.current,
        });

        const nextMode = result.mode === 'safety_breakout' ? 'safety_breakout' : 'in_character';
        const nextReply = result.reply;
        const nextTrust =
          typeof result.trust_level === 'number' ? result.trust_level : trustLevelRef.current;

        setTrustLevel(nextTrust);
        setEmotionalState(result.emotional_state || (nextMode === 'safety_breakout' ? 'Roleplay Paused' : 'Hesitant'));
        setCurrentSubtitle(nextReply);
        setMode(nextMode);

        // Annotate the student's turn with the detected tone inside the transcript.
        setMessages((prev) => {
          const updated = [...prev];
          for (let i = updated.length - 1; i >= 0; i -= 1) {
            if (updated[i].role === 'user' && !updated[i].tone) {
              updated[i] = { ...updated[i], tone: result.tone_detected || 'neutral' };
              break;
            }
          }
          updated.push({
            role: 'assistant',
            content: nextReply,
            mode: nextMode,
            timestamp: formatTime(),
          });
          return updated;
        });

        if (nextMode === 'safety_breakout') {
          setSafetyTriggered(true);
          setSafetyMessage(nextReply);
          speak(nextReply, { variant: 'safety', force: true });
        } else {
          speak(nextReply, { variant: 'margaret' });
        }
      } catch (err) {
        setApiError(
          err?.message || 'Could not reach the backend server. Ensure FastAPI is running on port 8000.'
        );
      } finally {
        setIsThinking(false);
      }
    },
    [speak, stopListening, stopSpeaking]
  );

  useEffect(() => {
    sendMessageRef.current = handleSendMessage;
  }, [handleSendMessage]);

  const handleEndSession = useCallback(async () => {
    if (isEnding) return;
    stopListening(true);
    stopSpeaking();
    setApiError('');
    setIsEnding(true);

    try {
      const result = await requestSessionFeedback({
        history: messagesRef.current,
        finalTrustLevel: trustLevelRef.current,
        safetyTriggered,
      });
      setFeedback(result);
      setView('feedback');
      setIsTranscriptOpen(false);
    } catch (err) {
      setApiError(
        err?.message || 'Unable to generate session feedback right now. Please try again.'
      );
    } finally {
      setIsEnding(false);
    }
  }, [isEnding, safetyTriggered, stopListening, stopSpeaking]);

  const handleResetSession = useCallback(() => {
    stopListening(true);
    stopSpeaking();
    clearMicError();
    setApiError('');
    setFeedback(null);
    setSessionId(createSessionId());
    setMessages(createInitialMessages());
    setTrustLevel(INITIAL_TRUST_LEVEL);
    setEmotionalState(INITIAL_EMOTIONAL_STATE);
    setMode('in_character');
    setSafetyTriggered(false);
    setSafetyMessage('');
    setCurrentSubtitle(INITIAL_GREETING);
    setIsTranscriptOpen(false);
    setView('simulator');
  }, [clearMicError, stopListening, stopSpeaking]);

  const handleReplay = useCallback(() => {
    if (!currentSubtitle) return;
    speak(currentSubtitle, { variant: isSafety ? 'safety' : 'margaret', force: true });
  }, [currentSubtitle, isSafety, speak]);

  return (
    <div
      className={`flex min-h-screen flex-col transition-colors duration-700 ${
        isSafety && view === 'simulator' ? 'ambient-bg-safety' : 'ambient-bg'
      }`}
    >
      <TopBar
        trustLevel={trustLevel}
        isSafety={isSafety && view === 'simulator'}
        isEnding={isEnding}
        onEndSession={view === 'simulator' ? handleEndSession : null}
        showTrust={view === 'simulator'}
      />

      {/* API Error Alert */}
      {apiError && (
        <div className="mx-auto mt-3 w-full max-w-2xl px-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-300/30 bg-amber-300/10 px-4 py-2.5 text-xs leading-relaxed text-amber-100">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" strokeWidth={1.8} />
            <span className="flex-1">{apiError}</span>
            <button
              type="button"
              onClick={() => setApiError('')}
              className="cursor-pointer text-amber-200/75 underline hover:text-amber-100"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {view === 'simulator' ? (
        <>
          <main className="flex flex-1 flex-col items-center justify-center py-6 sm:py-8">
            <MargaretStage
              subtitle={currentSubtitle}
              emotionalState={emotionalState}
              isListening={isListening}
              isSpeaking={isSpeaking}
              isThinking={isThinking}
              isSafety={isSafety}
              isMuted={isMuted}
              interimTranscript={interimTranscript}
              onReplay={handleReplay}
              onToggleMute={toggleMute}
            />

            {isSafety && (
              <SafetyBanner
                message={safetyMessage}
                onResetSession={handleResetSession}
                onViewFeedback={handleEndSession}
                isEnding={isEnding}
              />
            )}
          </main>

          <ControlsBar
            isListening={isListening}
            isThinking={isThinking}
            isSpeechSupported={isSpeechSupported}
            disabled={isSafety}
            micError={micError}
            transcriptCount={messages.length}
            isTranscriptOpen={isTranscriptOpen}
            onToggleMic={toggleListening}
            onSendText={handleSendMessage}
            onToggleTranscript={() => setIsTranscriptOpen((prev) => !prev)}
            onClearMicError={clearMicError}
          />

          <TranscriptDrawer
            isOpen={isTranscriptOpen}
            messages={messages}
            onClose={() => setIsTranscriptOpen(false)}
          />
        </>
      ) : (
        <FeedbackView
          feedback={feedback}
          finalTrustLevel={trustLevel}
          safetyTriggered={safetyTriggered}
          onStartNewSession={handleResetSession}
        />
      )}
    </div>
  );
}
