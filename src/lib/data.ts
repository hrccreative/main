import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';
import type { Design, Note, Photo, Post } from './types';

export function useLoader<T>(fn: () => Promise<T>, deps: unknown[]): { data: T | undefined; reload: () => void; error: string } {
  const [data, setData] = useState<T>();
  const [error, setError] = useState('');
  const [n, setN] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(fn, deps);
  useEffect(() => {
    let alive = true;
    run()
      .then((d) => alive && (setData(d), setError('')))
      .catch((e) => alive && setError((e as Error).message));
    return () => {
      alive = false;
    };
  }, [run, n]);
  return { data, reload: () => setN((x) => x + 1), error };
}

function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

export async function getDesigns(clientId: string): Promise<Design[]> {
  return must(await supabase.from('designs').select('*').eq('client_id', clientId).order('month', { ascending: false }).order('created_at', { ascending: false }));
}

export async function getFavorites(): Promise<Set<string>> {
  const rows = must(await supabase.from('favorites').select('design_id')) as { design_id: string }[];
  return new Set(rows.map((r) => r.design_id));
}

export async function toggleFavorite(designId: string, on: boolean) {
  if (on) must(await supabase.from('favorites').insert({ design_id: designId }));
  else must(await supabase.from('favorites').delete().eq('design_id', designId));
}

export async function getPosts(clientId: string, from: string, to: string): Promise<Post[]> {
  return must(await supabase.from('posts').select('*, design:designs(*)').eq('client_id', clientId).gte('post_on', from).lte('post_on', to).order('post_on'));
}

export async function getNotes(clientId: string, from: string, to: string): Promise<Note[]> {
  return must(await supabase.from('notes').select('*').eq('client_id', clientId).gte('note_on', from).lte('note_on', to).order('created_at'));
}

export async function getPhotos(clientId: string): Promise<Photo[]> {
  return must(await supabase.from('photos').select('*').eq('client_id', clientId).order('created_at', { ascending: false }));
}

export async function setPostStatus(id: string, status: Post['status'], message?: string) {
  must(await supabase.rpc('set_post_status', { p_id: id, p_status: status, p_message: message ?? null }));
}

export async function schedulePost(clientId: string, design: Design, day: string, status: Post['status'], platforms: string[]) {
  must(await supabase.from('posts').insert({ client_id: clientId, design_id: design.id, post_on: day, status, platforms }));
}

export async function deletePost(id: string) {
  must(await supabase.from('posts').delete().eq('id', id));
}

export async function addNote(clientId: string, day: string, body: string, authorName: string) {
  must(await supabase.from('notes').insert({ client_id: clientId, note_on: day, body, author_name: authorName }));
}
