import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowRightLeft,
  BookOpen,
  Crown,
  Dices,
  Eye,
  EyeOff,
  Lightbulb,
  ListChecks,
  Minus,
  MonitorPlay,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  SkipForward,
  Timer as TimerIcon,
  TriangleAlert,
  Trophy,
} from 'lucide-react';
import { useStore } from '../store.jsx';
import { navigate, useNow } from '../hooks.js';
import {
  adjustScore,
  arenaMatch,
  arenaScripture,
  arenaStage,
  assignScripture,
  declareWinner,
  loadMatch,
  loadNextMatch,
  nextRound,
  rolesOf,
  setReferenceShown,
  setScreen,
  switchRoles,
  teamById,
  timerAdd,
  timerPause,
  timerReset,
  timerStart,
  revealHint,
} from '../lib/game.js';
import { matchNumbers, nextMatchOf, nextPlayableMatch, playableMatches, roundLabel } from '../lib/tournament.js';
import { hasStarted, isExpired, remainingMs } from '../lib/timer.js';
import { formatReference, generateHint } from '../lib/books.js';
import { DIFFICULTIES, labelOf, pickRandomScripture } from '../lib/scriptures.js';
import { presentationScreen, SCREEN_LABELS } from '../lib/screens.js';
import { sounds, unlockAudio } from '../lib/sound.js';
import { EmptyState, PageHeader, useFeedback } from '../components/ui.jsx';
import { Clock, RoleLines, openPresentation, stageTitle, timerToneLabel } from '../components/common.jsx';
import ScripturePicker from '../components/ScripturePicker.jsx';
import { GiftTag, Star } from '../components/festive.jsx';
import MatchDialog from '../components/MatchDialog.jsx';

export default function Arena() {
  const { state } = useStore();
  const match = arenaMatch(state);

  if (!state.bracket) {
    return (
      <div className="mx-auto max-w-6xl">
        <PageHeader title="Game Arena" />
        <div className="panel">
          <EmptyState
            icon={Trophy}
            title="No bracket yet"
            action={
              <button className="btn btn-primary" onClick={() => navigate('bracket')}>
                Register teams <ArrowRight size={16} />
              </button>
            }
          >
            Register the teams and generate the bracket before running matches.
          </EmptyState>
        </div>
      </div>
    );
  }

  if (!match) return <NoMatch />;
  return <LiveArena key={match.id} />;
}

function NoMatch() {
  const { state, update } = useStore();
  const pending = playableMatches(state.bracket);
  const numbers = matchNumbers(state.bracket);
  const champion = teamById(state, state.bracket.championId);
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Game Arena" />
      <ScreenStrip />
      <div className="panel">
        {champion ? (
          <EmptyState icon={Crown} title={`${champion.name} are the champions`}>
            Every match has been played. The presentation window is showing the champion.
          </EmptyState>
        ) : pending.length ? (
          <EmptyState
            icon={TimerIcon}
            title="No match loaded"
            action={
              <button className="btn btn-primary btn-lg" onClick={() => update(loadNextMatch)}>
                <Play size={18} /> Load next match
              </button>
            }
          >
            Next up: Match {numbers[pending[0].id]}, {teamById(state, pending[0].a)?.name} vs {teamById(state, pending[0].b)?.name}.
          </EmptyState>
        ) : (
          <EmptyState icon={TimerIcon} title="No matches ready">
            Matches become playable once both teams are known.
          </EmptyState>
        )}
      </div>
    </div>
  );
}

