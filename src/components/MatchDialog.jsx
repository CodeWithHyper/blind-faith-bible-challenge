import { ArrowRight, RotateCcw } from 'lucide-react';
import { useStore } from '../store.jsx';
import { navigate } from '../hooks.js';
import { correctResult, loadMatch, teamById } from '../lib/game.js';
import { downstreamResults, getMatch, isPlayable, matchNumbers, matchStage, roundLabel } from '../lib/tournament.js';
import { formatReference } from '../lib/books.js';
import { Modal, useFeedback } from './ui.jsx';

/** Match details from the bracket: open it in the arena or correct its result. */
export default function MatchDialog({ matchId, onClose }) {
  const { state, update } = useStore();
  const { confirm, toast } = useFeedback();
  const bracket = state.bracket;
  const m = getMatch(bracket, matchId);
  if (!m) return null;

  const name = (id) => teamById(state, id)?.name ?? 'TBD';
  const stage = matchStage(bracket, m);
  const number = matchNumbers(bracket)[m.id];
  const affected = downstreamResults(bracket, m.id);
  const inArena = state.arena.matchId === m.id;

  const consequences = (
    <>
      {affected.length > 0 && (
        <p className="text-berry">
          This also clears {affected.length} later result{affected.length > 1 ? 's' : ''} that depended on this match (
          {affected.map((x) => `Match ${matchNumbers(bracket)[x.id]}`).join(', ')}).
        </p>
      )}
    </>
  );

  const changeWinner = async (teamId) => {
    const ok = await confirm({
      title: `Record ${name(teamId)} as the winner?`,
      body: (
        <>
          <p>
            Match {number} will be changed so that {name(teamId)} advances instead of {name(m.winner)}.
          </p>
          {stage === 'final' && <p>The finals points will be swapped between the two teams.</p>}
          {consequences}
        </>
      ),
      confirmLabel: 'Change result',
      tone: 'danger',
    });
    if (!ok) return;
    update(correctResult, m.id, teamId);
    toast(`Result corrected: ${name(teamId)} wins Match ${number}.`);
    onClose();
  };

  const reopen = async () => {
    const ok = await confirm({
      title: `Reopen Match ${number}?`,
      body: (
        <>
          <p>The recorded result{stage === 'final' ? ' and finals points' : ''} will be cleared so the match can be played again.</p>
          {consequences}
        </>
      ),
      confirmLabel: 'Reopen match',
      tone: 'danger',
    });
    if (!ok) return;
    update(correctResult, m.id, null);
    toast(`Match ${number} reopened.`);
    onClose();
  };

  const openInArena = () => {
    if (!inArena) update(loadMatch, m.id);
    navigate('arena');
  };

  const status = m.winner ? 'Complete' : isPlayable(m) ? (inArena ? 'In the arena' : 'Ready to play') : 'Waiting for earlier results';

  return (
    <Modal
      open
      onClose={onClose}
      title={`Match ${number} · ${roundLabel(bracket.rounds, m.round)}`}
      footer={
        <>
          <button className="btn" onClick={onClose}>
            Close
          </button>
          {isPlayable(m) && (
            <button className="btn btn-primary" onClick={openInArena}>
              {inArena ? 'Go to arena' : 'Load in arena'} <ArrowRight size={16} />
            </button>
          )}
        </>
      }
    >
      <div className="text-sm text-muted">{status}</div>
      <div className="mt-3 divide-y divide-line overflow-hidden rounded-xl border border-line">
        {['a', 'b'].map((slot) => {
          const id = m[slot];
          const won = m.winner && m.winner === id;
          return (
            <div key={slot} className={`flex items-center justify-between px-4 py-3 ${won ? 'bg-pine-soft' : ''}`}>
              <div className="min-w-0">
                <div className={`truncate font-medium ${m.winner && !won ? 'text-faint' : ''}`}>{name(id)}</div>
                {id && (
                  <div className="truncate text-xs text-muted">
                    {teamById(state, id)?.p1} &amp; {teamById(state, id)?.p2}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-3">
                {stage === 'final' && <span className="font-display tabular text-xl font-medium">{m.scores[slot]}</span>}
                {won && <span className="text-xs font-medium text-pine">Winner</span>}
              </div>
            </div>
          );
        })}
      </div>

      {m.history?.length > 0 && (
        <div className="mt-4">
          <div className="label">Rounds played</div>
          <ul className="space-y-1 text-sm">
            {m.history.map((h, i) => {
              const s = state.scriptures.find((x) => x.id === h.scriptureId);
              return (
                <li key={i} className="flex justify-between gap-3">
                  <span className="text-muted">
                    Round {h.round}
                    {s ? ` · ${formatReference(s)}` : ''}
                  </span>
                  <span className="font-medium">{name(h.winner)}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {m.winner && !m.bye && (
        <div className="mt-5 border-t border-line pt-4">
          <div className="label">Correct this result</div>
          <p className="mb-3 text-xs text-muted">Use this if the wrong team was recorded. You'll be asked to confirm.</p>
          <div className="flex flex-wrap gap-2">
            {[m.a, m.b]
              .filter((id) => id && id !== m.winner)
              .map((id) => (
                <button key={id} className="btn btn-sm" onClick={() => changeWinner(id)}>
                  Award to {name(id)}
                </button>
              ))}
            <button className="btn btn-sm btn-danger" onClick={reopen}>
              <RotateCcw size={14} /> Reopen match
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
