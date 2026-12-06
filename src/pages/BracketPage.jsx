import { useState } from 'react';
import { ArrowDown, ArrowUp, Pencil, Play, Plus, Shuffle, Trash2, Users, Undo2 } from 'lucide-react';
import { useStore } from '../store.jsx';
import {
  addTeam,
  normalizedDrawOrder,
  randomizeDraw,
  removeTeam,
  resetBracket,
  setDrawOrder,
  startTournament,
  teamById,
  updateTeam,
} from '../lib/game.js';
import { planFirstRound, teamStatus } from '../lib/tournament.js';
import { EmptyState, Field, PageHeader, Segmented, useFeedback } from '../components/ui.jsx';
import BracketView from '../components/BracketView.jsx';
import MatchDialog from '../components/MatchDialog.jsx';
import TeamDialog, { validateTeam } from '../components/TeamDialog.jsx';

export default function BracketPage() {
  const { state } = useStore();
  return state.bracket ? <LiveBracket /> : <Setup />;
}

// ---------- Before the tournament: registration + matchups ----------

function Setup() {
  const { state, update } = useStore();
  const { confirm, toast } = useFeedback();
  const [form, setForm] = useState({ name: '', p1: '', p2: '' });
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);

  const order = normalizedDrawOrder(state);
  const pairs = planFirstRound(order);
  const byes = pairs.filter((p) => !p[1]).length;
  const name = (id) => teamById(state, id)?.name ?? '';

  const add = (e) => {
    e.preventDefault();
    const err = validateTeam(form, state.teams);
    if (err) return setError(err);
    update(addTeam, form);
    setForm({ name: '', p1: '', p2: '' });
    setError('');
    e.target.querySelector('input')?.focus();
  };

  const remove = async (team) => {
    const ok = await confirm({
      title: `Remove ${team.name}?`,
      body: <p>The team will be taken out of the draw.</p>,
      confirmLabel: 'Remove team',
      tone: 'danger',
    });
    if (ok) update(removeTeam, team.id);
  };

  const move = (id, dir) => {
    const i = order.indexOf(id);
    const j = i + dir;
    if (j < 0 || j >= order.length) return;
    const next = [...order];
    [next[i], next[j]] = [next[j], next[i]];
    update(setDrawOrder, next);
  };

  // Click one team, then another, to swap their places in the draw.
  const pick = (id) => {
    if (!selected) return setSelected(id);
    if (selected === id) return setSelected(null);
    const next = [...order];
    const i = next.indexOf(selected);
    const j = next.indexOf(id);
    [next[i], next[j]] = [next[j], next[i]];
    update(setDrawOrder, next);
    setSelected(null);
  };

  const start = async () => {
    const ok = await confirm({
      title: 'Generate the bracket?',
      body: (
        <>
          <p>
            {order.length} teams will be placed into a single-elimination bracket using the matchups shown
            {byes ? `, with ${byes} bye${byes > 1 ? 's' : ''}` : ''}.
          </p>
          <p>Teams can still be renamed afterwards, but not added or removed without resetting the bracket.</p>
        </>
      ),
      confirmLabel: 'Generate bracket',
    });
    if (!ok) return;
    update(startTournament);
    toast('Bracket generated. Blindfolds at the ready');
  };

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Tournament Bracket"
        description="Register the duos, arrange the first-round matchups, then generate the bracket."
        actions={
          <button className="btn btn-primary" disabled={state.teams.length < 2} onClick={start}>
            <Play size={16} /> Generate bracket
          </button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <section className="panel">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <span className="section-title">Teams</span>
            <span className="text-sm text-muted tabular">{state.teams.length} registered</span>
          </div>
          <form onSubmit={add} className="grid gap-3 border-b border-line p-5 sm:grid-cols-[1.2fr_1fr_1fr_auto] sm:items-end">
            <Field label="Team name">
              <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={40} />
            </Field>
            <Field label="Player 1">
              <input className="input" value={form.p1} onChange={(e) => setForm({ ...form, p1: e.target.value })} maxLength={40} />
            </Field>
            <Field label="Player 2">
              <input className="input" value={form.p2} onChange={(e) => setForm({ ...form, p2: e.target.value })} maxLength={40} />
            </Field>
            <button className="btn btn-primary" type="submit">
              <Plus size={16} /> Add
            </button>
            {error && <p className="text-sm text-berry sm:col-span-4">{error}</p>}
          </form>
          {state.teams.length === 0 ? (
            <EmptyState icon={Users} title="No teams yet">
              Add each duo above. You need at least two teams to build a bracket.
            </EmptyState>
          ) : (
            <ul className="divide-y divide-line">
              {order.map((id, i) => {
                const t = teamById(state, id);
                return (
                  <li key={id} className="flex items-center gap-3 px-5 py-2.5">
                    <span className="w-6 text-right text-xs text-faint tabular">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{t.name}</div>
                      <div className="truncate text-xs text-muted">
                        {t.p1} &amp; {t.p2}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center">
                      <button className="btn btn-ghost btn-icon" aria-label="Move up" disabled={i === 0} onClick={() => move(id, -1)}>
                        <ArrowUp size={15} />
                      </button>
                      <button className="btn btn-ghost btn-icon" aria-label="Move down" disabled={i === order.length - 1} onClick={() => move(id, 1)}>
                        <ArrowDown size={15} />
                      </button>
                      <button className="btn btn-ghost btn-icon" aria-label="Edit team" onClick={() => setEditing(t)}>
                        <Pencil size={15} />
                      </button>
                      <button className="btn btn-ghost btn-icon text-berry" aria-label="Remove team" onClick={() => remove(t)}>
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="panel self-start">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <span className="section-title">First-round matchups</span>
            <button className="btn btn-sm" disabled={state.teams.length < 2} onClick={() => update(randomizeDraw)}>
              <Shuffle size={14} /> Randomize
            </button>
          </div>
          {pairs.length === 0 ? (
            <p className="px-5 py-6 text-sm text-muted">Matchups appear here once two or more teams are registered.</p>
          ) : (
            <div className="p-5">
              <p className="mb-4 text-xs text-muted">
                Click one team, then another, to swap their places.
                {byes > 0 && ` With ${order.length} teams, ${byes} team${byes > 1 ? 's get' : ' gets'} a bye into the next round, spread evenly through the bracket.`}
              </p>
              <ol className="space-y-2">
                {pairs.map(([a, b], i) => (
                  <li key={i} className="flex items-center gap-2">
                    <span className="w-7 shrink-0 text-xs text-faint tabular">{i + 1}.</span>
                    <SlotButton id={a} label={name(a)} selected={selected === a} onClick={pick} />
                    <span className="shrink-0 text-xs text-faint">vs</span>
                    {b ? (
                      <SlotButton id={b} label={name(b)} selected={selected === b} onClick={pick} />
                    ) : (
                      <span className="flex-1 rounded-lg border border-dashed border-line-strong px-3 py-2 text-sm text-faint">Bye</span>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </section>
      </div>

      {editing && (
        <TeamDialog
          team={editing}
          teams={state.teams}
          onClose={() => setEditing(null)}
          onSave={(f) => {
            update(updateTeam, editing.id, f);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function SlotButton({ id, label, selected, onClick }) {
  return (
    <button
      type="button"
      onClick={() => onClick(id)}
      className={`min-w-0 flex-1 truncate rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
        selected ? 'border-accent bg-accent-soft font-medium text-accent' : 'border-line hover:border-line-strong hover:bg-sunken'
      }`}
    >
      {label}
    </button>
  );
}

// ---------- During the tournament ----------

function LiveBracket() {
  const { state, update } = useStore();
  const { confirm, toast } = useFeedback();
  const [view, setView] = useState('bracket');
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(null);
  const name = (id) => teamById(state, id)?.name ?? 'TBD';

  const backToSetup = async () => {
    const ok = await confirm({
      title: 'Reset the bracket?',
      body: (
        <>
          <p>All match results and finals scores will be erased and you'll return to team registration.</p>
          <p>Teams and the scripture bank are kept.</p>
        </>
      ),
      confirmLabel: 'Reset bracket',
      tone: 'danger',
    });
    if (!ok) return;
    update(resetBracket);
    toast('Bracket reset. Teams are back in registration.');
  };

  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeader
        title="Tournament Bracket"
        description="Click a match to open it in the arena or correct its result."
        actions={
          <>
            <Segmented
              value={view}
              onChange={setView}
              options={[
                { value: 'bracket', label: 'Bracket' },
                { value: 'teams', label: 'Teams' },
              ]}
            />
            <button className="btn btn-danger" onClick={backToSetup}>
              <Undo2 size={16} /> Reset bracket
            </button>
          </>
        }
      />

      {view === 'bracket' ? (
        <>
          <BracketView bracket={state.bracket} teamName={name} currentMatchId={state.arena.matchId} onSelect={(m) => setSelected(m.id)} />
          <Legend />
        </>
      ) : (
        <section className="panel">
          <ul className="divide-y divide-line">
            {state.teams.map((t) => {
              const status = teamStatus(state.bracket, t.id);
              return (
                <li key={t.id} className="flex items-center gap-4 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <div className={`truncate text-sm font-medium ${status === 'eliminated' ? 'text-faint' : ''}`}>{t.name}</div>
                    <div className="truncate text-xs text-muted">
                      {t.p1} &amp; {t.p2}
                    </div>
                  </div>
                  <span
                    className={`text-xs font-medium ${
                      status === 'champion' ? 'text-gold' : status === 'eliminated' ? 'text-faint' : 'text-pine'
                    }`}
                  >
                    {status === 'champion' ? 'Champion' : status === 'eliminated' ? 'Eliminated' : 'Still in'}
                  </span>
                  <button className="btn btn-ghost btn-icon" aria-label="Edit team" onClick={() => setEditing(t)}>
                    <Pencil size={15} />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {selected && <MatchDialog matchId={selected} onClose={() => setSelected(null)} />}
      {editing && (
        <TeamDialog
          team={editing}
          teams={state.teams}
          onClose={() => setEditing(null)}
          onSave={(f) => {
            update(updateTeam, editing.id, f);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function Legend() {
  const items = [
    [<span className="block h-3 w-5 rounded-sm border border-pine/40 bg-pine-soft" />, 'Winner'],
    [<span className="text-xs text-faint line-through">Team</span>, 'Eliminated'],
    [<span className="block h-3 w-5 rounded-sm border border-line-strong" />, 'Upcoming'],
    [<span className="block h-3 w-5 rounded-sm border-2 border-accent" />, 'In the arena'],
  ];
  return (
    <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted">
      {items.map(([swatch, label]) => (
        <span key={label} className="flex items-center gap-2">
          {swatch}
          {label}
        </span>
      ))}
    </div>
  );
}
