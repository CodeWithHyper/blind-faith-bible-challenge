import { useEffect, useState } from 'react';
import { Expand, Lightbulb, Shrink } from 'lucide-react';
import { useStore } from '../store.jsx';
import { useNow } from '../hooks.js';
import { arenaMatch, arenaScripture, arenaStage, rolesOf, teamById } from '../lib/game.js';
import { matchStage, nextMatchOf, nextPlayableMatch, roundLabel } from '../lib/tournament.js';
import { isExpired, remainingMs } from '../lib/timer.js';
import { formatReference, generateHint } from '../lib/books.js';
import { presentationScreen } from '../lib/screens.js';
import { Clock, RoleLines, showTagline } from '../components/common.jsx';
import { FINAL_STEPS, ROLE_NOTE, RoleCards, STANDARD_STEPS, StepList } from '../components/Rules.jsx';
import { Confetti, GiftReveal, GiftTag, Ornament, PineBranch, Snowfall, Star, StarField, StringLights } from '../components/festive.jsx';

/**
 * Team names can be up to 40 characters. Short names get the full size; longer ones step
 * down so they stay within about two lines instead of pushing the clock off the screen.
 */
function fitName(size, ...names) {
  const n = Math.max(0, ...names.map((x) => x?.length ?? 0));
  const k = n <= 14 ? 1 : n <= 22 ? 0.74 : 0.56;
  return { fontSize: k === 1 ? size : `calc(${size} * ${k})` };
}

/**
 * Read-only audience view for the projector: Christmas night in evergreen, whatever
 * the console theme. It renders what the host window saved and updates through storage events.
 */
export default function Presentation() {
  const { state } = useStore();
  const now = useNow(state.timer.running, 200);
  const screen = presentationScreen(state, now);
  const match = arenaMatch(state);
  const stage = arenaStage(state);

  useEffect(() => {
    document.title = `${state.settings.eventName} · Presentation`;
  }, [state.settings.eventName]);

  const showRound = ['challenge', 'timeup', 'ready', 'roundWinner'].includes(screen);
  const headerRight = match && showRound ? `${roundLabel(state.bracket.rounds, match.round)} · Round ${state.arena.round}` : '';
  const idle = ['welcome', 'waiting', 'matchWinner', 'champion'].includes(screen);

  return (
    <div className="night relative flex h-screen flex-col overflow-hidden select-none">
      <StarField count={44} seed={14} className="inset-0" />
      {state.settings.snowfall && <Snowfall density={0.9} className="absolute inset-0" />}
      <PineBranch seed={4} className="pointer-events-none absolute -right-[2vw] -bottom-[2vw] w-[32vw] rotate-180" />
      <PineBranch seed={8} flip className="pointer-events-none absolute -bottom-[2vw] -left-[2vw] w-[32vw] rotate-180" />
      <StringLights className="pointer-events-none absolute inset-x-0 top-0 w-full" />
      {idle && (
        <div aria-hidden="true">
          <Ornament color="red" size="4.4vw" drop={1.1} className="absolute top-[1vw] left-[7vw]" delay={0.3} />
          <Ornament color="gold" size="3.2vw" drop={2.8} className="absolute top-[1vw] left-[15vw]" delay={1.8} duration={7} />
          <Ornament color="green" size="3.6vw" drop={2.2} className="absolute top-[1vw] right-[15vw]" delay={1} duration={5.5} />
          <Ornament color="red" size="4.4vw" drop={0.9} className="absolute top-[1vw] right-[7vw]" delay={2.4} />
        </div>
      )}
      {headerRight ? (
        <header className="relative flex items-center justify-center gap-[0.6em] px-[4vw] pt-[7vw] text-center text-[clamp(0.9rem,1.5vw,1.6rem)]">
          <span className="truncate font-display font-medium text-muted">{state.settings.eventName}</span>
          <span className="shrink-0 text-faint">·</span>
          <span className="shrink-0 font-medium text-gold">{headerRight}</span>
        </header>
      ) : idle ? null : (
        // Clears the string lights without reserving a line for a header that isn't shown.
        <div className="h-[8vw] shrink-0" aria-hidden="true" />
      )}
      {/* Idle screens centre on the whole screen (equal space above and below), not on the area under the lights. */}
      <main
        className={`relative flex min-h-0 flex-1 flex-col items-center justify-center px-[5vw] text-center ${idle ? 'py-[6vw]' : 'pt-[1vh] pb-[4vh]'}`}
      >
        <Screen screen={screen} state={state} match={match} stage={stage} now={now} />
      </main>
      <FullscreenButton />
    </div>
  );
}

