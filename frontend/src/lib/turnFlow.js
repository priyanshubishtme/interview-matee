import { isTrailingIncomplete } from './audioMetrics.js';

// Both the microphone and the transcript must be quiet before sending.
export function getTurnEndpoint(text, audioIdleSec, transcriptIdleSec) {
  const words = String(text || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  if (words < 1 || !Number.isFinite(audioIdleSec) || !Number.isFinite(transcriptIdleSec))
    return null;
  const idle = Math.max(0, Math.min(audioIdleSec, transcriptIdleSec));
  const extended = words < 5 || isTrailingIncomplete(text);
  const target = words === 1 ? 7 : extended ? 6 : 3.2;
  if (idle < 1.1) return null;
  return {
    extended,
    leftSec: Math.ceil(Math.max(0, target - idle)),
    pct: Math.min(100, ((idle - 1.1) / (target - 1.1)) * 100),
    send: idle >= target,
  };
}

// Keep a usable interview moving if the routing service is unavailable.
export function offlineNextTurn({ questions, index, answer, allowFollowup, followupsUsed }) {
  const current = questions[index];
  const words = String(answer || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const skipped = /\b(skip|pass this|don.t know|not sure|no idea|move on)\b/i.test(answer || '');
  if (
    allowFollowup &&
    current &&
    !skipped &&
    words >= 6 &&
    words <= 65 &&
    ['resume_project', 'technical'].includes(current.category) &&
    followupsUsed < (current.max_followups || 0)
  ) {
    return {
      action: 'followup',
      question_index: index,
      spoken_text:
        current.category === 'resume_project'
          ? 'Which part did you own personally, and how did you check it worked?'
          : 'Could you walk through a concrete example and explain how you would verify it?',
    };
  }
  const next = questions[index + 1];
  return next
    ? { action: 'next_question', question_index: index + 1, spoken_text: next.text }
    : { action: 'finish' };
}
