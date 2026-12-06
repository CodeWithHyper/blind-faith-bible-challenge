import { useState } from 'react';
import { BOOKS, generateHint } from '../lib/books.js';
import { DIFFICULTIES, SCRIPTURE_STAGES, findDuplicate, normalizeScripture } from '../lib/scriptures.js';
import { formatReference } from '../lib/books.js';
import { Field, Modal } from './ui.jsx';

const blank = { book: '', chapter: '', verse: '', text: '', translation: 'NIV', difficulty: 'easy', stage: 'elimination', hint: '', verified: false, used: false };

export default function ScriptureForm({ scripture, scriptures, onSave, onClose }) {
  const [form, setForm] = useState(() => ({ ...blank, ...(scripture ?? {}) }));
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const submit = (e) => {
    e?.preventDefault();
    const { value, error: err } = normalizeScripture({ ...form, id: scripture?.id });
    if (err) return setError(err);
    const dup = findDuplicate(scriptures, value, scripture?.id);
    if (dup) return setError(`${formatReference(dup)} is already in the bank.`);
    if (!value.text) return setError('Enter the full verse text, copied exactly from the Bible translation you are using.');
    onSave(value);
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={scripture ? 'Edit scripture' : 'Add scripture'}
      width="max-w-2xl"
      footer={
        <>
          <button className="btn" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={submit}>
            Save scripture
          </button>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-[1fr_5.5rem_5.5rem_6rem] gap-3">
          <Field label="Book">
            <input className="input" list="bible-books" value={form.book} onChange={set('book')} placeholder="e.g. Micah" />
          </Field>
          <Field label="Chapter">
            <input className="input tabular" inputMode="numeric" value={form.chapter} onChange={set('chapter')} />
          </Field>
          <Field label="Verse">
            <input className="input tabular" inputMode="numeric" value={form.verse} onChange={set('verse')} />
          </Field>
          <Field label="Translation">
            <input className="input" value={form.translation} onChange={set('translation')} maxLength={12} />
          </Field>
        </div>
        <datalist id="bible-books">
          {BOOKS.map((b) => (
            <option key={b.name} value={b.name} />
          ))}
        </datalist>
        <Field label="Verse text" hint="Copy the wording exactly from the translation your teams will use.">
          <textarea className="input font-serif-verse min-h-28 text-base leading-relaxed" value={form.text} onChange={set('text')} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Difficulty">
            <select className="input" value={form.difficulty} onChange={set('difficulty')}>
              {DIFFICULTIES.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Tournament stage">
            <select className="input" value={form.stage} onChange={set('stage')}>
              {SCRIPTURE_STAGES.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Hint (optional)" hint="Shown on the projector when you reveal a hint. Leave blank to use the automatic hint.">
          <input className="input" value={form.hint} onChange={set('hint')} placeholder={form.book ? generateHint(form) : 'Automatic hint'} />
        </Field>
        <div className="flex flex-wrap gap-6 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.verified} onChange={set('verified')} className="accent-[var(--accent)]" />
            Wording verified against our Bibles
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.used} onChange={set('used')} className="accent-[var(--accent)]" />
            Already used
          </label>
        </div>
        {error && <p className="text-sm text-berry">{error}</p>}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
