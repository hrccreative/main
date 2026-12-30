import { useState, type FormEvent, type ReactNode } from 'react';
import type { Client } from '../lib/types';

export type ClientDraft = Pick<Client, 'name' | 'tagline' | 'primary_color' | 'dark_color' | 'accent_color' | 'heading_font' | 'body_font' | 'voice' | 'audience' | 'traits' | 'instagram' | 'facebook' | 'website'>;

export const EMPTY_CLIENT: ClientDraft = {
  name: '',
  tagline: '',
  primary_color: '#1e88e5',
  dark_color: '#0d47a1',
  accent_color: '#4fb3ff',
  heading_font: 'Montserrat',
  body_font: 'Inter',
  voice: '',
  audience: '',
  traits: [],
  instagram: '',
  facebook: '',
  website: '',
};

function ColorField({ label, hint, value, onChange }: { label: string; hint: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="field">
      {label}
      <span className="hint">{hint}</span>
      <span className="color-row">
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label + ' picker'} />
        <input className="input" value={value} onChange={(e) => onChange(e.target.value)} pattern="#[0-9a-fA-F]{6}" style={{ maxWidth: 140 }} />
      </span>
    </label>
  );
}

export function ClientForm({ initial, submitLabel, onSubmit, extra }: { initial: ClientDraft; submitLabel: string; onSubmit: (d: ClientDraft, logo: File | null) => Promise<void>; extra?: ReactNode }) {
  const [d, setD] = useState<ClientDraft>(initial);
  const [traits, setTraits] = useState(initial.traits.join(', '));
  const [logo, setLogo] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = <K extends keyof ClientDraft>(k: K, v: ClientDraft[K]) => setD((x) => ({ ...x, [k]: v }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      await onSubmit({ ...d, traits: traits.split(',').map((t) => t.trim()).filter(Boolean) }, logo);
    } catch (e2) {
      setErr((e2 as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="stack" style={{ gap: 18 }} onSubmit={submit}>
      <div className="card stack">
        <h2>The business</h2>
        <label className="field">
          Business name
          <input className="input" required value={d.name} onChange={(e) => set('name', e.target.value)} />
        </label>
        <label className="field">
          Short description
          <span className="hint">Shows under their name, for example “Wash & fold · Coin laundry · Lowell, Arkansas”.</span>
          <input className="input" value={d.tagline || ''} onChange={(e) => set('tagline', e.target.value)} />
        </label>
        <label className="field">
          Logo
          <span className="hint">PNG or SVG works best. A transparent background looks cleanest.</span>
          <input className="input" type="file" accept="image/*" onChange={(e) => setLogo(e.target.files?.[0] || null)} />
        </label>
      </div>

      <div className="card stack">
        <h2>Colors and fonts</h2>
        <p className="muted small">Their portal uses these colors, so it feels like theirs.</p>
        <div className="grid grid-3">
          <ColorField label="Main color" hint="Buttons and highlights" value={d.primary_color} onChange={(v) => set('primary_color', v)} />
          <ColorField label="Dark color" hint="Headings and text on light" value={d.dark_color} onChange={(v) => set('dark_color', v)} />
          <ColorField label="Accent color" hint="Sparkle and gradients" value={d.accent_color} onChange={(v) => set('accent_color', v)} />
        </div>
        <div className="grid grid-2">
          <label className="field">
            Heading font
            <input className="input" value={d.heading_font} onChange={(e) => set('heading_font', e.target.value)} />
          </label>
          <label className="field">
            Body font
            <input className="input" value={d.body_font} onChange={(e) => set('body_font', e.target.value)} />
          </label>
        </div>
      </div>

      <div className="card stack">
        <h2>Voice and audience</h2>
        <label className="field">
          Personality words
          <span className="hint">Separate with commas, for example “Friendly, Helpful, Local”.</span>
          <input className="input" value={traits} onChange={(e) => setTraits(e.target.value)} />
        </label>
        <label className="field">
          How they sound
          <span className="hint">How captions should read. Words they love, words to avoid.</span>
          <textarea className="input" value={d.voice || ''} onChange={(e) => set('voice', e.target.value)} />
        </label>
        <label className="field">
          Who they're talking to
          <textarea className="input" value={d.audience || ''} onChange={(e) => set('audience', e.target.value)} />
        </label>
      </div>

      <div className="card stack">
        <h2>Links</h2>
        <div className="grid grid-3">
          <label className="field">
            Instagram link
            <input className="input" type="url" placeholder="https://instagram.com/…" value={d.instagram || ''} onChange={(e) => set('instagram', e.target.value)} />
          </label>
          <label className="field">
            Facebook link
            <input className="input" type="url" placeholder="https://facebook.com/…" value={d.facebook || ''} onChange={(e) => set('facebook', e.target.value)} />
          </label>
          <label className="field">
            Website
            <input className="input" type="url" placeholder="https://…" value={d.website || ''} onChange={(e) => set('website', e.target.value)} />
          </label>
        </div>
      </div>

      {extra}

      {err && <div className="error">{err}</div>}
      <div>
        <button className="btn hrc" type="submit" disabled={busy}>
          {busy ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
