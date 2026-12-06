import { ArrowRight, Crown, Play, UserPlus, BookOpen } from 'lucide-react';
import { useStore } from '../store.jsx';
import { navigate } from '../hooks.js';
import { arenaMatch, loadMatch, teamById } from '../lib/game.js';
import { matchNumbers, matchStage, playableMatches, roundLabel, tournamentStats } from '../lib/tournament.js';
import { countAvailable } from '../lib/scriptures.js';
import { showTagline, stageTitle } from '../components/common.jsx';
import { Ornament, Reveal, Star, StarField, StringLights } from '../components/festive.jsx';
import { Flourish } from '../components/ui.jsx';

export default function Dashboard() {
  const { state, update } = useStore();
  const { bracket, teams, settings } = state;
  const stats = tournamentStats(bracket, teams);
  const current = arenaMatch(state);
  const upcoming = playableMatches(bracket);
  const numbers = matchNumbers(bracket);
  const champion = bracket?.championId ? teamById(state, bracket.championId) : null;

  const currentOpen = current && !current.winner;
  const next = currentOpen ? current : upcoming[0];

  const primary = () => {
    if (!bracket) return navigate('bracket');
    if (!currentOpen && next) update(loadMatch, next.id);
    navigate(champion ? 'bracket' : 'arena');
  };

  let primaryLabel = 'Register teams';
  let PrimaryIcon = UserPlus;
  if (bracket && champion) {
    primaryLabel = 'View bracket';
    PrimaryIcon = Crown;
  } else if (bracket && currentOpen) {
    primaryLabel = 'Resume match';
    PrimaryIcon = Play;
  } else if (bracket) {
    primaryLabel = stats.completed === 0 ? 'Start tournament' : 'Next match';
    PrimaryIcon = Play;
  }

  const openMatch = (id) => {
    update(loadMatch, id);
    navigate('arena');
  };

  return (
    <div className="mx-auto max-w-6xl">
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        {/* The festive moment: what's happening next, under the lights */}
        <h1 className="sr-only">Dashboard</h1>
        <section className="night relative flex min-h-[24rem] flex-col overflow-hidden rounded-[2rem] border border-gold/25 shadow-[0_32px_64px_-32px_rgb(0_0_0/0.7)]">
          <StarField count={22} seed={9} className="inset-0" />
          <StringLights className="relative w-full" />
          <div className="pointer-events-none absolute top-0 right-[6%] hidden items-start gap-6 sm:flex" aria-hidden="true">
            <Ornament color="gold" size={44} drop={1.8} delay={0.4} />
            <Ornament color="red" size={56} drop={0.7} delay={1.6} duration={7} />
            <Ornament color="green" size={38} drop={3} delay={2.4} duration={5.5} />
          </div>
          <div className="relative flex flex-1 flex-col px-6 pb-6 sm:px-10">
            {/* w-fit so the flourish spans exactly the title's width, as on the other pages. */}
            <div className="w-fit max-w-[64%] max-sm:max-w-full">
              <div className="font-script text-4xl leading-tight text-gold">Merry Christmas</div>
              <div className="font-display text-xl leading-tight font-semibold sm:text-2xl">
                {settings.eventName}
                {showTagline(settings.eventName) && <span className="ml-2 font-script text-2xl font-normal text-gold sm:text-3xl">Bible Challenge</span>}
              </div>
              <Flourish className="mt-3" />
            </div>
            <div className="mt-5 flex flex-1 flex-col">
            {champion ? (
              <div className="rise-in flex flex-1 flex-col justify-center">
                <Star className="h-14 w-14 drop-shadow-[0_0_24px_rgb(212_175_55/0.6)]" />
                <div className="mt-4 text-sm font-medium text-gold">Tournament champions</div>
                <div className="mt-1 font-display text-5xl font-semibold">{champion.name}</div>
                <div className="mt-1 text-muted">
                  {champion.p1} &amp; {champion.p2}
                </div>
              </div>
            ) : !bracket ? (
              <div className="flex flex-1 flex-col justify-center">
                <div className="text-sm font-medium text-gold">Before the party</div>
                <ol className="mt-3 space-y-3 text-sm text-muted">
                  <Step n={1} done={teams.length >= 2}>
                    Register at least two duos on the <a className="text-ink underline underline-offset-4" href="#/bracket">Tournament Bracket</a> page
                  </Step>
                  <Step n={2} done={state.scriptures.length > 0 && state.scriptures.every((s) => s.verified)}>
                    Check the verse wording in the <a className="text-ink underline underline-offset-4" href="#/scriptures">Scripture Bank</a> against your Bibles
                  </Step>
                  <Step n={3}>Open the presentation window on the projector</Step>
                  <Step n={4}>Generate the bracket and start the first match</Step>
                </ol>
              </div>
            ) : next ? (
              <div className="flex flex-1 flex-col">
                <div className="text-sm font-medium text-gold">
                  {currentOpen ? 'In the arena now' : 'Up next'} · Match {numbers[next.id]} · {roundLabel(bracket.rounds, next.round)}
                </div>
                <div className="my-auto grid grid-cols-[1fr_auto_1fr] items-center gap-4 py-8">
                  <TeamBlock team={teamById(state, next.a)} />
                  <span className="font-script text-4xl text-gold">vs</span>
                  <TeamBlock team={teamById(state, next.b)} align="right" />
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-sm text-muted">{stageTitle[matchStage(bracket, next)]} rules</span>
                  <button className="btn btn-primary btn-lg" onClick={primary}>
                    <PrimaryIcon size={18} /> {primaryLabel}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-1 items-center text-sm text-muted">Waiting for earlier results before the next match can be played</div>
            )}
            {(!bracket || champion) && (
              <div className="mt-6">
                <button className="btn btn-primary btn-lg" onClick={primary}>
                  <PrimaryIcon size={18} /> {primaryLabel}
                </button>
              </div>
            )}
            </div>
          </div>
        </section>

        <Reveal as="section" className="panel flex flex-col overflow-hidden">
          <div className="border-b border-line px-6 py-5 section-title">Pending matches</div>
          {!bracket ? (
            <p className="px-6 py-6 text-sm text-muted">The bracket hasn't been generated yet.</p>
          ) : upcoming.length === 0 ? (
            <p className="px-6 py-6 text-sm text-muted">{champion ? 'All matches are complete.' : 'No matches are ready to play.'}</p>
          ) : (
            <ul className="divide-y divide-line">
              {upcoming.slice(0, 6).map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-3 px-6 py-4 transition-colors hover:bg-sunken">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">
                      {teamById(state, m.a)?.name} <span className="font-normal text-faint">vs</span> {teamById(state, m.b)?.name}
                    </div>
                    <div className="text-xs text-muted">
                      Match {numbers[m.id]} · {roundLabel(bracket.rounds, m.round)}
                    </div>
                  </div>
                  {m.id === current?.id ? (
                    <span className="text-xs font-medium text-accent">In arena</span>
                  ) : (
                    <button className="btn btn-sm" onClick={() => openMatch(m.id)}>
                      Load
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Reveal>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Registered teams" value={stats.total} delay={0} />
        <Stat label="Teams remaining" value={stats.remaining} delay={80} />
        <Stat label="Matches completed" value={`${stats.completed}`} suffix={stats.totalMatches ? ` of ${stats.totalMatches}` : ''} delay={160} />
        <Stat label="Current stage" value={stats.stage} small delay={240} />
      </div>

      <ScriptureReadiness />
    </div>
  );
}

function Stat({ label, value, suffix, small, delay }) {
  return (
    <Reveal delay={delay} className="panel lift px-6 py-5">
      <div className="text-xs text-muted">{label}</div>
      <div className={`mt-2 font-display tabular font-semibold ${small ? 'text-2xl leading-10' : 'text-4xl'}`}>
        {value}
        {suffix && <span className="font-sans text-base font-normal text-faint">{suffix}</span>}
      </div>
    </Reveal>
  );
}

function Step({ n, done, children }) {
  return (
    <li className="flex gap-3">
      <span
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-medium ${
          done ? 'border-pine bg-pine text-pine-fg' : 'border-gold/40 text-gold'
        }`}
      >
        {n}
      </span>
      <span className="pt-0.5">{children}</span>
    </li>
  );
}

function TeamBlock({ team, align }) {
  return (
    <div className={`min-w-0 ${align === 'right' ? 'text-right' : ''}`}>
      <div className="font-display text-2xl leading-tight font-semibold sm:text-4xl">{team?.name ?? 'TBD'}</div>
      {team && (
        <div className="mt-1 truncate text-sm text-muted">
          {team.p1} &amp; {team.p2}
        </div>
      )}
    </div>
  );
}

function ScriptureReadiness() {
  const { state } = useStore();
  const { scriptures, settings } = state;
  const unverified = scriptures.filter((s) => !s.verified).length;
  const rows = [
    ['elimination', 'Elimination'],
    ['semifinal', 'Semifinals'],
    ['final', 'Finals'],
  ];
  return (
    <Reveal as="section" className="panel mt-6 px-6 py-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 section-title">
          <BookOpen size={18} className="text-gold" /> Scripture readiness
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
          {rows.map(([stage, label]) => (
            <span key={stage} className="text-muted">
              {label} <span className="tabular font-medium text-ink">{countAvailable(scriptures, stage, settings.stageDifficulty[stage])}</span> unused
            </span>
          ))}
          {unverified > 0 && (
            <a href="#/scriptures" className="text-amber underline-offset-4 hover:underline">
              {unverified} not yet verified
            </a>
          )}
        </div>
      </div>
    </Reveal>
  );
}
