import { useMemo, useState } from 'react';
import { BookOpen, Check, Dices, Download, History, Pencil, Plus, Search, Trash2, TriangleAlert, Upload, ArrowRight } from 'lucide-react';
import { useStore } from '../store.jsx';
import { navigate } from '../hooks.js';
import {
  addScripture,
  arenaScripture,
  arenaStage,
  assignScripture,
  deleteScripture,
  replaceScriptures,
  resetUsedScriptures,
  setUsed,
  updateScripture,
} from '../lib/game.js';
import { formatReference } from '../lib/books.js';
import {
  DIFFICULTIES,
  SCRIPTURE_STAGES,
  exportScriptures,
  labelOf,
  matchesSearch,
  mergeImport,
  sortScriptures,
} from '../lib/scriptures.js';
import { NIV_NOTICE, createDefaultScriptures } from '../lib/defaultScriptures.js';
import { EmptyState, Modal, PageHeader, downloadText, pickJsonFile, useFeedback } from '../components/ui.jsx';
import ScriptureForm from '../components/ScriptureForm.jsx';
import { GiftReveal, GiftTag } from '../components/festive.jsx';

export default function ScriptureBank() {
  const { state, update } = useStore();
  const { confirm, toast } = useFeedback();
  const [query, setQuery] = useState('');
  const [difficulty, setDifficulty] = useState('all');
  const [stage, setStage] = useState('all');
  const [status, setStatus] = useState('all');
  const [editing, setEditing] = useState(null); // scripture, or {} for new
  const [randomPick, setRandomPick] = useState(null);

  const { scriptures } = state;
  const arenaReady = Boolean(state.arena.matchId) && !['matchResult', 'roundResult', 'champion'].includes(state.arena.phase);
  const current = arenaScripture(state);

  const list = useMemo(
    () =>
      sortScriptures(scriptures).filter(
        (s) =>
          matchesSearch(s, query) &&
          (difficulty === 'all' || s.difficulty === difficulty) &&
          (stage === 'all' || s.stage === stage) &&
          (status === 'all' ||
            (status === 'unused' && !s.used) ||
            (status === 'used' && s.used) ||
            (status === 'unverified' && !s.verified)),
      ),
    [scriptures, query, difficulty, stage, status],
  );

  const usedCount = scriptures.filter((s) => s.used).length;
  const unverified = scriptures.filter((s) => !s.verified).length;

  const save = (value) => {
    if (editing?.id) update(updateScripture, value);
    else update(addScripture, value);
    toast(`${formatReference(value)} saved.`);
    setEditing(null);
  };

  const remove = async (s) => {
    const ok = await confirm({
      title: `Delete ${formatReference(s)}?`,
      body: <p>{s.id === current?.id ? 'It is the current scripture in the arena and will be removed from the round. ' : ''}This can't be undone.</p>,
      confirmLabel: 'Delete',
      tone: 'danger',
    });
    if (ok) update(deleteScripture, s.id);
  };

  const resetHistory = async () => {
    const ok = await confirm({
      title: 'Reset used scripture history?',
      body: <p>All {usedCount} used scriptures become available for random selection again.</p>,
      confirmLabel: 'Reset history',
      tone: 'danger',
    });
    if (!ok) return;
    update(resetUsedScriptures);
    toast('Scripture history reset.');
  };

  const doImport = async () => {
    try {
      const data = await pickJsonFile();
      const result = mergeImport(scriptures, data);
      update(replaceScriptures, result.list);
      const parts = [`Imported ${result.added} scripture${result.added === 1 ? '' : 's'}`];
      if (result.duplicates) parts.push(`${result.duplicates} duplicate${result.duplicates === 1 ? '' : 's'} skipped`);
      if (result.invalid.length) parts.push(`${result.invalid.length} invalid row${result.invalid.length === 1 ? '' : 's'} skipped`);
      toast(parts.join(', ') + '.', result.added ? 'info' : 'error');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const restoreDefaults = async () => {
    const result = mergeImport(scriptures, createDefaultScriptures());
    if (!result.added) return toast('All default scriptures are already in the bank.');
    update(replaceScriptures, result.list);
    toast(`Restored ${result.added} default scripture${result.added === 1 ? '' : 's'}.`);
  };

  const pickRandom = () => {
    const pool = list.filter((s) => !s.used);
    if (!pool.length) return toast('No unused scriptures match the current filters.', 'error');
    setRandomPick(pool[Math.floor(Math.random() * pool.length)]);
  };

  const useInArena = async (s) => {
    if (state.arena.live) {
      const ok = await confirm({
        title: 'Replace the scripture in the arena?',
        body: <p>The round in progress gets {formatReference(s)} instead. The timer resets and the verse stays hidden until you press Start.</p>,
        confirmLabel: 'Replace scripture',
      });
      if (!ok) return;
    }
    update(assignScripture, s.id);
    setRandomPick(null);
    navigate('arena');
  };

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Scripture Bank"
        description={`${scriptures.length} scriptures · ${usedCount} used · ${unverified} not yet verified`}
        actions={
          <>
            <button className="btn" onClick={pickRandom}>
              <Dices size={16} /> Random pick
            </button>
            <button className="btn btn-primary" onClick={() => setEditing({})}>
              <Plus size={16} /> Add scripture
            </button>
          </>
        }
      />

      {unverified > 0 && (
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-amber/30 bg-amber-soft px-4 py-3 text-sm">
          <TriangleAlert size={16} className="mt-0.5 shrink-0 text-amber" />
          <p>
            The built-in verses are King James Version text. Before the event, check each one against the Bibles the teams will use, correct the wording
            if needed, and tick <span className="font-medium">Wording verified</span>.
          </p>
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-56 flex-1">
          <Search size={15} className="absolute top-1/2 left-3 -translate-y-1/2 text-faint" />
          <input className="input pl-9" placeholder="Search reference or verse text" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <Filter value={difficulty} onChange={setDifficulty} all="All difficulties" options={DIFFICULTIES} />
        <Filter value={stage} onChange={setStage} all="All stages" options={SCRIPTURE_STAGES} />
        <Filter
          value={status}
          onChange={setStatus}
          all="Any status"
          options={[
            { value: 'unused', label: 'Unused' },
            { value: 'used', label: 'Used' },
            { value: 'unverified', label: 'Not verified' },
          ]}
        />
      </div>

      <section className="panel">
        {list.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title={scriptures.length ? 'Nothing matches these filters' : 'The scripture bank is empty'}
            action={
              !scriptures.length && (
                <button className="btn" onClick={restoreDefaults}>
                  Restore default scriptures
                </button>
              )
            }
          >
            {scriptures.length ? 'Try a different search or clear the filters.' : 'Add scriptures, import a JSON file, or restore the defaults.'}
          </EmptyState>
        ) : (
          <ul className="divide-y divide-line">
            {list.map((s) => (
              <li key={s.id} className="grid gap-3 px-5 py-4 md:grid-cols-[11rem_minmax(0,1fr)_auto] md:items-start">
                <div>
                  <div className="font-display text-lg font-medium">{formatReference(s)}</div>
                  <div className="mt-0.5 text-xs text-muted">
                    {s.translation} · {labelOf(DIFFICULTIES, s.difficulty)} · {labelOf(SCRIPTURE_STAGES, s.stage)}
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-x-3 text-xs">
                    {s.id === current?.id && <span className="font-medium text-accent">In the arena</span>}
                    {s.used ? <span className="text-amber">Used</span> : <span className="text-muted">Unused</span>}
                    {s.verified ? (
                      <span className="flex items-center gap-1 text-pine">
                        <Check size={12} /> Verified
                      </span>
                    ) : (
                      <span className="text-faint">Not verified</span>
                    )}
                  </div>
                </div>
                <p className="font-serif-verse text-[15px] leading-relaxed text-ink/85">
                  {s.text || <span className="font-sans text-sm text-berry">No verse text yet</span>}
                </p>
                <div className="flex flex-wrap items-center gap-1 md:justify-end">
                  {arenaReady && s.id !== current?.id && (
                    <button className="btn btn-sm" onClick={() => useInArena(s)} title="Use this scripture in the current round">
                      Use <ArrowRight size={13} />
                    </button>
                  )}
                  <button className="btn btn-ghost btn-sm" onClick={() => update(setUsed, s.id, !s.used)}>
                    {s.used ? 'Mark unused' : 'Mark used'}
                  </button>
                  {!s.verified && (
                    <button className="btn btn-ghost btn-icon" aria-label="Mark verified" title="Mark wording verified" onClick={() => update(updateScripture, { id: s.id, verified: true })}>
                      <Check size={15} />
                    </button>
                  )}
                  <button className="btn btn-ghost btn-icon" aria-label="Edit" onClick={() => setEditing(s)}>
                    <Pencil size={15} />
                  </button>
                  <button className="btn btn-ghost btn-icon text-berry" aria-label="Delete" onClick={() => remove(s)}>
                    <Trash2 size={15} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-5 flex flex-wrap gap-2">
        <button className="btn" onClick={doImport}>
          <Upload size={16} /> Import JSON
        </button>
        <button className="btn" onClick={() => downloadText('blind-faith-scriptures.json', exportScriptures(scriptures))}>
          <Download size={16} /> Export JSON
        </button>
        <button className="btn" onClick={restoreDefaults}>
          Restore defaults
        </button>
        <button className="btn btn-danger ml-auto" onClick={resetHistory} disabled={!usedCount}>
          <History size={16} /> Reset used history
        </button>
      </div>

      {editing && <ScriptureForm scripture={editing.id ? editing : null} scriptures={scriptures} onSave={save} onClose={() => setEditing(null)} />}

      {randomPick && (
        <Modal
          open
          onClose={() => setRandomPick(null)}
          title="Random pick"
          footer={
            <>
              <button className="btn" onClick={pickRandom}>
                <Dices size={16} /> Pick another
              </button>
              {arenaReady && (
                <button className="btn btn-primary" onClick={() => useInArena(randomPick)}>
                  Use in arena <ArrowRight size={16} />
                </button>
              )}
            </>
          }
        >
          <GiftReveal key={randomPick.id} size="7rem" className="justify-items-start py-2">
            <GiftTag className="font-display text-3xl font-semibold">{formatReference(randomPick)}</GiftTag>
          </GiftReveal>
          <div className="mt-1 text-sm text-muted">
            {randomPick.translation} · {labelOf(DIFFICULTIES, randomPick.difficulty)} · {labelOf(SCRIPTURE_STAGES, randomPick.stage)}
          </div>
          <p className="font-serif-verse mt-4 text-lg leading-relaxed">{randomPick.text}</p>
          {!arenaReady && <p className="mt-4 text-xs text-muted">Load a match in the Game Arena to use this scripture in a round.</p>}
          {arenaReady && arenaStage(state) && randomPick.stage !== 'any' && randomPick.stage !== arenaStage(state) && (
            <p className="mt-4 text-xs text-amber">This scripture is assigned to a different stage than the match in the arena.</p>
          )}
        </Modal>
      )}
      {scriptures.some((s) => s.translation === 'NIV') && <p className="mt-8 max-w-3xl text-xs leading-relaxed text-faint">{NIV_NOTICE}</p>}
    </div>
  );
}

function Filter({ value, onChange, all, options }) {
  return (
    <select className="input w-auto" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="all">{all}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
