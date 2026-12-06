import { Lock, MonitorPlay, MonitorX } from 'lucide-react';
import { useStore } from '../store.jsx';
import { finalsReached, setScreen } from '../lib/game.js';
import { PageHeader } from '../components/ui.jsx';
import { Reveal } from '../components/festive.jsx';
import { FINAL_STEPS, ROLE_NOTE, RoleCards, SEMIFINAL_NOTE, STANDARD_STEPS, StepList } from '../components/Rules.jsx';

export default function Mechanics() {
  const { state, update } = useStore();
  const { settings } = state;
  const screen = state.arena.screen;
  const finalsOpen = finalsReached(state);
  const bestOf = settings.finalsTarget * 2 - 1;

  const ShowButton = ({ id, locked }) =>
    screen === id ? (
      <button className="btn btn-sm" onClick={() => update(setScreen, null)}>
        <MonitorX size={14} /> Hide from projector
      </button>
    ) : (
      <button className="btn btn-sm" disabled={locked} onClick={() => update(setScreen, id)}>
        {locked ? <Lock size={14} /> : <MonitorPlay size={14} />} Show on projector
      </button>
    );

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Game Mechanics" description="How Blind Faith is played. Show the rules on the projector before the first match." />

      <Reveal as="section" className="panel p-6 sm:p-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-semibold">The two roles</h2>
          <ShowButton id="rules" />
        </div>
        <RoleCards />
        <p className="mt-4 text-sm text-muted">{ROLE_NOTE}</p>

        <h3 className="mt-8 mb-3 font-display text-lg font-semibold text-gold">Elimination rounds</h3>
        <StepList steps={STANDARD_STEPS} />
        <p className="mt-3 text-sm text-muted">Single round. The losing team is eliminated.</p>

        <h3 className="mt-8 mb-2 font-display text-lg font-semibold text-gold">Semifinals</h3>
        <p className="text-sm">{SEMIFINAL_NOTE}</p>
      </Reveal>

      <Reveal as="section" className="panel mt-6 p-6 sm:p-8">
        <div className="mb-1 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-semibold">Finals: the Reverse Bible Challenge</h2>
          <ShowButton id="rules-final" locked={!finalsOpen} />
        </div>
        <p className="mb-5 text-sm text-muted">
          {finalsOpen
            ? 'The finalists are set, so these rules can now be shown on the projector.'
            : 'Kept off the projector until both finalists are known, so the twist stays a surprise.'}
        </p>
        <StepList steps={FINAL_STEPS} />
        <p className="mt-3 text-sm">
          Best of {bestOf}: the first team to {settings.finalsTarget} point{settings.finalsTarget > 1 ? 's' : ''} is the champion.
        </p>
      </Reveal>

      <Reveal as="section" className="panel mt-6 p-6 sm:p-8">
        <h2 className="mb-3 font-display text-2xl font-semibold">Host notes</h2>
        <ul className="space-y-2 text-sm text-muted">
          <li>Draw a scripture privately, then press Start. That reveals it on the projector and starts the clock together.</li>
          <li>The timer never picks a winner. When time runs out, reveal a hint (adds {settings.hintSeconds}s), add time, or start a new round with a fresh scripture.</li>
          <li>Every result asks for confirmation. A wrong result can be corrected later from the bracket; later results that depended on it are cleared.</li>
          <li>In the finals the projector shows the verse text only. Use Reveal reference when you want the audience to see the answer.</li>
          <li>Press Space in the Game Arena to start or pause the timer.</li>
        </ul>
      </Reveal>
    </div>
  );
}
