import React, { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { accountKey } from '../lib/account';

export const clockLabel = (seconds) =>
  [Math.floor(seconds / 60), seconds % 60].map((v) => String(v).padStart(2, '0')).join(':');
function fresh(minutes) {
  return { minutes, left: minutes * 60, until: null };
}

// A personal study clock is scoped to one browser tab. Graded paper and
// interview deadlines stay independent and cannot be paused by this control.
export function usePracticeTimer() {
  const key = accountKey('study-clock');
  const [clock, setClock] = useState(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(key));
      if (
        [5, 15, 25].includes(saved?.minutes) &&
        Number.isFinite(saved.left) &&
        (saved.until === null || Number.isFinite(saved.until))
      )
        return saved;
    } catch {
      /* Private storage may be unavailable. */
    }
    return fresh(15);
  });
  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(clock));
    } catch {
      /* Keep the clock in memory. */
    }
  }, [clock, key]);
  return {
    ...clock,
    started: !!clock.until || clock.left !== clock.minutes * 60,
    reset: (minutes = clock.minutes) => setClock(fresh(minutes)),
    toggle: () => {
      const current = Date.now();
      if (clock.until && current < clock.until) {
        setClock({ ...clock, until: null, left: (clock.until - current) / 1000 });
      } else {
        const seconds = clock.until || !clock.left ? clock.minutes * 60 : clock.left;
        setClock({ ...clock, until: current + seconds * 1000 });
      }
    },
  };
}

// Only the visible countdown rerenders every second.
export function useRemaining({ until, left = 0 }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!until) return;
    let id;
    const tick = () => {
      clearTimeout(id);
      const current = Date.now();
      setNow(current);
      const remaining = until - current;
      if (remaining > 0) id = setTimeout(tick, remaining % 1000 || 1000);
    };
    tick();
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearTimeout(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [until]);
  return Math.max(0, Math.ceil(until ? (until - now) / 1000 : left));
}

export function TimerLink({ timer, onClick }) {
  const seconds = useRemaining(timer);
  return (
    <button className="clock-link" onClick={onClick} title="Open practice timer">
      {timer.until ? <Timer size={15} /> : <Pause size={15} />}
      {seconds ? clockLabel(seconds) : 'Done'}
    </button>
  );
}

export function PracticeTimer({ timer }) {
  const { minutes, started, toggle, reset } = timer;
  const seconds = useRemaining(timer);
  const running = !!timer.until && seconds > 0;
  const label = running ? 'Pause' : !seconds ? 'Restart' : started ? 'Resume' : 'Start timer';
  return (
    <section className="desk-card study-clock" aria-label="Practice timer">
      <div className="desk-heading">
        <h2>
          <Timer size={18} />
          Practice timer
        </h2>
        <button className="reset-clock" aria-label="Reset timer" onClick={() => reset()}>
          <RotateCcw size={16} />
        </button>
      </div>
      <div className="clock-face">
        <div className="clock-dial">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r="53" stroke="#35323f" />
            <circle
              cx="60"
              cy="60"
              r="53"
              pathLength="100"
              stroke="currentColor"
              strokeDasharray={(100 * seconds) / (minutes * 60) + ' 100'}
            />
          </svg>
          <strong role="timer">{clockLabel(seconds)}</strong>
          <small role="status">
            {seconds === 0 ? 'Time’s up' : running ? 'In progress' : started ? 'Paused' : 'Ready'}
          </small>
        </div>
        <div className="timer-buttons">
          <div>
            {[5, 15, 25].map((m) => (
              <button
                key={m}
                disabled={running}
                aria-label={m + ' minutes'}
                aria-pressed={minutes === m}
                onClick={() => reset(m)}
              >
                {m}m
              </button>
            ))}
          </div>
          <button onClick={toggle} className="run-clock">
            {running ? <Pause size={15} /> : <Play size={15} />}
            {label}
          </button>
        </div>
      </div>
      <p>Use for solo drills. Tests keep their own time.</p>
    </section>
  );
}
