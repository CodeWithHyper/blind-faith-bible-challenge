import { Eye, Hand } from 'lucide-react';

export const ROLES = [
  {
    icon: Hand,
    name: 'Page Turner',
    points: ['Wears a blindfold', 'Holds and turns the pages of a physical Bible', "Follows the Guide's spoken instructions"],
  },
  {
    icon: Eye,
    name: 'Guide',
    points: ['Stands beside the Page Turner and can see the Bible', 'Gives spoken instructions only', 'Keeps both hands behind their back'],
  },
];

export const ROLE_NOTE = 'Partners stand side by side with no physical contact. Either player may take either role.';

export const STANDARD_STEPS = [
  'The host announces a book, chapter and verse.',
  'Every team starts with their Bible closed.',
  'The Page Turner searches while the Guide talks them to the page.',
  'Once found, the Guide reads the verse aloud.',
  'The first team to find and correctly read the verse wins the match.',
];

export const SEMIFINAL_NOTE = 'Semifinals follow the same rules with harder, less familiar references. One round, winner advances.';

export const FINAL_STEPS = [
  'The host reads a verse aloud without saying where it is found.',
  'The Guide works out the book, chapter and verse.',
  'The Page Turner, still blindfolded, finds it from the Guide’s instructions.',
  'The Guide announces the reference, then reads the verse from the Bible.',
  'Each correct round earns one point, and partners switch roles every round.',
];

/** Roles + elimination rules, laid out for either the host page or the projector. */
export function RoleCards({ large, center = false }) {
  return (
    <div className={`grid gap-4 ${large ? 'md:grid-cols-2 md:gap-[2vw]' : 'sm:grid-cols-2'}`}>
      {ROLES.map((r) => (
        <div key={r.name} className={`glass rounded-3xl ${large ? 'px-[2.4vw] py-[2.2vh]' : 'p-6'}`}>
          <div className={`flex items-center gap-3 font-display font-semibold ${center ? 'justify-center' : ''} ${large ? 'text-[clamp(1.2rem,min(2.3vw,4vh),3rem)]' : 'text-lg'}`}>
            <r.icon size={large ? '1.05em' : 18} className="text-gold" />
            {r.name}
          </div>
          <ul className={`text-muted ${large ? 'mt-[1vh] space-y-[0.4vh] text-[clamp(0.95rem,min(1.6vw,2.9vh),2.2rem)] leading-snug' : 'mt-4 space-y-2 text-sm'}`}>
            {r.points.map((p) => (
              <li key={p} className={center ? '' : 'flex gap-3'}>
                {!center && <span className="mt-[0.6em] h-1 w-1 shrink-0 rounded-full bg-current" />}
                {p}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function StepList({ steps, large, center = false }) {
  const badge = `items-center justify-center rounded-full border border-gold/40 bg-gold-soft font-display tabular font-semibold text-gold ${
    large ? 'h-[1.5em] w-[1.5em] text-[0.75em]' : 'h-6 w-6 text-xs'
  }`;
  return (
    <ol className={large ? 'space-y-[0.9vh] text-[clamp(1rem,min(1.9vw,3.3vh),2.6rem)] leading-snug' : 'space-y-3 text-sm'}>
      {steps.map((s, i) =>
        center ? (
          // The number sits inline with its sentence, so each line centres as one piece.
          <li key={s} className="text-center">
            <span className={`mr-[0.6em] inline-flex -translate-y-[0.1em] align-middle ${badge}`}>{i + 1}</span>
            {s}
          </li>
        ) : (
          <li key={s} className="flex gap-4">
            <span className={`flex shrink-0 ${badge}`}>{i + 1}</span>
            <span>{s}</span>
          </li>
        ),
      )}
    </ol>
  );
}
