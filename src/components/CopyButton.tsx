import { useState } from 'react';
import { copyText } from '../lib/files';
import { Icon } from './Icon';

export function CopyButton({ text, label = 'Copy caption', className = 'btn small' }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      className={className}
      onClick={async () => {
        if (await copyText(text)) {
          setDone(true);
          setTimeout(() => setDone(false), 1800);
        }
      }}
    >
      <Icon name={done ? 'check' : 'copy'} size={16} />
      <span aria-live="polite">{done ? 'Copied' : label}</span>
    </button>
  );
}