function LiveArena() {
  const { state, update } = useStore();
  const { confirm, toast } = useFeedback();
  const [picker, setPicker] = useState(false);
  const [correcting, setCorrecting] = useState(false);
  const match = arenaMatch(state);
  const stage = arenaStage(state);
  const isFinal = stage === 'final';
  const scripture = arenaScripture(state);
  const { arena, bracket, settings } = state;
  const teamA = teamById(state, match.a);
  const teamB = teamById(state, match.b);
  const number = matchNumbers(bracket)[match.id];
  const done = Boolean(match.winner);
  const resultPhase = ['matchResult', 'roundResult', 'champion'].includes(arena.phase);

  // ----- scripture -----
  const draw = (excludeId) => {
    const allowed = settings.stageDifficulty[stage] ?? [];
    const { scripture: s, relaxed } = pickRandomScripture(state.scriptures, stage, allowed, excludeId);
    if (!s) {
      toast(`No unused ${stageTitle[stage].toLowerCase()} scriptures left. Choose one manually or reset the scripture history.`, 'error');
      setPicker(true);
      return;
    }
    if (relaxed) toast('No unused scriptures at the configured difficulty, so one was drawn from another difficulty.');
    update(assignScripture, s.id);
  };

  const confirmReplace = async () => {
    if (!scripture) return true;
    if (!arena.live && !hasStarted(state.timer)) return true;
    return confirm({
      title: 'Replace the scripture?',
      body: <p>The timer resets and the new scripture stays hidden on the projector until you press Start.</p>,
      confirmLabel: 'Replace scripture',
    });
  };

  const replaceRandom = async () => {
    if (await confirmReplace()) draw(scripture?.id);
  };

  const pickManual = async (s) => {
    setPicker(false);
    if (!(await confirmReplace())) return;
    update(assignScripture, s.id);
    if (s.used) toast(`${formatReference(s)} had already been used; selected manually.`);
  };

  // ----- results -----
  const declare = async (team) => {
    const other = team.id === teamA.id ? teamB : teamA;
    let title;
    let body;
    if (isFinal) {
      const slot = team.id === match.a ? 'a' : 'b';
      const scores = { ...match.scores, [slot]: match.scores[slot] + 1 };
      const wins = scores[slot] >= settings.finalsTarget;
      title = `Award round ${arena.round} to ${team.name}?`;
      body = (
        <>
          <p>
            The score becomes {teamA.name} {scores.a} – {scores.b} {teamB.name}.
          </p>
          {wins && <p className="font-medium text-ink">This wins the tournament for {team.name}.</p>}
        </>
      );
    } else {
      const next = nextMatchOf(bracket, match);
      title = `${team.name} win Match ${number}?`;
      body = (
        <p>
          {team.name} advance{next ? ` to the ${roundLabel(bracket.rounds, next.round)}` : ''} and {other.name} are eliminated. You can correct this
          later from the bracket if needed.
        </p>
      );
    }
    const ok = await confirm({ title, body, confirmLabel: isFinal ? 'Award round' : 'Confirm winner' });
    if (!ok) return;
    update(declareWinner, team.id);
    if (settings.sound) sounds.win();
  };

  const goNextRound = async () => {
    if (arena.phase === 'live' && !isExpired(state.timer)) {
      const ok = await confirm({
        title: 'Start a new round?',
        body: <p>The current round hasn't been decided. Use this when no team found the verse; a new scripture will be drawn for the next round.</p>,
        confirmLabel: 'New round',
      });
      if (!ok) return;
    }
    update(nextRound);
  };

  const goNextMatch = async () => {
    const next = nextPlayableMatch(bracket, match.id);
    if (!next) return;
    if (!done) {
      const ok = await confirm({
        title: 'Leave this match unfinished?',
        body: <p>No winner has been recorded for Match {number}. It stays pending in the bracket and can be loaded again later.</p>,
        confirmLabel: 'Go to next match',
      });
      if (!ok) return;
    }
    update(loadMatch, next.id);
  };

  const hasNextMatch = Boolean(nextPlayableMatch(bracket, match.id));

  return (
    <div className="mx-auto max-w-[1400px]">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-sm text-muted">
            {roundLabel(bracket.rounds, match.round)} · Match {number}
          </div>
          <h1 className="mt-1 font-display text-4xl font-semibold tracking-tight">
            Round {arena.round}
            {isFinal && <span className="ml-3 text-base font-normal text-muted">Reverse challenge · first to {settings.finalsTarget}</span>}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn" onClick={openPresentation}>
            <MonitorPlay size={16} /> Presentation
          </button>
        </div>
      </div>

      <ScreenStrip />

      {resultPhase && <ResultBanner onCorrect={() => setCorrecting(true)} />}

      <div className="grid gap-6 xl:grid-cols-2">
        <TimerPanel disabled={resultPhase} needsScripture={!scripture} />
        <ScripturePanel
          scripture={scripture}
          isFinal={isFinal}
          disabled={resultPhase}
          onDraw={() => draw()}
          onReplace={replaceRandom}
          onChoose={() => setPicker(true)}
        />
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {[teamA, teamB].map((team, i) => (
          <TeamPanel
            key={team.id}
            team={team}
            slot={i === 0 ? 'a' : 'b'}
            isFinal={isFinal}
            canDeclare={!done && arena.phase !== 'roundResult'}
            onDeclare={() => declare(team)}
          />
        ))}
      </div>

      <div className="glass mt-6 flex flex-wrap items-center gap-2 rounded-full p-2 max-md:rounded-3xl">
        <button className="btn" onClick={goNextRound} disabled={done}>
          <RotateCcw size={16} /> Next round
        </button>
        <button className="btn" onClick={() => update(switchRoles, [match.a, match.b])}>
          <ArrowRightLeft size={16} /> Switch player roles
        </button>
        <span className="hidden text-xs text-faint lg:inline">Space starts or pauses the timer</span>
        <div className="ml-auto flex gap-2">
          {state.arena.screen && (
            <button className="btn" onClick={() => update(setScreen, null)}>
              <EyeOff size={16} /> Hide rules
            </button>
          )}
          <button className={`btn ${done && hasNextMatch ? 'btn-primary' : ''}`} onClick={goNextMatch} disabled={!hasNextMatch}>
            Next match <SkipForward size={16} />
          </button>
        </div>
      </div>

      {picker && (
        <ScripturePicker
          scriptures={state.scriptures}
          stage={stage}
          currentId={scripture?.id}
          onPick={pickManual}
          onClose={() => setPicker(false)}
        />
      )}
      {correcting && <MatchDialog matchId={match.id} onClose={() => setCorrecting(false)} />}
    </div>
  );
}

