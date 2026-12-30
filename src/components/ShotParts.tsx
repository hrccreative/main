import { useEffect, useState } from 'react';
import { PHOTO_TIPS, type Shot } from '../lib/types';
import { Icon } from './Icon';

export function progressWords(done: number, total: number): string {
  if (!total) return '';
  if (done === total) return 'All done. Thank you, this makes such a difference!';
  if (done === 0) return 'Pick an easy one to start. Five minutes is plenty.';
  if (done / total < 0.5) return 'Great start! Every photo gives Rachel more to work with.';
  return 'Over halfway there. Your next designs are going to look great.';
}

export function ProgressBar({ done, total }: { done: number; total: number }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div className="shot-bar" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} aria-label={`${done} of ${total} shots done`}>
      <span style={{ width: pct + '%' }} />
    </div>
  );
}

export function ShotCheck({ shot, onToggle, busy }: { shot: Shot; onToggle: () => void; busy?: boolean }) {
  return (
    <button className={'shot-check' + (shot.done ? ' on' : '')} aria-pressed={shot.done} aria-label={(shot.done ? 'Done: ' : 'Mark done: ') + shot.title} onClick={onToggle} disabled={busy}>
      {shot.done && <Icon name="check" size={18} />}
    </button>
  );
}

// Rotates through phone photo tips every 6 seconds. Pauses on hover or focus,
// and stays still for people who've asked their device to reduce motion.
export function RotatingTip() {
  const [i, setI] = useState(() => new Date().getDate() % PHOTO_TIPS.length);
  const [paused, setPaused] = useState(false);
  const [still, setStill] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setStill(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  useEffect(() => {
    if (paused || still) return;
    const t = setTimeout(() => setI((x) => (x + 1) % PHOTO_TIPS.length), 6000);
    return () => clearTimeout(t);
  }, [i, paused, still]);
  const tip = PHOTO_TIPS[i];
  return (
    <div className="help tip-rotator" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <Icon name="sparkle" size={18} />
      <span style={{ flex: 1 }} aria-live="polite">
        <b>{tip.title}. </b>
        {tip.body}
      </span>
      <button className="btn ghost small" style={{ minHeight: 32, padding: '0 8px', color: 'inherit' }} onClick={() => setI((x) => (x + 1) % PHOTO_TIPS.length)} aria-label="Next tip">
        <Icon name="right" size={16} />
      </button>
      {!paused && !still && <span key={i} className="tip-timer" aria-hidden="true" />}
    </div>
  );
}