function Screen({ screen, state, match, stage, now }) {
  switch (screen) {
    case 'welcome':
      return (
        <div className="rise-in">
          <div className="font-script text-[clamp(2.4rem,min(6vw,11vh),7rem)] leading-none text-gold drop-shadow-[0_0_30px_rgb(212_175_55/0.35)]">Merry Christmas</div>
          <h1 className="mt-[2vh] font-display text-[clamp(3rem,min(10vw,18vh),12rem)] leading-[0.95] font-semibold tracking-tight">{state.settings.eventName}</h1>
          {showTagline(state.settings.eventName) && (
            <div className="mt-[1vh] font-script text-[clamp(2rem,min(4.6vw,8.5vh),5.5rem)] leading-none text-gold">Bible Challenge</div>
          )}
          <p className="mt-[5vh] text-[clamp(1.2rem,min(2.2vw,4vh),2.4rem)] text-muted">Grab your partner. One of you is about to be blindfolded.</p>
        </div>
      );
    case 'rules':
      return (
        <div className="w-full max-w-[min(92vw,1500px)] text-center">
          <Eyebrow className="text-center">How to play</Eyebrow>
          <div className="mt-[2.5vh]">
            <RoleCards large center />
          </div>
          <p className="mt-[2vh] text-center text-[clamp(1rem,min(1.6vw,2.8vh),1.8rem)] text-muted">{ROLE_NOTE}</p>
          <div className="mx-auto mt-[3vh] max-w-[78vw]">
            <StepList steps={STANDARD_STEPS} large center />
          </div>
        </div>
      );
    case 'rules-final':
      return (
        <div className="w-full max-w-[80vw] text-center">
          <Eyebrow className="text-center">The Finals</Eyebrow>
          <h1 className="mt-[1vh] text-center font-display text-[clamp(2rem,min(4.6vw,8.2vh),5.5rem)] leading-tight font-semibold">The Reverse Bible Challenge</h1>
          <div className="mt-[3vh]">
            <StepList steps={FINAL_STEPS} large center />
          </div>
          <p className="mt-[3vh] text-center text-[clamp(1.1rem,min(2vw,3.6vh),2.4rem)] font-medium text-gold">
            Best of {state.settings.finalsTarget * 2 - 1} · first to {state.settings.finalsTarget} wins
          </p>
        </div>
      );
    case 'waiting':
      return <Waiting state={state} />;
    case 'ready':
      return <Ready state={state} match={match} stage={stage} />;
    case 'challenge':
    case 'timeup':
      return <Challenge state={state} match={match} stage={stage} now={now} timeUp={screen === 'timeup'} />;
    case 'roundWinner':
      return <RoundWinner state={state} match={match} />;
    case 'matchWinner':
      return <MatchWinner state={state} match={match} />;
    case 'champion':
      return <Champion state={state} />;
    default:
      return null;
  }
}

function Eyebrow({ children, className = '' }) {
  return <div className={`text-[clamp(1rem,1.8vw,2rem)] font-medium text-gold ${className}`}>{children}</div>;
}

