import { X } from 'lucide-react';

function getToneClass(tone) {
  switch (tone) {
    case 'patient':
      return 'text-amber-200/85';
    case 'rushed':
      return 'text-orange-200/85';
    case 'distressed':
      return 'text-rose-200/90';
    default:
      return 'text-[#f4efe6]/45';
  }
}

export default function TranscriptDrawer({ isOpen, messages, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <button
        type="button"
        aria-label="Close transcript"
        onClick={onClose}
        className="fixed inset-0 cursor-pointer bg-black/45"
      />

      <aside className="relative z-50 flex h-full w-full max-w-md flex-col border-l border-white/10 bg-[#12151b]/95 backdrop-blur-xl">
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
          <h2 className="font-display text-lg font-medium text-[#f4efe6]">Transcript</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close transcript drawer"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#f4efe6]/60 transition hover:bg-white/[0.08] hover:text-[#f4efe6]"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="slim-scroll flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {messages.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#f4efe6]/40">No messages yet.</p>
          ) : (
            messages.map((msg, idx) => {
              const isUser = msg.role === 'user';
              const isSafetyMsg = msg.mode === 'safety_breakout';

              return (
                <div
                  key={`${idx}-${msg.timestamp || ''}`}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div className="mb-1 flex items-center gap-2 px-1 text-[11px]">
                    <span className="font-medium text-[#f4efe6]/50">
                      {isUser ? 'You' : isSafetyMsg ? 'Facilitator' : 'Margaret'}
                    </span>
                    {msg.tone && (
                      <span className={`capitalize ${getToneClass(msg.tone)}`}>
                        {msg.tone}
                      </span>
                    )}
                    {msg.timestamp && (
                      <span className="text-[#f4efe6]/30">{msg.timestamp}</span>
                    )}
                  </div>

                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                      isSafetyMsg
                        ? 'bg-rose-500/14 text-rose-50'
                        : isUser
                          ? 'bg-white/[0.08] text-[#f4efe6]'
                          : 'bg-amber-200/[0.07] text-[#f4efe6]/95'
                    }`}
                  >
                    <p>{msg.content}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
