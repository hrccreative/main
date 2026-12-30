// All calendar dates are plain "YYYY-MM-DD" strings, so time zones never shift a post to the wrong day.

export function toISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function fromISO(s: string): Date {
  const [y, m, d] = s.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function today(): string {
  return toISO(new Date());
}

export function monthStart(d: Date): string {
  return toISO(new Date(d.getFullYear(), d.getMonth(), 1));
}

export function monthEnd(d: Date): string {
  return toISO(new Date(d.getFullYear(), d.getMonth() + 1, 0));
}

export function addMonths(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth() + n, 1);
}

export function monthLabel(d: Date): string {
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function shortDate(s: string): string {
  return fromISO(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function longDate(s: string): string {
  return fromISO(s).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}

export function timeAgo(iso: string): string {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  const days = Math.round(hrs / 24);
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