function Versus({ state, match, showScores, large = true, compact = false }) {
  return (
    <div className="grid w-full max-w-[1600px] grid-cols-[1fr_auto_1fr] items-center gap-[3vw]">
      <div className="flex items-center justify-end gap-[2.5vw]">
        <TeamBlock state={state} team={teamById(state, match.a)} large={large} align="right" />
        {showScores && <Score value={match.scores.a} compact={compact} />}
      </div>
      <span className="font-script text-[clamp(2rem,4.5vw,5rem)] text-gold">vs</span>
      <div className="flex items-center gap-[2.5vw]">
        {showScores && <Score value={match.scores.b} compact={compact} />}
        <TeamBlock state={state} team={teamById(state, match.b)} large={large} align="left" />
      </div>
    </div>
  );
}

function TeamBlock({ state, team, large, align }) {
  return (
    <div className="text-center">
      <div
        className="font-display leading-[1.05] font-semibold text-balance"
        style={fitName(large ? 'clamp(2.2rem,min(5.6vw,10vh),7rem)' : 'clamp(1.7rem,min(3.8vw,6.6vh),4.8rem)', team?.name)}
      >
        {team?.name}
      </div>
      <div className="mt-[1.5vh]">
        <RoleLines roles={rolesOf(state, team)} large={large} center />
      </div>
    </div>
  );
}

/** compact: the finals challenge screen, where the verse and the clock need the room. */
function Score({ value, compact = false }) {
  return (
    <span
      className={`glass min-w-[1.6em] rounded-[0.25em] px-[1.2vw] font-display tabular leading-none font-semibold text-gold ${
        compact ? 'py-[1vh] text-[clamp(2.2rem,min(5vw,9vh),6rem)]' : 'py-[1.5vh] text-[clamp(3rem,8vw,9rem)]'
      }`}
    >
      {value}
    </span>
  );
}

function Waiting({ state }) {
  const next = nextPlayableMatch(state.bracket);
  return (
    <div className="rise-in">
      <Eyebrow>{next ? `Up next · ${roundLabel(state.bracket.rounds, next.round)}` : 'Waiting for the next match'}</Eyebrow>
      {next ? (
        <div
          className="mt-[4vh] font-display leading-[1.05] font-semibold text-balance"
          style={fitName('clamp(2.4rem,min(7vw,12.5vh),9rem)', teamById(state, next.a)?.name, teamById(state, next.b)?.name)}
        >
          {teamById(state, next.a)?.name}
          <span className="mx-[2vw] font-script text-[0.8em] font-normal text-gold">vs</span>
          {teamById(state, next.b)?.name}
        </div>
      ) : (
        <div className="mt-[3vh] font-display text-[clamp(2rem,5vw,6rem)] font-semibold">{state.settings.eventName}</div>
      )}
      <p className="mt-[4vh] text-[clamp(1.1rem,2vw,2.2rem)] text-muted">Pick your Page Turner. Find the blindfold.</p>
    </div>
  );
}

function Ready({ state, match, stage }) {
  const isFinal = stage === 'final';
  return (
    // The header above already names the stage and round.
    <div className="flex w-full flex-col items-center">
      <div className="w-full">
        <Versus state={state} match={match} showScores={isFinal} />
      </div>
      <div className="mt-[7vh] text-[clamp(1.4rem,3vw,3.2rem)] font-medium text-muted">
        {isFinal ? 'Listen closely. The verse appears here.' : 'Bibles closed. Blindfolds on.'}
      </div>
      <Clock ms={state.timer.remainingMs} className="mt-[2vh] text-[clamp(3.5rem,min(11vw,19vh),15rem)] leading-none" />
    </div>
  );
}

function verseSize(text) {
  const n = text.length;
  // Capped by height as well as width so the verse, scoreboard and clock always share the screen.
  if (n < 30) return 'text-[clamp(2.2rem,min(6.5vw,11vh),8rem)]';
  if (n < 90) return 'text-[clamp(1.8rem,min(3.8vw,6.6vh),5.5rem)]';
  if (n < 170) return 'text-[clamp(1.5rem,min(3vw,5.2vh),4.2rem)]';
  return 'text-[clamp(1.3rem,min(2.4vw,4.2vh),3.4rem)]';
}

