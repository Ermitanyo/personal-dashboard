import { useState } from 'react';
import { formatDayLabel, formatTime } from '../../core/time';
import { useLife } from '../../store/lifeStore';
import { Card, Empty, Planned } from '../common';

export function NotesScreen() {
  const notes = useLife((s) => s.notes);
  const { addNote, updateNote, deleteNote } = useLife.getState();
  const tz = useLife((s) => s.settings.timeZone);
  const [draft, setDraft] = useState('');
  const sorted = [...notes].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt);
  return (
    <div className="page">
      <h1>Notes</h1>
      <Card title="New note">
        <form className="stack gap-s" onSubmit={(e) => { e.preventDefault(); if (draft.trim()) addNote(draft.trim()); setDraft(''); }}>
          <textarea rows={4} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Idea, journal entry, research note…" aria-label="New note" />
          <div className="row"><span className="spacer" /><button className="btn primary small" type="submit">Save note</button></div>
        </form>
      </Card>
      {sorted.length === 0 ? <Empty>No notes yet.</Empty> : (
        <div className="notes-grid">
          {sorted.map((n) => (
            <article key={n.id} className={`note ${n.pinned ? 'pinned' : ''}`}>
              <textarea
                defaultValue={n.body}
                rows={4}
                aria-label="Note text"
                onBlur={(e) => e.target.value !== n.body && updateNote(n.id, { body: e.target.value })}
              />
              <footer className="row gap-s">
                <span className="muted small-text">{formatDayLabel(n.updatedAt, tz)} {formatTime(n.updatedAt, tz)}</span>
                <span className="spacer" />
                <button className={`icon-btn ${n.pinned ? 'on' : ''}`} onClick={() => updateNote(n.id, { pinned: !n.pinned })} title={n.pinned ? 'Unpin' : 'Pin'} aria-pressed={n.pinned}>📌</button>
                <button className="icon-btn" onClick={() => window.confirm('Delete this note?') && deleteNote(n.id)} title="Delete note">✕</button>
              </footer>
            </article>
          ))}
        </div>
      )}
      <Planned phase="Phase 2">Linking notes to goals, routines, to-dos, and projects.</Planned>
    </div>
  );
}

export function SettingsScreen() {
  const tz = useLife((s) => s.settings.timeZone);
  const exportData = () => {
    const raw = localStorage.getItem('lifeos.data') ?? '{}';
    const url = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `lifeos-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="page">
      <h1>Settings</h1>
      <Card title="Time">
        <p><span className="kv-k">Time zone</span> <span className="kv-v">{tz}</span></p>
        <p className="fine-print">Taken from your operating system. A separate configurable time zone is planned; it needs time-zone-aware date entry first.</p>
      </Card>
      <Card title="Session durations">
        <p className="muted">Configured in the Session Center.</p>
      </Card>
      <Card title="Your data">
        <p>All data is stored only in this browser (localStorage) on this computer. Nothing is sent anywhere.</p>
        <p className="fine-print">Clearing browser site data deletes it. Export a backup regularly until a proper database is in place.</p>
        <button className="btn" onClick={exportData}>Export backup (JSON)</button>
      </Card>
    </div>
  );
}

const PLANNED: Record<string, { title: string; phase: string; body: string }> = {
  progress: { title: 'Progress', phase: 'Phase 2–3', body: 'Daily / weekly / monthly / yearly summaries of goals, routine consistency, to-dos, and focus time, plus routine streaks with understandable, configurable rules. Today’s basic numbers are already on the Dashboard.' },
  workspace: { title: 'Workspace', phase: 'Phase 5', body: 'Configurable launchers for coding, writing, animation, design, and research tools and projects. Launching desktop apps needs a desktop wrapper (e.g. Tauri); a browser cannot start programs.' },
  music: { title: 'Music', phase: 'Phase 5', body: 'Focus / Reset / Work / Personal music. Service options (e.g. Spotify, YouTube Music, local files) and their API and licensing limits will be evaluated before any integration is built.' },
};

export function PlannedScreen({ id }: { id: keyof typeof PLANNED }) {
  const p = PLANNED[id]!;
  return (
    <div className="page">
      <h1>{p.title}</h1>
      <Card title="Planned module"><Planned phase={p.phase}>{p.body}</Planned></Card>
    </div>
  );
}
