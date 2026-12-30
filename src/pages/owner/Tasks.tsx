import { useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { addTasks, deleteTask, getLatestTaskMonth, getTasks, isMissingTable, updateTask, useLoader } from '../../lib/data';
import { STARTER_TASKS, TASK_SECTIONS, type Client, type OwnerTask } from '../../lib/types';
import { addMonths, fromISO, monthEnd, monthLabel, monthStart, shortDate, toISO, today } from '../../lib/dates';
import { Icon } from '../../components/Icon';
import { ProgressBar } from '../../components/ShotParts';

function dayIn(month: string, day: number): string {
  const m = fromISO(month);
  const last = fromISO(monthEnd(m)).getDate();
  return toISO(new Date(m.getFullYear(), m.getMonth(), day === 0 ? last : Math.min(day, last)));
}

function TaskForm({ initial, sections, submitLabel, onSubmit, onCancel }: { initial: { section: string; title: string; details: string; due_on: string }; sections: string[]; submitLabel: string; onSubmit: (t: { section: string; title: string; details: string | null; due_on: string | null }) => Promise<void>; onCancel?: () => void }) {
  const [t, setT] = useState(initial);
  const [newSection, setNewSection] = useState('');
  const [err, setErr] = useState('');
  async function submit(e: FormEvent) {
    e.preventDefault();
    setErr('');
    const section = t.section === '__new' ? newSection.trim() : t.section;
    if (!section) return setErr('Name the new section.');
    try {
      await onSubmit({ section, title: t.title.trim(), details: t.details.trim() || null, due_on: t.due_on || null });
      if (!onCancel) setT({ ...initial, section });
    } catch (e2) {
      setErr((e2 as Error).message);
    }
  }
  return (
    <form className="stack" style={{ gap: 10 }} onSubmit={submit}>
      <label className="field">
        Task
        <input className="input" required maxLength={300} value={t.title} onChange={(e) => setT({ ...t, title: e.target.value })} />
      </label>
      <label className="field">
        Details (optional)
        <input className="input" maxLength={2000} value={t.details} onChange={(e) => setT({ ...t, details: e.target.value })} />
      </label>
      <div className="grid grid-2" style={{ gap: 10 }}>
        <label className="field">
          Section
          <select className="input" value={t.section} onChange={(e) => setT({ ...t, section: e.target.value })}>
            {sections.map((s) => (
              <option key={s}>{s}</option>
            ))}
            <option value="__new">New section…</option>
          </select>
        </label>
        {t.section === '__new' ? (
          <label className="field">
            New section name
            <input className="input" value={newSection} onChange={(e) => setNewSection(e.target.value)} />
          </label>
        ) : (
          <label className="field">
            Due (optional)
            <input className="input" type="date" value={t.due_on} onChange={(e) => setT({ ...t, due_on: e.target.value })} />
          </label>
        )}
      </div>
      {err && <div className="error">{err}</div>}
      <div className="row">
        <button className="btn hrc" type="submit">
          {submitLabel}
        </button>
        {onCancel && (
          <button className="btn" type="button" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

function StartMonth({ clientId, month, onDone }: { clientId: string; month: string; onDone: () => void }) {
  const { data: last } = useLoader(() => getLatestTaskMonth(clientId, month), [clientId, month]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const go = async (fn: () => Promise<void>) => {
    setBusy(true);
    setErr('');
    try {
      await fn();
      onDone();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="card stack">
      <h2>Start a fresh list for {monthLabel(fromISO(month))}</h2>
      <p className="small muted">Every task starts unticked, with due dates moved to this month. You can change anything afterwards.</p>
      <div className="row">
        <button className="btn hrc" disabled={busy} onClick={() => go(() => addTasks(clientId, month, STARTER_TASKS.map((t) => ({ section: t.section, title: t.title, details: t.details || null, due_on: dayIn(month, t.day) }))))}>
          Use my monthly routine
        </button>
        {last && (
          <button
            className="btn"
            disabled={busy}
            onClick={() =>
              go(async () => {
                const prev = await getTasks(clientId, last);
                await addTasks(clientId, month, prev.map((t) => ({ section: t.section, title: t.title, details: t.details, due_on: t.due_on ? dayIn(month, fromISO(t.due_on).getDate() === fromISO(monthEnd(fromISO(t.due_on))).getDate() ? 0 : fromISO(t.due_on).getDate()) : null })));
              })
            }
          >
            Copy {monthLabel(fromISO(last))}'s list
          </button>
        )}
      </div>
      {err && <div className="error">{err}</div>}
    </div>
  );
}

export default function Tasks() {
  const [params, setParams] = useSearchParams();
  const { data: clients } = useLoader(async () => ((await supabase.from('clients').select('*').order('name')).data || []) as Client[], []);
  const clientId = params.get('client') || clients?.[0]?.id || '';
  const month = params.get('month') || monthStart(new Date());
  const { data: tasks, reload, error } = useLoader(() => (clientId ? getTasks(clientId, month) : Promise.resolve([])), [clientId, month]);
  const [local, setLocal] = useState<Record<string, boolean>>({});
  const [editing, setEditing] = useState('');
  const [err, setErr] = useState('');
  const t = today();

  const list = useMemo(() => (tasks || []).map((x) => (x.id in local ? { ...x, done: local[x.id] } : x)), [tasks, local]);
  const sections = useMemo(() => [...TASK_SECTIONS, ...Array.from(new Set(list.map((x) => x.section))).filter((s) => !TASK_SECTIONS.includes(s))], [list]);
  const done = list.filter((x) => x.done).length;
  const client = clients?.find((c) => c.id === clientId);
  const set = (patch: Record<string, string>) => setParams({ client: clientId, month, ...patch });

  async function toggle(task: OwnerTask) {
    const next = !task.done;
    setLocal((x) => ({ ...x, [task.id]: next }));
    try {
      await updateTask(task.id, { done: next, done_at: next ? new Date().toISOString() : null });
    } catch (e) {
      setLocal((x) => ({ ...x, [task.id]: task.done }));
      setErr((e as Error).message);
    }
  }

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head" style={{ marginBottom: 0 }}>
        <div>
          <div className="eyebrow">Only you can see this</div>
          <h1>Tasks · {monthLabel(fromISO(month))}</h1>
          <p>Your to-do list for each client, fresh every month. Tick things off as you go.</p>
        </div>
        <div className="row">
          <button className="btn icon" aria-label="Previous month" onClick={() => set({ month: monthStart(addMonths(fromISO(month), -1)) })}>
            <Icon name="left" />
          </button>
          <button className="btn small" onClick={() => set({ month: monthStart(new Date()) })}>
            This month
          </button>
          <button className="btn icon" aria-label="Next month" onClick={() => set({ month: monthStart(addMonths(fromISO(month), 1)) })}>
            <Icon name="right" />
          </button>
        </div>
      </div>

      {clients && clients.length > 1 && (
        <div className="chips" role="group" aria-label="Client">
          {clients.map((c) => (
            <button key={c.id} className="chip" aria-pressed={c.id === clientId} onClick={() => setParams({ client: c.id, month })}>
              {c.name}
            </button>
          ))}
        </div>
      )}

      {error && isMissingTable(error) ? (
        <div className="card stack">
          <h2>One quick database update first</h2>
          <p className="small">
            In Supabase, open <b>SQL Editor › New query</b>, paste all of <b>supabase/updates/01-shot-list-and-tasks.sql</b> from GitHub, and press <b>Run</b>. Then refresh this page.
          </p>
        </div>
      ) : error ? (
        <div className="error">{error}</div>
      ) : !clients || !tasks ? (
        <p className="muted">Loading tasks…</p>
      ) : !client ? (
        <div className="card">Add a client first.</div>
      ) : list.length === 0 ? (
        <StartMonth clientId={clientId} month={month} onDone={reload} />
      ) : (
        <>
          <div className="card stack" style={{ gap: 10 }}>
            <div className="row">
              <h2 style={{ flex: 1 }}>
                {client.name}: {done} of {list.length} done
              </h2>
              {done === list.length && <span className="small">Month wrapped. Nice work!</span>}
            </div>
            <ProgressBar done={done} total={list.length} />
          </div>
          {err && <div className="error">{err}</div>}
          {sections.map((sec) => {
            const items = list.filter((x) => x.section === sec);
            if (!items.length) return null;
            return (
              <section key={sec} className="card">
                <div className="row" style={{ marginBottom: 4 }}>
                  <h2 style={{ flex: 1, fontSize: 20 }}>{sec}</h2>
                  <span className="pill" style={{ background: 'var(--brand-soft)', color: 'var(--brand-dark)' }}>
                    {items.filter((x) => x.done).length} of {items.length}
                  </span>
                </div>
                {items.map((task) =>
                  editing === task.id ? (
                    <div key={task.id} className="shot-item" style={{ display: 'block' }}>
                      <TaskForm
                        initial={{ section: task.section, title: task.title, details: task.details || '', due_on: task.due_on || '' }}
                        sections={sections}
                        submitLabel="Save"
                        onCancel={() => setEditing('')}
                        onSubmit={async (v) => {
                          await updateTask(task.id, v);
                          setEditing('');
                          reload();
                        }}
                      />
                    </div>
                  ) : (
                    <div key={task.id} className={'shot-item' + (task.done ? ' done' : '')}>
                      <button className={'shot-check' + (task.done ? ' on' : '')} aria-pressed={task.done} aria-label={(task.done ? 'Done: ' : 'Mark done: ') + task.title} onClick={() => toggle(task)}>
                        {task.done && <Icon name="check" size={18} />}
                      </button>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="shot-title">{task.title}</div>
                        {task.details && <div className="small muted">{task.details}</div>}
                      </div>
                      {task.due_on && (
                        <span className="pill" style={!task.done && task.due_on < t ? { background: '#fef2f2', color: '#b91c1c' } : { background: 'var(--bg)', color: 'var(--ink-2)' }}>
                          {!task.done && task.due_on < t ? 'Overdue · ' : 'Due '}
                          {shortDate(task.due_on)}
                        </span>
                      )}
                      <button className="btn small icon" aria-label={`Edit ${task.title}`} onClick={() => setEditing(task.id)}>
                        <Icon name="edit" size={16} />
                      </button>
                      <button
                        className="btn small icon danger"
                        aria-label={`Remove ${task.title}`}
                        onClick={async () => {
                          if (!window.confirm(`Remove “${task.title}”?`)) return;
                          try {
                            await deleteTask(task.id);
                            reload();
                          } catch (e) {
                            setErr((e as Error).message);
                          }
                        }}
                      >
                        <Icon name="trash" size={16} />
                      </button>
                    </div>
                  ),
                )}
              </section>
            );
          })}
          <section className="card stack">
            <h2>Add a task</h2>
            <TaskForm initial={{ section: 'Other', title: '', details: '', due_on: '' }} sections={sections} submitLabel="Add task" onSubmit={async (v) => { await addTasks(clientId, month, [v]); reload(); }} />
          </section>
        </>
      )}
    </div>
  );
}
