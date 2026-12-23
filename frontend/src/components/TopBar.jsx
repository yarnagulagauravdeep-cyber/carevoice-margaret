import { LogOut } from 'lucide-react';

function getTrustBarColor(trustLevel, isSafety) {
  if (isSafety) return 'bg-rose-400/65';
  if (trustLevel >= 65) return 'bg-amber-300';
  if (trustLevel >= 40) return 'bg-[#c9a675]';
  return 'bg-stone-400';
}

export default function TopBar({
  trustLevel,
  isSafety,
  isEnding,
  onEndSession,
  showTrust = true,
}) {
  const trustColor = getTrustBarColor(trustLevel, isSafety);
  const clampedTrust = Math.max(0, Math.min(100, trustLevel));

  return (
    <header className="w-full border-b border-white/[0.07] bg-[#0f1115]/70 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
        <h1 className="font-display text-lg font-medium tracking-tight text-[#f4efe6]">
          CareVoice: Margaret
        </h1>

        <div className="flex items-center gap-5">
          {showTrust && (
            <div className="hidden items-center gap-2.5 md:flex">
              <span className="text-xs text-[#f4efe6]/50">Trust</span>
              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full rounded-full transition-all duration-700 ease-out ${trustColor}`}
                  style={{ width: `${clampedTrust}%` }}
                />
              </div>
              <span className="w-6 text-right text-xs font-medium tabular-nums text-[#f4efe6]/80">
                {trustLevel}
              </span>
            </div>
          )}

          {onEndSession && (
            <button
              type="button"
              onClick={onEndSession}
              disabled={isEnding}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-[#f4efe6]/90 transition hover:bg-white/[0.09] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{isEnding ? 'Ending...' : 'End Session'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Compact mobile trust row */}
      {showTrust && (
        <div className="flex items-center justify-center gap-2 border-t border-white/[0.05] px-5 py-2 md:hidden">
          <span className="text-[11px] text-[#f4efe6]/50">Trust</span>
          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/10">
            <div
              className={`h-full rounded-full transition-all duration-700 ease-out ${trustColor}`}
              style={{ width: `${clampedTrust}%` }}
            />
          </div>
          <span className="text-[11px] font-medium tabular-nums text-[#f4efe6]/80">
            {trustLevel}
          </span>
        </div>
      )}
    </header>
  );
}
