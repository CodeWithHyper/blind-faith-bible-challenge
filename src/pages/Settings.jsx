import { useState } from 'react';
import { Download, History, Moon, Sun, TriangleAlert, Upload, Volume2 } from 'lucide-react';
import { Reveal } from '../components/festive.jsx';
import { useStore } from '../store.jsx';
import { hydrateState, resetTournament, resetUsedScriptures, updateSettings } from '../lib/game.js';
import { DIFFICULTIES } from '../lib/scriptures.js';
import { sounds, unlockAudio } from '../lib/sound.js';
import { Field, PageHeader, Segmented, Toggle, downloadText, pickJsonFile, useFeedback } from '../components/ui.jsx';

const STAGES = [
  ['elimination', 'Elimination rounds'],
  ['semifinal', 'Semifinals'],
  ['final', 'Finals'],
];

export default function Settings() {
  const { state, update } = useStore();
  const { confirm, toast } = useFeedback();
  const s = state.settings;
  const set = (patch) => update(updateSettings, patch);

  const toggleDifficulty = (stage, value) => {
    const current = s.stageDifficulty[stage];
    const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
    if (!next.length) return toast('Each stage needs at least one difficulty.', 'error');
    set({ stageDifficulty: { ...s.stageDifficulty, [stage]: next } });
  };

  const exportProgress = () => {
    const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
    downloadText(`blind-faith-backup-${stamp}.json`, JSON.stringify({ app: 'blind-faith', kind: 'backup', exportedAt: new Date().toISOString(), state }, null, 2));
  };

  const restore = async () => {
    try {
      const data = await pickJsonFile();
      const raw = data?.kind === 'backup' ? data.state : data;
      if (!raw || !Array.isArray(raw.teams) || !Array.isArray(raw.scriptures)) throw new Error("That file isn't a Blind Faith backup.");
      const ok = await confirm({
        title: 'Restore this backup?',
        body: <p>Everything currently in the app (teams, bracket, results, scriptures and settings) is replaced by the backup.</p>,
        confirmLabel: 'Restore backup',
        tone: 'danger',
      });
      if (!ok) return;
      update(() => hydrateState(raw));
      toast('Backup restored.');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const resetHistory = async () => {
    const ok = await confirm({
      title: 'Reset scripture history?',
      body: <p>Every scripture is marked unused and can be drawn at random again.</p>,
      confirmLabel: 'Reset history',
      tone: 'danger',
    });
    if (!ok) return;
    update(resetUsedScriptures);
    toast('Scripture history reset.');
  };

  const resetAll = async () => {
    const ok = await confirm({
      title: 'Reset the entire tournament?',
      body: (
        <>
          <p>All teams, the bracket, match results, finals scores and scripture history are erased.</p>
          <p>The scripture bank and these settings are kept. Consider exporting a backup first.</p>
        </>
      ),
      confirmLabel: 'Reset tournament',
      tone: 'danger',
    });
    if (!ok) return;
    update(resetTournament);
    toast('Tournament reset.');
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Settings" description="Changes save automatically." />

      <Section title="Event">
        <Field label="Event name" hint="Shown large on the projector's welcome screen, with Bible Challenge underneath unless the name already includes it.">
          <input className="input" value={s.eventName} maxLength={80} onChange={(e) => set({ eventName: e.target.value })} />
        </Field>
      </Section>

      <Section title="Timer and sound">
        <div className="grid gap-4 sm:grid-cols-2">
          <DurationField label="Default timer duration" seconds={s.timerSeconds} min={10} max={1800} onChange={(v) => set({ timerSeconds: v })} />
          <NumberField
            label="Hint extension (seconds)"
            hint="Added to the clock when you reveal a hint. 0 to add none."
            value={s.hintSeconds}
            min={0}
            max={300}
            onChange={(v) => set({ hintSeconds: v })}
          />
        </div>
        <div className="mt-4 divide-y divide-line border-t border-line">
          <div className="py-3">
            <Toggle checked={s.sound} onChange={(v) => set({ sound: v })} label="Sound effects" description="Buzzer when time runs out and a chime for winners." />
          </div>
          <div className="py-3">
            <Toggle
              checked={s.warnings}
              onChange={(v) => set({ warnings: v })}
              label="Countdown warnings"
              description="A chime at 30 seconds and a tick for each of the last 10 seconds. Needs sound effects on."
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-2 pt-2">
          <span className="mr-1 self-center text-xs text-muted">Test:</span>
          {[
            ['Warning', 'warning'],
            ['Tick', 'tick'],
            ['Buzzer', 'buzzer'],
            ['Winner', 'win'],
          ].map(([label, key]) => (
            <button
              key={key}
              className="btn btn-sm"
              onClick={() => {
                unlockAudio();
                sounds[key]();
              }}
            >
              <Volume2 size={13} /> {label}
            </button>
          ))}
        </div>
      </Section>

      <Section title="Scripture difficulty per stage" description="Random draws use unused scriptures assigned to the stage with one of these difficulties.">
        <div className="divide-y divide-line">
          {STAGES.map(([stage, label]) => (
            <div key={stage} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <span className="text-sm font-medium">{label}</span>
              <div className="flex gap-4">
                {DIFFICULTIES.map((d) => (
                  <label key={d.value} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="accent-[var(--accent)]"
                      checked={s.stageDifficulty[stage].includes(d.value)}
                      onChange={() => toggleDifficulty(stage, d.value)}
                    />
                    {d.label}
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Finals">
        <div className="flex flex-wrap items-end gap-4">
          <NumberField label="Points needed to win" value={s.finalsTarget} min={1} max={5} onChange={(v) => set({ finalsTarget: v })} className="w-44" />
          <span className="pb-2.5 text-sm text-muted">Best of {s.finalsTarget * 2 - 1}</span>
        </div>
      </Section>

      <Section title="Appearance and atmosphere">
        <Segmented
          value={s.theme}
          onChange={(v) => set({ theme: v })}
          options={[
            {
              value: 'night',
              label: (
                <span className="flex items-center gap-2">
                  <Moon size={14} /> Midnight
                </span>
              ),
            },
            {
              value: 'snow',
              label: (
                <span className="flex items-center gap-2">
                  <Sun size={14} /> Snowy day
                </span>
              ),
            },
          ]}
        />
        <p className="mt-2 text-xs text-muted">Applies to the host console. The projector always uses Midnight.</p>
        <div className="mt-4 divide-y divide-line border-t border-line">
          <div className="py-3">
            <Toggle checked={s.snowfall} onChange={(v) => set({ snowfall: v })} label="Snowfall" description="Gentle snow on the console and the projector." />
          </div>
          <div className="py-3">
            <Toggle
              checked={s.music}
              onChange={(v) => {
                unlockAudio();
                set({ music: v });
              }}
              label="Background music"
              description="A soft music-box Silent Night from the host computer. It rests while the clock runs so teams can hear each other."
            />
          </div>
        </div>
        <p className="mt-2 text-xs text-faint">Animations are switched off automatically when the device asks for reduced motion.</p>
      </Section>

      <Section title="Data">
        <div className="flex flex-wrap gap-2">
          <button className="btn" onClick={exportProgress}>
            <Download size={16} /> Export tournament progress
          </button>
          <button className="btn" onClick={restore}>
            <Upload size={16} /> Restore from backup
          </button>
        </div>
        <div className="mt-6 rounded-2xl border border-berry/30 p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-berry">
            <TriangleAlert size={15} /> Reset
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="btn btn-danger" onClick={resetHistory}>
              <History size={16} /> Reset scripture history
            </button>
            <button className="btn btn-danger" onClick={resetAll}>
              Reset entire tournament
            </button>
          </div>
        </div>
      </Section>
    </div>
  );
}

function Section({ title, description, children }) {
  return (
    <Reveal as="section" className="panel mb-6 p-6 sm:p-8">
      <h2 className="font-display text-xl font-semibold">{title}</h2>
      {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      <div className="mt-6">{children}</div>
    </Reveal>
  );
}

/** Number input that only commits valid values, on blur or Enter. */
function NumberField({ label, hint, value, min, max, onChange, className }) {
  const [draft, setDraft] = useState(null);
  const commit = () => {
    if (draft === null) return;
    const n = Number.parseInt(draft, 10);
    if (Number.isFinite(n)) onChange(Math.min(max, Math.max(min, n)));
    setDraft(null);
  };
  return (
    <Field label={label} hint={hint} className={className}>
      <input
        className="input tabular"
        inputMode="numeric"
        value={draft ?? value}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && commit()}
      />
    </Field>
  );
}

function DurationField({ label, seconds, min, max, onChange }) {
  const m = Math.floor(seconds / 60);
  const sec = seconds % 60;
  const commit = (mins, secs) => {
    const total = Math.min(max, Math.max(min, mins * 60 + secs));
    onChange(total);
  };
  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex items-center gap-2">
        <input
          className="input tabular w-20"
          type="number"
          min={0}
          max={30}
          value={m}
          aria-label="Minutes"
          onChange={(e) => commit(Math.max(0, Number(e.target.value) || 0), sec)}
        />
        <span className="text-sm text-muted">min</span>
        <input
          className="input tabular w-20"
          type="number"
          min={0}
          max={59}
          step={5}
          value={sec}
          aria-label="Seconds"
          onChange={(e) => commit(m, Math.min(59, Math.max(0, Number(e.target.value) || 0)))}
        />
        <span className="text-sm text-muted">sec</span>
      </div>
      <span className="mt-1 block text-xs text-faint">Used for every new round.</span>
    </div>
  );
}
