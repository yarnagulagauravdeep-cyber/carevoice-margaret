import { Loader2, ShieldCheck } from 'lucide-react';

function getEmotionTextClass(emotionalState, isSafety) {
  if (isSafety) return 'text-rose-200/90 border-rose-400/30 bg-rose-500/12';
  const lower = (emotionalState || '').toLowerCase();
  if (
    lower.includes('relax') ||
    lower.includes('calm') ||
    lower.includes('cooperat') ||
    lower.includes('reassur') ||
    lower.includes('trust') ||
    lower.includes('soft')
  ) {
    return 'text-amber-100 border-amber-200/25 bg-amber-200/10';
  }
  if (
    lower.includes('anxious') ||
    lower.includes('defens') ||
    lower.includes('upset') ||
    lower.includes('refus') ||
    lower.includes('guard')
  ) {
    return 'text-orange-100/90 border-orange-300/25 bg-orange-400/10';
  }
  return 'text-[#f4efe6]/75 border-white/12 bg-white/[0.04]';
}

export default function MargaretStage({
  reply,
  emotionalState,
  isListening,
  isSpeaking,
  isThinking,
  isSafety,
  interimTranscript,
}) {
  const ringBorder = isSafety
    ? 'border-rose-300/30'
    : isListening
      ? 'border-amber-200/40'
      : isSpeaking
        ? 'border-[#e2b87b]/45'
        : 'border-amber-200/18';

  const coreSurface = isSafety
    ? 'border-rose-300/25 bg-rose-500/[0.08]'
    : 'border-amber-200/20 bg-white/[0.03]';

  return (
    <section className="flex w-full flex-col items-center justify-center px-5 text-center">
      {/* Avatar & audio ring */}
      <div className="relative flex h-44 w-44 items-center justify-center sm:h-48 sm:w-48">
        {(isSpeaking || isListening) && (
          <>
            <span
              className={`pointer-events-none absolute inset-2 rounded-full border ${ringBorder} ${
                isListening ? 'animate-ring-listen' : 'animate-ring-speak'
              }`}
            />
            <span
              className={`pointer-events-none absolute inset-2 rounded-full border ${ringBorder} ${
                isListening ? 'animate-ring-listen-delay' : 'animate-ring-speak-delay'
              }`}
            />
          </>
        )}

        {!isSpeaking && !isListening && (
          <span
            className={`pointer-events-none absolute inset-3 rounded-full border ${ringBorder} animate-ring-breathe`}
          />
        )}

        <div
          className={`relative flex h-32 w-32 items-center justify-center rounded-full border backdrop-blur-lg transition-colors duration-500 sm:h-36 sm:w-36 ${coreSurface}`}
        >
          {isSafety ? (
            <ShieldCheck className="h-9 w-9 text-rose-200/90" strokeWidth={1.4} />
          ) : isThinking ? (
            <Loader2 className="h-8 w-8 animate-spin text-[#e2b87b]/80" strokeWidth={1.5} />
          ) : (
            <span className="font-display text-5xl font-light text-[#f4efe6]">M</span>
          )}
        </div>
      </div>

      {/* Name & emotional state */}
      <div className="mt-5 flex items-center justify-center gap-3">
        <h2 className="font-display text-2xl font-normal tracking-tight text-[#f4efe6] sm:text-3xl">
          {isSafety ? 'Facilitator' : 'Margaret'}
        </h2>
        <span
          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors duration-300 ${getEmotionTextClass(
            emotionalState,
            isSafety
          )}`}
        >
          {emotionalState}
        </span>
      </div>

      {/* Show reply only after Margaret replies (facilitator message is shown in SafetyBanner) */}
      {reply && !isSafety && (
        <div className="animate-soft-fade-up mt-6 w-full max-w-2xl rounded-2xl glass-panel-warm px-6 py-4 sm:px-8 sm:py-5">
          <p
            key={reply}
            className="font-display text-lg leading-relaxed text-[#f4efe6]/95 sm:text-xl"
          >
            “{reply}”
          </p>
        </div>
      )}

      {/* Live listening transcript */}
      <div className="mt-5 min-h-[24px] w-full max-w-xl">
        {isListening && (
          <p className="animate-soft-fade-up text-sm italic text-amber-100/75">
            {interimTranscript ? `“${interimTranscript}”` : 'Listening...'}
          </p>
        )}
      </div>
    </section>
  );
}
