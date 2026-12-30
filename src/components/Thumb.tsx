import { useFileUrl } from '../lib/files';

export function Thumb({ bucket = 'designs', path, alt, shape = 'post', mime }: { bucket?: 'designs' | 'photos'; path: string | null | undefined; alt: string; shape?: 'post' | 'square' | 'story'; mime?: string | null }) {
  const url = useFileUrl(bucket, path);
  const cls = 'thumb' + (shape === 'square' ? ' square' : shape === 'story' ? ' story' : '');
  const isVideo = (mime || '').startsWith('video/') || /\.(mp4|mov|webm|m4v)$/i.test(path || '');
  return (
    <div className={cls}>
      {url ? isVideo ? <video src={url} muted playsInline preload="metadata" aria-label={alt} /> : <img src={url} alt={alt} loading="lazy" /> : <span className="small">{path ? '' : 'No image yet'}</span>}
    </div>
  );
}
