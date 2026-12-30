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

export async function getShots(clientId: string, month: string): Promise<import('./types').Shot[]> {
  return must(await supabase.from('shots').select('*').eq('client_id', clientId).eq('month', month).order('section').order('sort').order('created_at'));
}

export async function getLatestShotMonth(clientId: string, before: string): Promise<string | null> {
  const rows = must(await supabase.from('shots').select('month').eq('client_id', clientId).lt('month', before).order('month', { ascending: false }).limit(1)) as { month: string }[];
  return rows[0]?.month || null;
}

export async function setShotDone(id: string, done: boolean, photoId?: string) {
  must(await supabase.rpc('set_shot_done', { p_id: id, p_done: done, p_photo: photoId ?? null }));
}

export async function addShots(clientId: string, month: string, items: { section: string; title: string; how: string | null }[]) {
  if (!items.length) return;
  must(await supabase.from('shots').insert(items.map((it, i) => ({ client_id: clientId, month, section: it.section, title: it.title, how: it.how, sort: i }))));
}

export async function deleteShot(id: string) {
  must(await supabase.from('shots').delete().eq('id', id));
}

export function isMissingTable(err: string) {
  return /could not find the table|does not exist|PGRST205/i.test(err);
}

export async function uploadPhotoRecord(clientId: string, file: File, folder: string): Promise<string> {
  const { uploadFile } = await import('./files');
  const path = await uploadFile('photos', clientId, file);
  const row = must(await supabase.from('photos').insert({ client_id: clientId, folder, path, file_name: file.name, mime: file.type || null }).select('id').single()) as { id: string };
  return row.id;
}

type TaskInput = { section: string; title: string; details: string | null; due_on: string | null };

export async function getTasks(clientId: string, month: string): Promise<import('./types').OwnerTask[]> {
  return must(await supabase.from('owner_tasks').select('*').eq('client_id', clientId).eq('month', month).order('due_on', { nullsFirst: false }).order('sort').order('created_at'));
}

export async function getTaskCounts(month: string): Promise<{ client_id: string; done: boolean }[]> {
  return must(await supabase.from('owner_tasks').select('client_id, done').eq('month', month));
}

export async function getLatestTaskMonth(clientId: string, before: string): Promise<string | null> {
  const rows = must(await supabase.from('owner_tasks').select('month').eq('client_id', clientId).lt('month', before).order('month', { ascending: false }).limit(1)) as { month: string }[];
  return rows[0]?.month || null;
}

export async function addTasks(clientId: string, month: string, items: TaskInput[]) {
  if (!items.length) return;
  must(await supabase.from('owner_tasks').insert(items.map((t, i) => ({ ...t, client_id: clientId, month, sort: i }))));
}

export async function updateTask(id: string, patch: Partial<TaskInput & { done: boolean; done_at: string | null }>) {
  must(await supabase.from('owner_tasks').update(patch).eq('id', id));
}

export async function deleteTask(id: string) {
  must(await supabase.from('owner_tasks').delete().eq('id', id));
}
