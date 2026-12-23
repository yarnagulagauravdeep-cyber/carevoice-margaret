import { RotateCcw } from 'lucide-react';

function getScoreBarColor(score) {
  if (score >= 80) return 'bg-amber-300';
  if (score >= 60) return 'bg-[#c9a675]';
  return 'bg-stone-400';
}

export default function FeedbackView({
  feedback,
  finalTrustLevel,
  safetyTriggered,
  onStartNewSession,
}) {
  const categories = [
    { key: 'communication', title: 'Communication', data: feedback?.communication },
    { key: 'consent', title: 'Consent', data: feedback?.consent },
    { key: 'dignity', title: 'Dignity', data: feedback?.dignity },
  ];

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-5 py-8 sm:px-8">
      <div className="animate-soft-fade-up">
        <div className="mb-8 flex flex-wrap items-baseline justify-between gap-4">
          <h2 className="font-display text-3xl font-normal tracking-tight text-[#f4efe6]">
            Session Feedback
          </h2>
          <div className="flex items-baseline gap-2">
            <span className="text-xs text-[#f4efe6]/50">Final Trust</span>
            <span className="font-display text-2xl font-medium tabular-nums text-[#e2b87b]">
              {finalTrustLevel}
              <span className="text-sm text-[#f4efe6]/35">/100</span>
            </span>
          </div>
        </div>

        {safetyTriggered && (
          <div className="glass-panel-safety mb-6 rounded-xl px-4 py-3 text-sm text-rose-100/90">
            Safety check-in paused this session. Please debrief with your human trainer before
            starting again.
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-3">
          {categories.map(({ key, title, data }) => {
            const score = Math.max(0, Math.min(100, Number(data?.score ?? 0)));

            return (
              <article key={key} className="glass-panel flex flex-col rounded-2xl p-5">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-lg font-medium text-[#f4efe6]">{title}</h3>
                  <span className="text-lg font-medium tabular-nums text-[#f4efe6]/90">
                    {score}
                    <span className="text-xs text-[#f4efe6]/35">/100</span>
                  </span>
                </div>

                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ease-out ${getScoreBarColor(
                      score
                    )}`}
                    style={{ width: `${score}%` }}
                  />
                </div>

                <p className="mt-4 flex-1 text-sm leading-relaxed text-[#f4efe6]/75">
                  {data?.summary || 'No summary available.'}
                </p>
              </article>
            );
          })}
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="glass-panel-warm rounded-2xl p-5">
            <h4 className="text-xs font-medium tracking-wide uppercase text-amber-200/80">
              Strengths
            </h4>
            <p className="mt-2 text-sm leading-relaxed text-[#f4efe6]/90">
              {feedback?.strength || 'No strength recorded.'}
            </p>
          </div>

          <div className="glass-panel rounded-2xl p-5">
            <h4 className="text-xs font-medium tracking-wide uppercase text-[#f4efe6]/55">
              One thing to try next time
            </h4>
            <p className="mt-2 text-sm leading-relaxed text-[#f4efe6]/85">
              {feedback?.next_step || 'No suggestion recorded.'}
            </p>
          </div>
        </div>

        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={onStartNewSession}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-amber-200/30 bg-[#e2b87b]/16 px-6 py-2.5 text-sm font-medium text-[#f4efe6] transition hover:bg-[#e2b87b]/24"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
            <span>Start New Session</span>
          </button>
        </div>
      </div>
    </main>
  );
}
