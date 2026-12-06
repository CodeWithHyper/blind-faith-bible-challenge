import { BookOpen, LayoutDashboard, MonitorPlay, Music, ScrollText, Settings as SettingsIcon, Snowflake, Timer, Trophy } from 'lucide-react';
import { StoreProvider, useStore } from './store.jsx';
import { useHashRoute, useMusic, useRemaining, useTheme, useTimerEngine } from './hooks.js';
import { FeedbackProvider } from './components/ui.jsx';
import { Clock, openPresentation } from './components/common.jsx';
import { Ornament, PineBranch, Snowfall, Star, StarField } from './components/festive.jsx';
import { arenaMatch, teamById, updateSettings } from './lib/game.js';
import { unlockAudio } from './lib/sound.js';
import Dashboard from './pages/Dashboard.jsx';
import BracketPage from './pages/BracketPage.jsx';
import Arena from './pages/Arena.jsx';
import ScriptureBank from './pages/ScriptureBank.jsx';
import Mechanics from './pages/Mechanics.jsx';
import Settings from './pages/Settings.jsx';
import Presentation from './pages/Presentation.jsx';

const NAV = [
  { id: 'dashboard', label: 'Dashboard', short: 'Dashboard', icon: LayoutDashboard, page: Dashboard },
  { id: 'bracket', label: 'Tournament Bracket', short: 'Bracket', icon: Trophy, page: BracketPage },
  { id: 'arena', label: 'Game Arena', short: 'Arena', icon: Timer, page: Arena },
  { id: 'scriptures', label: 'Scripture Bank', short: 'Scriptures', icon: BookOpen, page: ScriptureBank },
  { id: 'mechanics', label: 'Game Mechanics', short: 'Rules', icon: ScrollText, page: Mechanics },
  { id: 'settings', label: 'Settings', short: 'Settings', icon: SettingsIcon, page: Settings },
];

export default function App() {
  const route = useHashRoute();
  if (route === 'present') {
    return (
      <StoreProvider readOnly>
        <ThemeSync />
        <Presentation />
      </StoreProvider>
    );
  }
  return (
    <StoreProvider>
      <FeedbackProvider>
        <ThemeSync />
        <HostShell route={route} />
      </FeedbackProvider>
    </StoreProvider>
  );
}

function ThemeSync() {
  const { state } = useStore();
  useTheme(state.settings.theme);
  return null;
}

function Brand() {
  return (
    <a href="#/dashboard" className="flex items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold">
      <Star className="h-8 w-8 shrink-0 drop-shadow-[0_0_12px_rgb(212_175_55/0.45)]" />
      <div className="min-w-0 leading-none">
        <div className="font-display text-xl font-semibold tracking-tight">Blind Faith</div>
        <div className="mt-1 font-script text-lg leading-5 text-gold">Bible Challenge</div>
      </div>
    </a>
  );
}

/** The night air behind the console: stars, a fir branch with a bauble, and snow. */
function Backdrop({ snowfall, theme }) {
  return (
    <div className="page-backdrop" aria-hidden="true">
      {theme !== 'snow' && <StarField count={28} seed={5} className="inset-x-0 top-0 h-[55vh] opacity-70" />}
      {snowfall && <Snowfall key={theme} density={0.4} className="absolute inset-0" />}
    </div>
  );
}

