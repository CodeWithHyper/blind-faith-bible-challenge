import { Check } from 'lucide-react';
import { GiftTag } from './festive.jsx';
import { matchNumbers, matchStage, nextMatchOf, roundLabel } from '../lib/tournament.js';

const CARD_W = 216;
const ROW_H = 36;
const CARD_H = ROW_H * 2 + 2; // two rows plus the card's top and bottom border
const COL_GAP = 56;
const SLOT = 112; // vertical space per first-round match
const HEAD = 40; // room for round titles

/**
 * Horizontal single-elimination bracket. Matches are placed absolutely so the
 * connector lines (SVG) line up exactly; the container scrolls sideways on small screens.
 */
export default function BracketView({ bracket, teamName, currentMatchId, onSelect }) {
  const firstRound = bracket.matches.filter((m) => m.round === 0).length;
  const numbers = matchNumbers(bracket);
  const height = firstRound * SLOT + HEAD;
  const colX = (r) => r * (CARD_W + COL_GAP);
  const centerY = (m) => HEAD + (m.index + 0.5) * SLOT * 2 ** m.round;
  const width = colX(bracket.rounds) + CARD_W;

  const final = bracket.matches.find((m) => m.round === bracket.rounds - 1);

  return (
    <div className="glass overflow-x-auto rounded-3xl">
      <div className="relative m-6" style={{ width, height }}>
        {/* round titles */}
        {Array.from({ length: bracket.rounds }, (_, r) => (
          <div key={r} className="absolute top-0 text-xs font-medium text-muted" style={{ left: colX(r), width: CARD_W }}>
            {roundLabel(bracket.rounds, r)}
          </div>
        ))}
        <div className="absolute top-0 text-xs font-medium text-gold" style={{ left: colX(bracket.rounds), width: CARD_W }}>
          Champion
        </div>

        {/* connectors */}
        <svg className="pointer-events-none absolute inset-0" width={width} height={height} aria-hidden="true">
          {bracket.matches.map((m) => {
            const next = nextMatchOf(bracket, m);
            const x1 = colX(m.round) + CARD_W;
            const y1 = centerY(m);
            const x2 = next ? colX(next.round) : colX(bracket.rounds);
            const y2 = next ? centerY(next) : y1;
            const xm = x1 + COL_GAP / 2;
            const won = Boolean(m.winner);
            return (
              <path
                key={m.id}
                d={`M ${x1} ${y1} H ${xm} V ${y2} H ${x2}`}
                fill="none"
                stroke={won ? 'var(--pine)' : 'var(--line-strong)'}
                strokeWidth={won ? 2 : 1.25}
              />
            );
          })}
        </svg>

        {bracket.matches.map((m) => (
          <MatchCard
            key={m.id}
            match={m}
            number={numbers[m.id]}
            isFinal={matchStage(bracket, m) === 'final'}
            teamName={teamName}
            current={m.id === currentMatchId}
            onSelect={onSelect}
            style={{ left: colX(m.round), top: centerY(m) - CARD_H / 2 }}
          />
        ))}

        {/* champion */}
        {bracket.championId ? (
          <div className="absolute flex items-center" style={{ left: colX(bracket.rounds), top: centerY(final) - 20, width: CARD_W, height: 40 }}>
            <GiftTag tone="gold" tilt={-3} className="font-display text-lg font-semibold">
              <span className="max-w-40 truncate">{teamName(bracket.championId)}</span>
            </GiftTag>
          </div>
        ) : (
          <div
            className="absolute flex items-center rounded-xl border border-dashed border-line-strong px-4 text-sm text-faint"
            style={{ left: colX(bracket.rounds), top: centerY(final) - 20, width: CARD_W, height: 40 }}
          >
            To be decided
          </div>
        )}
      </div>
    </div>
  );
}

function MatchCard({ match, number, isFinal, teamName, current, onSelect, style }) {
  const rows = [
    ['a', match.a],
    ['b', match.b],
  ];
  const interactive = !match.bye && (match.a || match.b);
  return (
    <div className="absolute" style={{ ...style, width: CARD_W }}>
      {number && (
        <div className="absolute -top-5 left-0 text-xs text-faint">
          Match {number}
          {current && <span className="ml-1.5 text-accent">· In arena</span>}
        </div>
      )}
      <button
        type="button"
        disabled={!interactive}
        onClick={() => onSelect(match)}
        className={`block w-full overflow-hidden rounded-xl border bg-solid/80 text-left transition-[border-color,translate] duration-200 hover:-translate-y-px ${
          current ? 'border-accent ring-4 ring-accent/15' : 'border-line-strong'
        } ${interactive ? 'hover:border-accent' : 'cursor-default'} ${match.bye ? 'opacity-70' : ''}`}
        style={{ height: CARD_H }}
      >
        {rows.map(([slot, id], i) => {
          const won = match.winner && match.winner === id;
          const lost = match.winner && id && match.winner !== id;
          const label = id ? teamName(id) : match.bye && i === 1 ? 'Bye' : 'TBD';
          return (
            <div
              key={slot}
              className={`flex items-center gap-2 px-2.5 ${i === 0 ? 'border-b border-line' : ''} ${won ? 'bg-pine-soft' : ''}`}
              style={{ height: ROW_H }}
            >
              <span
                className={`min-w-0 flex-1 truncate text-sm ${
                  won ? 'font-medium text-ink' : lost ? 'text-faint line-through' : id ? 'text-ink' : 'text-faint'
                }`}
              >
                {label}
              </span>
              {isFinal && id && (match.scores.a || match.scores.b || match.winner) ? (
                <span className={`tabular text-sm ${won ? 'font-medium text-pine' : 'text-muted'}`}>{match.scores[slot]}</span>
              ) : null}
              {won && !isFinal && <Check size={16} className="text-pine" strokeWidth={2} />}
            </div>
          );
        })}
      </button>
    </div>
  );
}
