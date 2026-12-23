import { Loader2, RotateCcw, ShieldCheck, Volume2, VolumeX } from 'lucide-react';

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
  subtitle,
  emotionalState,
  isListening,
  isSpeaking,
  isThinking,
  isSafety,
  isMuted,
  interimTranscript,
  onReplay,
  onToggleMute,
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
      <div className="mt-4 flex items-center justify-center gap-3">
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

      {/* Live subtitle */}
      <div
        className={`mt-7 w-full max-w-2xl rounded-2xl px-6 py-5 sm:px-8 sm:py-6 ${
          isSafety ? 'glass-panel-safety' : 'glass-panel-warm'
        }`}
      >
        <p
          key={subtitle}
          className="animate-soft-fade-up font-display text-lg leading-relaxed text-[#f4efe6]/95 sm:text-xl"
        >
          “{subtitle}”
        </p>

        <div className="mt-4 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={onReplay}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 text-[11px] text-[#f4efe6]/50 transition hover:text-[#f4efe6]/85"
            title="Replay audio"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>Replay</span>
          </button>
          <span className="text-[#f4efe6]/15">·</span>
          <button
            type="button"
            onClick={onToggleMute}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 text-[11px] text-[#f4efe6]/50 transition hover:text-[#f4efe6]/85"
            title={isMuted ? 'Unmute voice' : 'Mute voice'}
          >
            {isMuted ? (
              <>
                <VolumeX className="h-3.5 w-3.5 text-amber-200/80" strokeWidth={1.6} />
                <span>Muted</span>
              </>
            ) : (
              <>
                <Volume2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>Voice On</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Live listening transcript */}
      <div className="mt-4 min-h-[24px] w-full max-w-xl">
        {isListening && (
          <p className="animate-soft-fade-up text-sm italic text-amber-100/75">
            {interimTranscript ? `“${interimTranscript}”` : 'Listening...'}
          </p>
        )}
      </div>
    </section>
  );
}
