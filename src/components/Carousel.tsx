import { useRef, useState } from 'react';
import { Thumb } from './Thumb';
import { Icon } from './Icon';

// Swipe, tap the arrows, or use the arrow keys to move through slides.
export function Carousel({ paths, alt }: { paths: string[]; alt: string }) {
  const [i, setI] = useState(0);
  const startX = useRef<number | null>(null);
  const n = paths.length;
  const go = (d: number) => setI((x) => Math.min(n - 1, Math.max(0, x + d)));
  return (
    <div
      className="carousel"
      role="group"
      aria-roledescription="carousel"
      aria-label={`${alt}, ${n} slides`}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(1);
        if (e.key === 'ArrowLeft') go(-1);
      }}
      onPointerDown={(e) => (startX.current = e.clientX)}
      onPointerUp={(e) => {
        if (startX.current === null) return;
        const dx = e.clientX - startX.current;
        startX.current = null;
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
      }}
    >
      <div aria-live="polite">
        <Thumb path={paths[i]} alt={`${alt}, slide ${i + 1} of ${n}`} />
      </div>
      <span className="carousel-count">
        {i + 1} / {n}
      </span>
      {i > 0 && (
        <button className="carousel-arrow left" aria-label="Previous slide" onClick={() => go(-1)}>
          <Icon name="left" size={18} />
        </button>
      )}
      {i < n - 1 && (
        <button className="carousel-arrow right" aria-label="Next slide" onClick={() => go(1)}>
          <Icon name="right" size={18} />
        </button>
      )}
      <div className="carousel-dots" aria-hidden="true">
        {paths.map((_, j) => (
          <span key={j} className={j === i ? 'on' : ''} />
        ))}
      </div>
    </div>
  );
}