/** Long references like "1 Thessalonians 5:17" step down so the tag stays on screen. */
function referenceSize(ref) {
  if (ref.length <= 12) return 'text-[clamp(3rem,9vw,10.5rem)]';
  if (ref.length <= 16) return 'text-[clamp(2.6rem,7vw,8rem)]';
  return 'text-[clamp(2.2rem,5.6vw,6.5rem)]';
}

function Challenge({ state, match, stage, now, timeUp }) {
  const s = arenaScripture(state);
  const isFinal = stage === 'final';
  const ms = remainingMs(state.timer, now);
  const expired = timeUp || isExpired(state.timer, now);
  const hint = state.arena.hintShown && s ? s.hint || generateHint(s) : null;

  return (
    <div className="flex h-full w-full flex-col items-center justify-between gap-[3vh]">
      {isFinal ? (
        <Versus state={state} match={match} showScores large={false} compact />
      ) : (
        <div
          className="font-display leading-tight font-semibold text-balance"
          style={fitName('clamp(1.6rem,min(4vw,7vh),5rem)', teamById(state, match.a)?.name, teamById(state, match.b)?.name)}
        >
          {teamById(state, match.a)?.name} <span className="mx-[0.3em] font-script text-[1.3em] text-gold">vs</span> {teamById(state, match.b)?.name}
        </div>
      )}

      <div className="flex min-h-0 flex-1 flex-col items-center justify-center">
        {isFinal ? (
          <>
            <p className={`font-serif-verse max-w-[85vw] leading-[1.25] ${verseSize(s?.text ?? '')}`}>“{s?.text}”</p>
            {state.arena.referenceShown && s && (
              <div className="rise-in mt-[2.5vh]">
                <GiftTag tone="gold" tilt={-2} className="font-display text-[clamp(1.4rem,min(3vw,5.4vh),3.6rem)] font-semibold">
                  {formatReference(s)}
                </GiftTag>
              </div>
            )}
          </>
        ) : (
          s && (
            <GiftTag tilt={-2} className={`font-display leading-none font-semibold ${referenceSize(formatReference(s))}`}>
              {formatReference(s)}
            </GiftTag>
          )
        )}
        {hint && (
          <div className="rise-in mt-[3vh] flex items-center gap-3 text-[clamp(1rem,min(2vw,3.6vh),2.2rem)] text-muted">
            <Lightbulb className="h-[1em] w-[1em] text-gold" /> {hint}
          </div>
        )}
      </div>

      {expired ? (
        <div className={`font-display leading-none font-semibold text-berry ${isFinal ? 'text-[clamp(3rem,min(9vw,16vh),13rem)]' : 'text-[clamp(4rem,min(12vw,22vh),17rem)]'}`}>Time's up</div>
      ) : (
        <Clock
          ms={ms}
          expired={expired}
          // As big as the screen allows: the finals also carry the scoreboard and the verse, so their clock is a little smaller.
          className={`leading-none ${isFinal ? 'text-[clamp(4rem,min(12vw,19vh),17rem)]' : 'text-[clamp(5rem,min(17vw,30vh),24rem)]'}`}
        />
      )}
    </div>
  );
}

function RoundWinner({ state, match }) {
  const winner = teamById(state, state.arena.lastWinner);
  const s = arenaScripture(state);
  return (
    <div className="rise-in flex w-full flex-col items-center">
      <Eyebrow>Round {state.arena.round} goes to</Eyebrow>
      <div className="mt-[2vh] font-display leading-tight font-semibold text-balance" style={fitName('clamp(2.5rem,min(7vw,12vh),8rem)', winner?.name)}>
        {winner?.name}
      </div>
      {state.arena.referenceShown && s && (
        <div className="mt-[2vh]">
          <GiftTag tone="gold" tilt={-2} className="font-display text-[clamp(1.3rem,2.6vw,3rem)] font-semibold">
            {formatReference(s)}
          </GiftTag>
        </div>
      )}
      <div className="mt-[5vh] w-full">
        <Versus state={state} match={match} showScores large={false} />
      </div>
      <div className="mt-[4vh] text-[clamp(1rem,1.8vw,2rem)] text-muted">Partners swap roles for the next round</div>
    </div>
  );
}

