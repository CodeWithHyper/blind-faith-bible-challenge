import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { formatReference } from '../lib/books.js';
import { DIFFICULTIES, SCRIPTURE_STAGES, labelOf, matchesSearch, sortScriptures } from '../lib/scriptures.js';
import { Modal } from './ui.jsx';

/** Manual scripture selection. Used scriptures can be chosen here (manual override). */
export default function ScripturePicker({ scriptures, stage, currentId, onPick, onClose }) {
  const [query, setQuery] = useState('');
  const [stageFilter, setStageFilter] = useState(stage ?? 'all');
  const [showUsed, setShowUsed] = useState(false);

  const list = useMemo(
    () =>
      sortScriptures(scriptures).filter(
        (s) =>
          matchesSearch(s, query) &&
          (stageFilter === 'all' || s.stage === stageFilter || s.stage === 'any') &&
          (showUsed || !s.used),
      ),
    [scriptures, query, stageFilter, showUsed],
  );

  return (
    <Modal open onClose={onClose} title="Choose a scripture" width="max-w-2xl">
      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-48 flex-1">
          <Search size={15} className="absolute top-1/2 left-3 -translate-y-1/2 text-faint" />
          <input className="input pl-9" placeholder="Search reference or text" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <select className="input w-auto" value={stageFilter} onChange={(e) => setStageFilter(e.target.value)}>
          <option value="all">All stages</option>
          {SCRIPTURE_STAGES.filter((s) => s.value !== 'any').map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" checked={showUsed} onChange={(e) => setShowUsed(e.target.checked)} className="accent-[var(--accent)]" />
          Include used
        </label>
      </div>

      {list.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted">
          No scriptures match. {!showUsed && 'Try including used ones, or '}add more in the Scripture Bank.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-line overflow-hidden rounded-xl border border-line">
          {list.map((s) => (
            <li key={s.id}>
              <button
                className="flex w-full items-start gap-4 px-4 py-3 text-left hover:bg-sunken disabled:opacity-50"
                disabled={s.id === currentId}
                onClick={() => onPick(s)}
              >
                <div className="w-36 shrink-0">
                  <div className="font-display text-base font-medium">{formatReference(s)}</div>
                  <div className="mt-0.5 text-xs text-muted">
                    {labelOf(DIFFICULTIES, s.difficulty)} · {labelOf(SCRIPTURE_STAGES, s.stage)}
                  </div>
                </div>
                <div className="min-w-0 flex-1 text-sm text-muted">
                  <p className="line-clamp-2">{s.text || <span className="text-faint">No verse text entered</span>}</p>
                </div>
                <div className="shrink-0 text-xs">
                  {s.id === currentId ? <span className="text-accent">Current</span> : s.used ? <span className="text-amber">Used</span> : null}
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
