import { Eye, Hand } from 'lucide-react';
import { formatClock, timerTone } from '../lib/timer.js';

const toneClass = {
  normal: 'text-ink',
  warning: 'text-amber',
  danger: 'text-berry',
  expired: 'text-berry',
};

/**
 * Large countdown digits that turn amber at 30s and red at 10s.
 * Each character sits in a fixed-width cell so the display face doesn't jitter as it counts.
 */
export function Clock({ ms, expired, className = '' }) {
  const tone = timerTone(ms, expired);
  const text = formatClock(ms);
  return (
    <span className={`inline-flex font-display font-semibold ${toneClass[tone]} ${className}`} aria-label={text}>
      {[...text].map((ch, i) => (
        <span key={i} aria-hidden="true" className={`text-center ${ch === ':' ? 'w-[0.3em]' : 'w-[0.62em]'}`}>
          {ch}
        </span>
      ))}
    </span>
  );
}

export function timerToneLabel(ms, expired) {
  const tone = timerTone(ms, expired);
  if (tone === 'expired') return "Time's up";
  if (tone === 'danger') return 'Final seconds';
  if (tone === 'warning') return 'Under 30 seconds';
  return null;
}

/** Page Turner / Guide lines for a team. */
export function RoleLines({ roles, large = false, center = false }) {
  const text = large ? 'text-xl md:text-2xl' : 'text-sm';
  const icon = large ? 22 : 15;
  return (
    <div className={`space-y-1 ${text}`}>
      <div className={`flex items-center gap-2 ${center ? 'justify-center' : ''}`}>
        <Hand size={icon} className="shrink-0 text-muted" strokeWidth={1.75} />
        <span className="text-muted">Page Turner</span>
        <span className="truncate font-medium">{roles.turner || '—'}</span>
      </div>
      <div className={`flex items-center gap-2 ${center ? 'justify-center' : ''}`}>
        <Eye size={icon} className="shrink-0 text-muted" strokeWidth={1.75} />
        <span className="text-muted">Guide</span>
        <span className="truncate font-medium">{roles.guide || '—'}</span>
      </div>
    </div>
  );
}

/** "Bible Challenge" sits under the event name unless the name already says it. */
export const showTagline = (eventName) => !/bible challenge/i.test(eventName ?? '');

export function openPresentation() {
  const url = `${window.location.pathname}${window.location.search}#/present`;
  const win = window.open(url, 'blind-faith-presentation', 'popup,width=1280,height=720');
  win?.focus();
}

export const stageTitle = {
  elimination: 'Elimination',
  semifinal: 'Semifinals',
  final: 'Finals',
};
