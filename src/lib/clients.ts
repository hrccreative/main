import { supabase } from './supabase';
import { uploadFile } from './files';
import type { ClientDraft } from '../components/ClientForm';

function clean(d: ClientDraft) {
  const blank = (s: string | null) => (s && s.trim() ? s.trim() : null);
  return { ...d, tagline: blank(d.tagline), voice: blank(d.voice), audience: blank(d.audience), instagram: blank(d.instagram), facebook: blank(d.facebook), website: blank(d.website) };
}

export async function createClientRecord(d: ClientDraft, logo: File | null, emails: string[]): Promise<string> {
  const { data, error } = await supabase.from('clients').insert(clean(d)).select('id').single();
  if (error) throw error;
  const id = data.id as string;
  if (logo) await setLogo(id, logo);
  if (emails.length) await addInvites(id, emails);
  return id;
}

export async function updateClientRecord(id: string, d: ClientDraft, logo: File | null) {
  const { error } = await supabase.from('clients').update(clean(d)).eq('id', id);
  if (error) throw error;
  if (logo) await setLogo(id, logo);
}

async function setLogo(id: string, logo: File) {
  const path = await uploadFile('designs', `${id}/brand`, logo, 'logo');
  const { error } = await supabase.from('clients').update({ logo_path: path }).eq('id', id);
  if (error) throw error;
}

export function parseEmails(s: string): string[] {
  return Array.from(new Set(s.split(/[\s,;]+/).map((e) => e.trim().toLowerCase()).filter((e) => /.+@.+\..+/.test(e))));
}

export async function addInvites(clientId: string, emails: string[]) {
  const { error } = await supabase.from('invites').upsert(emails.map((email) => ({ email, client_id: clientId })));
  if (error) throw error;
}
