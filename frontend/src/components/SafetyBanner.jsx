import { ClipboardCheck, RotateCcw, ShieldAlert } from 'lucide-react';

export default function SafetyBanner({ message, onResetSession, onViewFeedback, isEnding }) {
  return (
    <div className="animate-soft-fade-up mx-auto mt-3 w-full max-w-2xl px-5">
      <div className="glass-panel-safety rounded-2xl p-5">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-300" strokeWidth={1.75} />

          <div className="flex-1 text-left">
            <h3 className="text-sm font-semibold text-rose-100">
              Roleplay Paused
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-rose-50/85">
              {message ||
                'The simulation has been paused so you can step back and take a breath.'}
            </p>
            <p className="mt-2 rounded-lg bg-black/20 px-3 py-2 text-xs leading-relaxed text-rose-100/80">
              Please speak with your human trainer or educator right away. If you are in crisis,
              contact a trusted person or your local support helpline immediately.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onResetSession}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-rose-200/25 bg-rose-500/18 px-3.5 py-1.5 text-xs font-medium text-rose-50 transition hover:bg-rose-500/28"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Reset Session</span>
              </button>
              <button
                type="button"
                onClick={onViewFeedback}
                disabled={isEnding}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.05] px-3.5 py-1.5 text-xs font-medium text-[#f4efe6] transition hover:bg-white/[0.1] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ClipboardCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>{isEnding ? 'Preparing...' : 'View Feedback'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