/** Tells the host what the projector is showing right now. */
function ScreenStrip() {
  const { state, update } = useStore();
  const now = useNow(state.timer.running, 500);
  const screen = presentationScreen(state, now);
  return (
    <div className="glass mb-6 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-full px-5 py-3 text-sm max-sm:rounded-2xl">
      <MonitorPlay size={18} className="text-gold" />
      <span className="text-muted">Projector is showing</span>
      <span className="font-medium">{SCREEN_LABELS[screen]}</span>
      {state.arena.screen && (
        <button className="ml-auto text-sm text-accent hover:underline" onClick={() => update(setScreen, null)}>
          Return to game screen
        </button>
      )}
    </div>
  );
}

function ResultBanner({ onCorrect }) {
  const { state, update } = useStore();
  const match = arenaMatch(state);
  const { arena, bracket } = state;
  const winner = teamById(state, arena.lastWinner);
  const teamA = teamById(state, match.a);
  const teamB = teamById(state, match.b);
  const next = nextMatchOf(bracket, match);

  let title;
  let detail;
  if (arena.phase === 'champion') {
    title = `${winner?.name} win the tournament`;
    detail = `Final score ${teamA.name} ${match.scores.a} – ${match.scores.b} ${teamB.name}`;
  } else if (arena.phase === 'roundResult') {
    title = `Round ${arena.round} to ${winner?.name}`;
    detail = `${teamA.name} ${match.scores.a} – ${match.scores.b} ${teamB.name}. Players switch roles for the next round.`;
  } else {
    title = `${winner?.name} advance`;
    detail = next ? `On to the ${roundLabel(bracket.rounds, next.round)}.` : '';
  }

  return (
    <div className={`rise-in mb-6 flex flex-wrap items-center gap-4 rounded-3xl border px-6 py-5 ${arena.phase === 'champion' ? 'border-gold/30 bg-gold-soft' : 'border-pine/25 bg-pine-soft'}`}>
      {arena.phase === 'champion' ? <Star className="h-8 w-8 shrink-0" /> : <Trophy size={22} strokeWidth={1.75} className="shrink-0 text-pine" />}
      <div className="min-w-0 flex-1">
        <div className="font-display text-2xl font-semibold">{title}</div>
        {detail && <div className="text-sm text-muted">{detail}</div>}
      </div>
      <div className="flex flex-wrap gap-2">
        {arena.phase === 'roundResult' ? (
          <button className="btn btn-primary" onClick={() => update(nextRound)}>
            Next round <ArrowRight size={16} />
          </button>
        ) : (
          <button className="btn" onClick={onCorrect}>
            Correct result
          </button>
        )}
      </div>
    </div>
  );
}