function HostShell({ route }) {
  useTimerEngine();
  useMusic();
  const { state, saveError } = useStore();
  const current = NAV.find((n) => n.id === route) ?? NAV[0];
  const Page = current.page;

  return (
    <>
      <Backdrop snowfall={state.settings.snowfall} theme={state.settings.theme} />
      <div className="relative z-10 min-h-screen overflow-clip md:grid md:grid-cols-[264px_1fr]">
        {/* Desktop sidebar */}
        <aside className="glass sticky top-0 hidden h-screen flex-col overflow-hidden rounded-none border-y-0 border-l-0 md:flex">
          <div className="pointer-events-none absolute -top-4 -left-10 w-[260px] opacity-90" aria-hidden="true">
            <PineBranch seed={3} className="w-full" />
            <Ornament color="red" size={30} drop={1} className="absolute top-[38%] left-[52%]" />
          </div>
          <div className="relative px-6 pt-24 pb-8">
            <Brand />
          </div>
          <nav className="relative flex-1 space-y-1 px-4">
            {NAV.map((item) => (
              <NavLink key={item.id} item={item} active={item.id === current.id} />
            ))}
          </nav>
          <div className="relative space-y-3 p-4">
            <LiveStatus />
            <QuickToggles />
            <button className="btn w-full" onClick={openPresentation}>
              <MonitorPlay size={16} /> Open presentation
            </button>
          </div>
        </aside>

        {/* Mobile header */}
        <header className="glass sticky top-0 z-30 rounded-none border-x-0 border-t-0 md:hidden">
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <Brand />
            <button className="btn btn-sm shrink-0" onClick={openPresentation}>
              <MonitorPlay size={14} /> Present
            </button>
          </div>
          <nav className="flex gap-1 overflow-x-auto px-3 pb-3">
            {NAV.map((item) => {
              const active = item.id === current.id;
              return (
                <a
                  key={item.id}
                  href={`#/${item.id}`}
                  aria-current={active ? 'page' : undefined}
                  className={`flex h-8 shrink-0 items-center gap-2 rounded-full border px-3 text-xs font-medium transition-colors ${
                    active ? 'border-gold/40 bg-gold-soft text-ink' : 'border-transparent text-muted'
                  }`}
                >
                  <item.icon size={14} className={active ? 'text-gold' : ''} /> {item.short}
                </a>
              );
            })}
          </nav>
        </header>

        <main key={current.id} className="page-in min-w-0 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          {saveError && (
            <div className="mb-4 rounded-2xl border border-berry/40 bg-berry-soft px-4 py-3 text-sm text-berry">Progress is not being saved: {saveError}</div>
          )}
          <Page />
        </main>
      </div>
    </>
  );
}

function NavLink({ item, active }) {
  const Icon = item.icon;
  return (
    <a
      href={`#/${item.id}`}
      aria-current={active ? 'page' : undefined}
      className={`flex h-10 items-center gap-3 rounded-xl border px-3 text-sm transition-[color,background-color,border-color] duration-200 ${
        active
          ? 'border-gold/30 bg-linear-to-r from-gold/20 to-gold/0 font-medium text-ink'
          : 'border-transparent text-muted hover:bg-sunken hover:text-ink'
      }`}
    >
      <Icon size={18} className={active ? 'text-gold' : ''} />
      {item.label}
    </a>
  );
}

function QuickToggles() {
  const { state, update } = useStore();
  const { snowfall, music } = state.settings;
  const items = [
    { key: 'snowfall', on: snowfall, label: 'Snow', icon: Snowflake },
    { key: 'music', on: music, label: 'Music', icon: Music },
  ];
  return (
    <div className="grid grid-cols-2 gap-2">
      {items.map(({ key, on, label, icon: Icon }) => (
        <button
          key={key}
          type="button"
          aria-pressed={on}
          onClick={() => {
            if (key === 'music') unlockAudio();
            update(updateSettings, { [key]: !on });
          }}
          className={`flex h-9 items-center justify-center gap-2 rounded-full border text-xs font-medium transition-colors ${
            on ? 'border-gold/40 bg-gold-soft text-ink' : 'border-line text-muted hover:bg-sunken hover:text-ink'
          }`}
        >
          <Icon size={14} className={on ? 'text-gold' : ''} /> {label} {on ? 'on' : 'off'}
        </button>
      ))}
    </div>
  );
}

function LiveStatus() {
  const { state } = useStore();
  const ms = useRemaining();
  const m = arenaMatch(state);
  if (!m) return <div className="px-1 text-xs text-faint">No match in the arena</div>;
  return (
    <a href="#/arena" className="lift block rounded-2xl border border-line bg-surface px-4 py-3">
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted">In the arena</span>
        <Clock ms={ms} expired={state.timer.expired} className="text-lg" />
      </div>
      <div className="mt-1 truncate text-xs font-medium">
        {teamById(state, m.a)?.name} <span className="font-normal text-faint">vs</span> {teamById(state, m.b)?.name}
      </div>
    </a>
  );
}
