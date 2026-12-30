import { useEffect, useState } from 'react';
import { supabase } from './supabase';

type Bucket = 'designs' | 'photos';
const cache = new Map<string, { url: string; expires: number }>();
const HOUR = 3600;

function key(bucket: Bucket, path: string) {
  return bucket + ':' + path;
}

// Private files need short-lived links. This fetches them in one batch and remembers them.
export function useFileUrls(bucket: Bucket, paths: (string | null | undefined)[]): Record<string, string> {
  const wanted = Array.from(new Set(paths.filter((p): p is string => !!p)));
  const sig = wanted.join('|');
  const [, setTick] = useState(0);

  useEffect(() => {
    const now = Date.now();
    const missing = wanted.filter((p) => {
      const c = cache.get(key(bucket, p));
      return !c || c.expires < now + 60_000;
    });
    if (!missing.length) return;
    let alive = true;
    supabase.storage
      .from(bucket)
      .createSignedUrls(missing, HOUR)
      .then(({ data }) => {
        (data || []).forEach((row) => {
          if (row.path && row.signedUrl) cache.set(key(bucket, row.path), { url: row.signedUrl, expires: Date.now() + HOUR * 1000 });
        });
        if (alive) setTick((t) => t + 1);
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bucket, sig]);

  const out: Record<string, string> = {};
  wanted.forEach((p) => {
    const c = cache.get(key(bucket, p));
    if (c) out[p] = c.url;
  });
  return out;
}

export function useFileUrl(bucket: Bucket, path: string | null | undefined): string | undefined {
  const urls = useFileUrls(bucket, [path]);
  return path ? urls[path] : undefined;
}

export async function downloadFile(bucket: Bucket, path: string, fileName: string) {
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 300, { download: fileName });
  if (error || !data) throw error || new Error('Could not get the file');
  const a = document.createElement('a');
  a.href = data.signedUrl;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function extOf(name: string): string {
  const m = /\.([a-z0-9]+)$/i.exec(name);
  return m ? m[1].toLowerCase() : 'bin';
}

export function safeName(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'file';
}

export async function uploadFile(bucket: Bucket, folder: string, file: File, baseName?: string): Promise<string> {
  const name = `${safeName(baseName || file.name.replace(/\.[^.]+$/, ''))}-${crypto.randomUUID().slice(0, 8)}.${extOf(file.name)}`;
  const path = `${folder}/${name}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type || undefined, upsert: false });
  if (error) throw error;
  return path;
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

// Downloads several files one after another. Browsers may ask once to allow multiple downloads.
export async function downloadMany(bucket: Bucket, items: { path: string; name: string }[]) {
  for (const it of items) {
    await downloadFile(bucket, it.path, it.name);
    await new Promise((r) => setTimeout(r, 600));
  }
}