function TimerPanel({ disabled, needsScripture }) {
  const { state, update } = useStore();
  const { timer } = state;
  const now = useNow(timer.running, 100);
  const ms = remainingMs(timer, now);
  const expired = isExpired(timer, now);
  const started = hasStarted(timer);
  const label = timerToneLabel(ms, expired);
  const progress = timer.durationMs ? Math.min(1, ms / timer.durationMs) : 0;
  const blockStart = disabled || (needsScripture && !timer.running);

  const toggle = () => {
    unlockAudio();
    if (timer.running) update(timerPause);
    else if (!blockStart && ms > 0) update(timerStart);
  };

  // Space bar starts / pauses, unless typing or a button has focus.
  useEffect(() => {
    const onKey = (e) => {
      if (e.code !== 'Space') return;
      const tag = e.target?.tagName;
      if (['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(tag) || e.target?.isContentEditable) return;
      if (document.querySelector('[role="dialog"]')) return;
      e.preventDefault();
      toggle();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const barColor = expired || ms <= 10_000 ? 'bg-berry' : ms <= 30_000 ? 'bg-amber' : 'bg-linear-to-r from-gold/70 to-gold';

  return (
    <section className="panel flex flex-col">
      <div className="flex items-center justify-between border-b border-line px-6 py-4">
        <span className="section-title">Timer</span>
        <span className={`text-sm font-medium ${expired ? 'text-berry' : ms <= 30_000 ? 'text-amber' : 'text-muted'}`}>
          {label ?? (timer.running ? 'Running' : started ? 'Paused' : 'Ready')}
        </span>
      </div>
      <div className="flex flex-1 flex-col px-6 pt-2 pb-4">
        <div className="flex flex-1 items-center justify-center py-6">
          <Clock ms={ms} expired={expired} className="text-[5.5rem] leading-none sm:text-[8rem] xl:text-[9rem]" />
        </div>
        <div className="mb-6 h-2 overflow-hidden rounded-full bg-sunken">
          <div className={`h-full rounded-full transition-[width] duration-200 ${barColor}`} style={{ width: `${progress * 100}%` }} />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <button
            className="btn btn-primary btn-lg col-span-2"
            onClick={toggle}
            disabled={!timer.running && (blockStart || ms <= 0)}
            title={needsScripture && !timer.running ? 'Draw a scripture first' : undefined}
          >
            {timer.running ? (
              <>
                <Pause size={18} /> Pause
              </>
            ) : started && ms > 0 ? (
              <>
                <Play size={18} /> Resume
              </>
            ) : (
              <>
                <Play size={18} /> Start
              </>
            )}
          </button>
          <button className="btn btn-lg" onClick={() => update(timerAdd, 30)}>
            <Plus size={16} /> 30s
          </button>
          <button className="btn btn-lg" onClick={() => update(timerAdd, 60)}>
            <Plus size={16} /> 60s
          </button>
        </div>
        <div className="mt-2 flex items-center justify-between">
          <span className="text-xs text-faint">
            {needsScripture && !disabled ? 'Draw a scripture to enable Start. Start also reveals it on the projector.' : ''}
          </span>
          <button className="btn btn-ghost btn-sm" onClick={() => update(timerReset)} disabled={!started}>
            <RefreshCw size={14} /> Reset
          </button>
        </div>
      </div>
    </section>
  );
}

function ScripturePanel({ scripture, isFinal, disabled, onDraw, onReplace, onChoose }) {
  const { state, update } = useStore();
  const { arena, settings } = state;

  if (!scripture) {
    return (
      <section className="panel flex flex-col">
        <div className="border-b border-line px-6 py-4 section-title">Scripture</div>
        <EmptyState
          icon={BookOpen}
          title="No scripture drawn"
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <button className="btn btn-primary btn-lg" onClick={onDraw} disabled={disabled}>
                <Dices size={18} /> Draw random
              </button>
              <button className="btn btn-lg" onClick={onChoose} disabled={disabled}>
                <ListChecks size={18} /> Choose
              </button>
            </div>
          }
        >
          {isFinal
            ? 'Finals: the projector will show the verse text only. The reference stays hidden until you reveal it.'
            : 'It stays private until you press Start, then the reference appears on the projector.'}
        </EmptyState>
      </section>
    );
  }

  const hint = scripture.hint || generateHint(scripture);

  return (
    <section className="panel flex flex-col">
      <div className="flex items-center justify-between border-b border-line px-6 py-4">
        <span className="section-title">{isFinal ? 'Answer key' : 'Scripture'}</span>
        <span className="text-xs text-muted">
          {scripture.translation} · {labelOf(DIFFICULTIES, scripture.difficulty)}
        </span>
      </div>
      <div className="flex-1 px-6 py-5">
        <GiftTag className="font-display text-3xl font-semibold sm:text-4xl xl:text-5xl" tilt={-1.5}>{formatReference(scripture)}</GiftTag>
        {isFinal && (
          <div className="mt-2 flex items-center gap-1.5 text-sm text-muted">
            {arena.referenceShown ? <Eye size={15} /> : <EyeOff size={15} />}
            {arena.referenceShown ? 'Reference is visible on the projector' : 'Reference is hidden from the projector'}
          </div>
        )}
        {scripture.text ? (
          <p className="font-serif-verse mt-5 text-xl leading-relaxed text-ink">{scripture.text}</p>
        ) : (
          <p className="mt-5 text-sm text-berry">No verse text has been entered for this reference. Add it in the Scripture Bank.</p>
        )}
        {!scripture.verified && (
          <p className="mt-3 flex items-center gap-1.5 text-xs text-amber">
            <TriangleAlert size={13} /> Wording not yet verified against your Bibles
          </p>
        )}
        {arena.hintShown && (
          <div className="mt-5 flex items-start gap-2 rounded-xl bg-sunken px-4 py-3 text-sm">
            <Lightbulb size={16} className="mt-0.5 shrink-0 text-amber" />
            <span>
              <span className="font-medium">Hint on screen:</span> {hint}
            </span>
          </div>
        )}
      </div>
      <div className="flex flex-wrap gap-2 border-t border-line px-6 py-4">
        <button className="btn" onClick={onReplace} disabled={disabled}>
          <Dices size={16} /> Replace
        </button>
        <button className="btn" onClick={onChoose} disabled={disabled}>
          <ListChecks size={16} /> Choose
        </button>
        <button className="btn" onClick={() => update(revealHint)} disabled={arena.hintShown || disabled || !arena.live}>
          <Lightbulb size={16} /> Reveal hint{settings.hintSeconds ? ` (+${settings.hintSeconds}s)` : ''}
        </button>
        {isFinal && (
          <button className="btn" onClick={() => update(setReferenceShown, !arena.referenceShown)}>
            {arena.referenceShown ? <EyeOff size={16} /> : <Eye size={16} />}
            {arena.referenceShown ? 'Hide reference' : 'Reveal reference'}
          </button>
        )}
      </div>
    </section>
  );
}

function TeamPanel({ team, slot, isFinal, canDeclare, onDeclare }) {
  const { state, update } = useStore();
  const match = arenaMatch(state);
  const roles = rolesOf(state, team);
  const won = match.winner === team.id;
  const lost = match.winner && !won;
  const roundWinner = state.arena.phase === 'roundResult' && state.arena.lastWinner === team.id;
  const score = match.scores[slot];

  return (
    <section className={`panel lift min-w-0 p-6 ${won || roundWinner ? 'border-pine/60 shadow-[0_0_0_1px_var(--pine),0_24px_48px_-24px_rgb(0_0_0/0.55)]' : ''} ${lost ? 'opacity-60' : ''}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="text-xs font-medium text-muted">Team {slot.toUpperCase()}</div>
          <div className="truncate font-display text-3xl font-semibold">{team.name}</div>
        </div>
        {isFinal && (
          <div className="flex items-center gap-1">
            <button
              className="btn btn-ghost btn-icon"
              aria-label="Decrease score"
              disabled={Boolean(match.winner) || score <= 0}
              onClick={() => update(adjustScore, slot, -1)}
            >
              <Minus size={16} />
            </button>
            <span className="w-12 text-center font-display tabular text-5xl font-semibold text-gold">{score}</span>
            <button
              className="btn btn-ghost btn-icon"
              aria-label="Increase score"
              disabled={Boolean(match.winner) || score >= state.settings.finalsTarget - 1}
              onClick={() => update(adjustScore, slot, 1)}
            >
              <Plus size={16} />
            </button>
          </div>
        )}
      </div>
      <div className="mt-4 flex items-end justify-between gap-3">
        <RoleLines roles={roles} />
        <button className="btn btn-ghost btn-sm shrink-0" onClick={() => update(switchRoles, [team.id])}>
          <ArrowRightLeft size={14} /> Swap
        </button>
      </div>
      <div className="mt-5">
        {won ? (
          <div className="flex items-center gap-2 text-sm font-medium text-pine">
            <Trophy size={16} strokeWidth={1.75} /> {isFinal ? 'Champion' : 'Winner'}
          </div>
        ) : (
          <button className="btn btn-pine btn-lg w-full" disabled={!canDeclare} onClick={onDeclare}>
            <Trophy size={18} strokeWidth={1.75} /> {isFinal ? `Award round to ${team.name}` : `Declare ${team.name} winner`}
          </button>
        )}
      </div>
    </section>
  );
}