function MatchWinner({ state, match }) {
  const winner = teamById(state, match.winner ?? state.arena.lastWinner);
  const loserId = winner?.id === match.a ? match.b : match.a;
  const next = nextMatchOf(state.bracket, match);
  return (
    <>
      <Confetti burstKey={`${match.id}-${winner?.id}`} delay={0.9} />
      <div className="rise-in">
        <Eyebrow>{next ? `Through to the ${roundLabel(state.bracket.rounds, next.round)}` : 'Match winner'}</Eyebrow>
        <GiftReveal key={`${match.id}-${winner?.id}`} size="clamp(7rem,16vw,17rem)" className="mt-[3vh]">
          <div className="font-display leading-[0.95] font-semibold text-balance" style={fitName('clamp(3rem,min(9vw,16vh),10rem)', winner?.name)}>
            {winner?.name}
          </div>
          <div className="mt-[3vh] text-[clamp(1.4rem,2.8vw,3rem)] text-muted">
            {winner?.p1} &amp; {winner?.p2}
          </div>
        </GiftReveal>
        <div className="mt-[6vh] text-[clamp(1rem,1.8vw,2rem)] text-faint">Well played, {teamById(state, loserId)?.name}</div>
      </div>
    </>
  );
}

function Champion({ state }) {
  const champ = teamById(state, state.bracket?.championId);
  const final = state.bracket?.matches.find((m) => matchStage(state.bracket, m) === 'final');
  return (
    <>
      <Confetti burstKey={`champion-${champ?.id}`} count={160} delay={0.9} />
      <div className="rise-in">
        <div className="font-script text-[clamp(2.6rem,6.5vw,7rem)] leading-none text-gold">Congratulations</div>
        <GiftReveal key={`champion-${champ?.id}`} size="clamp(8rem,18vw,19rem)" className="mt-[2vh]">
          <Star className="float mx-auto h-[clamp(3.5rem,10vh,8rem)] w-[clamp(3.5rem,10vh,8rem)] drop-shadow-[0_0_40px_rgb(212_175_55/0.7)]" />
          <Eyebrow className="mt-[1.5vh]">Tournament champions</Eyebrow>
          <div className="mt-[1.5vh] font-display leading-[0.95] font-semibold text-balance" style={fitName('clamp(3rem,min(10vw,17vh),11rem)', champ?.name)}>
            {champ?.name}
          </div>
          <div className="mt-[2.5vh] text-[clamp(1.4rem,3vw,3.2rem)] text-muted">
            {champ?.p1} &amp; {champ?.p2}
          </div>
        </GiftReveal>
        {final && (
          <div className="mt-[4vh] font-display tabular text-[clamp(1rem,1.8vw,2rem)] text-faint">
            Won the final {Math.max(final.scores.a, final.scores.b)}–{Math.min(final.scores.a, final.scores.b)}
          </div>
        )}
      </div>
    </>
  );
}

function FullscreenButton() {
  const [full, setFull] = useState(Boolean(document.fullscreenElement));
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const onChange = () => setFull(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    let t = setTimeout(() => setVisible(false), 3000);
    const onMove = () => {
      setVisible(true);
      clearTimeout(t);
      t = setTimeout(() => setVisible(false), 2500);
    };
    window.addEventListener('mousemove', onMove);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      window.removeEventListener('mousemove', onMove);
      clearTimeout(t);
    };
  }, []);

  const toggle = () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  };

  return (
    <button
      onClick={toggle}
      className={`btn btn-sm fixed right-4 bottom-4 z-50 transition-opacity ${visible ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
    >
      {full ? <Shrink size={14} /> : <Expand size={14} />} {full ? 'Exit fullscreen' : 'Fullscreen'}
    </button>
  );
}
