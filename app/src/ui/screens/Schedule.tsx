import { useState, type FormEvent } from 'react';
import type { EventCategory, ScheduleLayer } from '../../core/types';
import { dateKey, formatDayLabel, formatTime, HOUR } from '../../core/time';
import { useLife } from '../../store/lifeStore';
import { useNow } from '../../store/clock';
import { Card, Empty, Planned } from '../common';

const CATEGORIES: Record<ScheduleLayer, Array<[EventCategory, string]>> = {
  PERSONAL: [['APPOINTMENT', 'Appointment'], ['EVENT', 'Event'], ['BIRTHDAY', 'Birthday'], ['ANNIVERSARY', 'Anniversary'], ['CELEBRATION', 'Celebration'], ['REMINDER', 'Reminder']],
  WORK: [['MEETING', 'Meeting'], ['WORK_EVENT', 'Work event']],
};

/** "YYYY-MM-DDTHH:mm" in the browser's local time (datetime-local input format). */
function toLocalInput(ms: number) {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function AddEventForm() {
  const now = useNow();
  const addEvent = useLife((s) => s.addEvent);
  const nextHour = Math.ceil(now / HOUR) * HOUR;
  const [title, setTitle] = useState('');
  const [layer, setLayer] = useState<ScheduleLayer>('PERSONAL');
  const [category, setCategory] = useState<EventCategory>('APPOINTMENT');
  const [start, setStart] = useState(() => toLocalInput(nextHour));
  const [end, setEnd] = useState(() => toLocalInput(nextHour + HOUR));
  const [error, setError] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const s = new Date(start).getTime();
    const en = new Date(end).getTime();
    if (!title.trim()) return setError('Give the event a title.');
    if (!Number.isFinite(s) || !Number.isFinite(en)) return setError('Enter a valid start and end.');
    if (en <= s) return setError('End must be after start.');
    addEvent({ title: title.trim(), description: '', layer, category, start: s, end: en });
    setTitle('');
    setError(null);
  };

  return (
    <form className="stack gap-s" onSubmit={submit}>
      <div className="quick-add">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Event title" aria-label="Event title" />
        <select value={layer} onChange={(e) => { const l = e.target.value as ScheduleLayer; setLayer(l); setCategory(CATEGORIES[l][0]![0]); }} aria-label="Layer">
          <option value="PERSONAL">Personal</option>
          <option value="WORK">Work</option>
        </select>
        <select value={category} onChange={(e) => setCategory(e.target.value as EventCategory)} aria-label="Category">
          {CATEGORIES[layer].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      <div className="quick-add">
        <label className="field">Start<input type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} /></label>
        <label className="field">End<input type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} /></label>
        <button className="btn small primary" type="submit">Add event</button>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
    </form>
  );
}

export function ScheduleScreen() {
  const now = useNow();
  const tz = useLife((s) => s.settings.timeZone);
  const events = useLife((s) => s.events);
  const deleteEvent = useLife((s) => s.deleteEvent);
  const [showPast, setShowPast] = useState(false);
  const list = events.filter((e) => showPast || e.end > now).sort((a, b) => a.start - b.start);
  const byDay = new Map<string, typeof list>();
  for (const e of list) {
    const k = dateKey(e.start, tz);
    byDay.set(k, [...(byDay.get(k) ?? []), e]);
  }

  return (
    <div className="page">
      <h1>Schedule</h1>
      <p className="lede">One calendar. <span className="legend layer-personal">Personal</span> and <span className="legend layer-work">Work</span> events live together and are always distinguishable.</p>
      <Card title="Add event"><AddEventForm /></Card>
      <Card title="Agenda" action={<label className="toggle small-text"><input type="checkbox" checked={showPast} onChange={(e) => setShowPast(e.target.checked)} /> show past</label>}>
        {byDay.size === 0 ? <Empty>No events.</Empty> : (
          <div className="agenda">
            {[...byDay.entries()].map(([day, evs]) => (
              <div key={day} className="agenda-day">
                <h3>{day === dateKey(now, tz) ? 'Today' : formatDayLabel(evs[0]!.start, tz)}</h3>
                <ul className="list">
                  {evs.map((e) => (
                    <li key={e.id} className={`event-row layer-${e.layer.toLowerCase()} ${e.end <= now ? 'past' : ''}`}>
                      <span className="event-when">{formatTime(e.start, tz)}–{formatTime(e.end, tz)}</span>
                      <span className="event-title">{e.title}</span>
                      <span className="chip">{e.category.toLowerCase().replace('_', ' ')}</span>
                      <button className="icon-btn" title="Delete event" onClick={() => window.confirm(`Delete "${e.title}"?`) && deleteEvent(e.id)}>✕</button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </Card>
      <Card title="Not yet available">
        <Planned phase="Phase 4">Day / week / month / year calendar views, recurring events, reminders, corporate work hours with scheduled breaks and lunch (which will drive automatic Focus hand-off), and a holiday calendar for a configurable region.</Planned>
      </Card>
    </div>
  );
}
