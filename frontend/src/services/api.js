const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

async function parseError(response) {
  let detail = `Request failed (${response.status})`;
  try {
    const data = await response.json();
    if (data?.detail) {
      detail = typeof data.detail === 'string' ? data.detail : JSON.stringify(data.detail);
    }
  } catch {
    // Keep generic HTTP error message.
  }
  return new Error(detail);
}

export async function sendChatMessage({ sessionId, message, history, trustLevel }) {
  const response = await fetch(`${API_BASE}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      session_id: sessionId,
      message,
      history: history.map(({ role, content }) => ({ role, content })),
      trust_level: trustLevel,
    }),
  });

  if (!response.ok) {
    throw await parseError(response);
  }
  return response.json();
}

export async function requestSessionFeedback({ history, finalTrustLevel, safetyTriggered }) {
  const response = await fetch(`${API_BASE}/api/feedback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      history: history.map(({ role, content }) => ({ role, content })),
      final_trust_level: finalTrustLevel,
      safety_triggered: safetyTriggered,
    }),
  });

  if (!response.ok) {
    throw await parseError(response);
  }
  return response.json();
}
