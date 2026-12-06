import { useState } from 'react';
import { Field, Modal } from './ui.jsx';

/** Add or edit a duo. onSave receives { name, p1, p2 }. */
export default function TeamDialog({ team, teams, onSave, onClose }) {
  const [form, setForm] = useState({ name: team?.name ?? '', p1: team?.p1 ?? '', p2: team?.p2 ?? '' });
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = (e) => {
    e?.preventDefault();
    const err = validateTeam(form, teams, team?.id);
    if (err) return setError(err);
    onSave(form);
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={team ? 'Edit team' : 'Add team'}
      footer={
        <>
          <button className="btn" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={submit}>
            Save team
          </button>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Team name">
          <input className="input" value={form.name} onChange={set('name')} maxLength={40} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Player 1">
            <input className="input" value={form.p1} onChange={set('p1')} maxLength={40} />
          </Field>
          <Field label="Player 2">
            <input className="input" value={form.p2} onChange={set('p2')} maxLength={40} />
          </Field>
        </div>
        {error && <p className="text-sm text-berry">{error}</p>}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

export function validateTeam(form, teams, ignoreId) {
  if (!form.name.trim()) return 'Give the team a name.';
  if (!form.p1.trim() || !form.p2.trim()) return 'Both player names are needed.';
  const clash = teams.find((t) => t.id !== ignoreId && t.name.trim().toLowerCase() === form.name.trim().toLowerCase());
  if (clash) return `There is already a team called "${clash.name}".`;
  return '';
}
