import { useState } from 'react';
import { MessageSquareText, Mic, MicOff, Send, Square } from 'lucide-react';

export default function ControlsBar({
  isListening,
  isThinking,
  isSpeechSupported,
  disabled,
  micError,
  transcriptCount,
  isTranscriptOpen,
  onToggleMic,
  onSendText,
  onToggleTranscript,
  onClearMicError,
}) {
  const [draft, setDraft] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || disabled || isThinking) return;
    onSendText(text);
    setDraft('');
  };

  const micDisabled = disabled || isThinking;

  return (
    <footer className="w-full px-5 pb-6 sm:px-8">
      <div className="mx-auto flex max-w-4xl flex-col items-center gap-2.5">
        {micError && (
          <div className="animate-soft-fade-up flex items-center gap-3 rounded-lg bg-amber-200/10 px-3.5 py-1.5 text-xs text-amber-100/90">
            <span>{micError}</span>
            <button
              type="button"
              onClick={onClearMicError}
              className="cursor-pointer text-amber-200/75 underline hover:text-amber-100"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="glass-panel flex w-full flex-col items-stretch gap-2.5 rounded-2xl p-2.5 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={onToggleMic}
            disabled={micDisabled}
            aria-label={isListening ? 'Stop listening' : 'Speak to Margaret'}
            className={`flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border px-5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40 sm:min-w-[148px] ${
              isListening
                ? 'border-amber-200/50 bg-amber-300/18 text-amber-50'
                : 'border-amber-200/25 bg-[#e2b87b]/14 text-[#f4efe6] hover:bg-[#e2b87b]/22'
            }`}
          >
            {isListening ? (
              <>
                <Square className="h-3.5 w-3.5 fill-amber-200 text-amber-200" strokeWidth={1.75} />
                <span>Stop</span>
              </>
            ) : !isSpeechSupported ? (
              <>
                <MicOff className="h-4 w-4 text-amber-200/70" strokeWidth={1.75} />
                <span>No Mic</span>
              </>
            ) : (
              <>
                <Mic className="h-4 w-4 text-[#e2b87b]" strokeWidth={1.75} />
                <span>Speak</span>
              </>
            )}
          </button>

          <form onSubmit={handleSubmit} className="flex flex-1 items-center gap-2">
            <input
              type="text"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              disabled={disabled || isThinking}
              placeholder={disabled ? 'Paused' : 'Type a response...'}
              className="h-11 w-full rounded-xl bg-white/[0.04] px-3.5 text-sm text-[#f4efe6] placeholder:text-[#f4efe6]/35 focus:bg-white/[0.07] focus:outline-none disabled:cursor-not-allowed disabled:opacity-45"
            />
            <button
              type="submit"
              disabled={disabled || isThinking || !draft.trim()}
              aria-label="Send message"
              className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-white/[0.06] text-[#f4efe6]/85 transition hover:bg-white/[0.12] disabled:cursor-not-allowed disabled:opacity-30"
            >
              <Send className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </form>

          <button
            type="button"
            onClick={onToggleTranscript}
            className={`inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 text-xs font-medium transition ${
              isTranscriptOpen
                ? 'bg-amber-200/14 text-amber-100'
                : 'bg-white/[0.04] text-[#f4efe6]/70 hover:bg-white/[0.09] hover:text-[#f4efe6]'
            }`}
          >
            <MessageSquareText className="h-4 w-4" strokeWidth={1.75} />
            <span>Transcript</span>
            <span className="tabular-nums text-[#f4efe6]/45">{transcriptCount}</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
