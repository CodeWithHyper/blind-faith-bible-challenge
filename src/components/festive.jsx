import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePrefersReducedMotion } from '../hooks.js';

/** Small seeded random generator, so decorations look hand placed but never reshuffle. */
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function quad(p0, c, p1, t) {
  const u = 1 - t;
  return u * u * p0 + 2 * u * t * c + t * t * p1;
}

// ---------- String lights ----------

const BULBS = [
  ['#ff5a6e', '#ffd0d6'], // red
  ['#ffd25e', '#fff3c4'], // gold
  ['#5fd08f', '#d2f6e0'], // green
  ['#fff1c9', '#ffffff'], // warm white
];

const W = 1200;
const SCALLOPS = 5;

/**
 * A string of Christmas lights strung in scallops across the top of a screen.
 * The wire is a static SVG; each bulb is an HTML element, so its twinkle is a
 * compositor-only opacity animation instead of a repaint of the whole drawing.
 */
export function StringLights({ className = '', twinkle = true }) {
  const seg = W / SCALLOPS;
  const top = 6;
  const sag = 48;
  const H = 96;

  const bulbs = [];
  for (let s = 0; s < SCALLOPS; s++) {
    const x0 = s * seg;
    const x1 = x0 + seg;
    [0.22, 0.5, 0.78].forEach((t, k) => {
      const i = s * 3 + k;
      bulbs.push({
        i,
        x: quad(x0, x0 + seg / 2, x1, t),
        y: quad(top, sag, top, t),
        color: i % BULBS.length,
        tilt: (i % 2 ? 1 : -1) * (6 + (i % 3) * 3),
      });
    });
  }
  const wire = Array.from({ length: SCALLOPS }, (_, s) => {
    const x0 = s * seg;
    return `${s === 0 ? `M ${x0} ${top}` : ''} Q ${x0 + seg / 2} ${sag} ${x0 + seg} ${top}`;
  }).join(' ');

  // Each bulb box is 68 x 80 units: glow circle on top, cap starting 12 units down.
  return (
    <div className={`${/\b(absolute|fixed)\b/.test(className) ? '' : 'relative'} ${className}`} style={{ aspectRatio: `${W} / ${H}` }} aria-hidden="true">
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
        <path d={wire} fill="none" stroke="#2d4a3c" strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
      {bulbs.map((b) => {
        const [c, light] = BULBS[b.color];
        return (
          <div
            key={b.i}
            className="absolute"
            style={{
              left: `${(b.x / W) * 100}%`,
              top: `${((b.y - 12) / H) * 100}%`,
              width: `${(68 / W) * 100}%`,
              aspectRatio: '68 / 80',
              transform: `translateX(-50%) rotate(${b.tilt}deg)`,
              transformOrigin: '50% 15%',
            }}
          >
            <div
              className={`absolute inset-0 ${twinkle ? 'twinkle' : ''}`}
              style={twinkle ? { animationDelay: `${((b.i * 1.3) % 4).toFixed(2)}s`, animationDuration: `${3.2 + (b.i % 3) * 0.9}s` } : undefined}
            >
              <span
                className="absolute rounded-full"
                style={{ left: 0, top: 0, width: '100%', height: '85%', background: `radial-gradient(circle, ${c}b3 0%, ${c}38 45%, transparent 70%)` }}
              />
              <span
                className="absolute rounded-[50%]"
                style={{ left: '38.2%', top: '26.9%', width: '23.5%', height: '31.25%', background: `radial-gradient(circle at 40% 35%, ${light}, ${c} 75%)` }}
              />
              <span className="absolute rounded-[50%] bg-white/55" style={{ left: '31.5%', top: '31.25%', width: '5.9%', height: '10%' }} />
            </div>
            <span className="absolute rounded-[2px] bg-[#b8962e]" style={{ left: '43.4%', top: '15%', width: '13.2%', height: '12.5%' }} />
          </div>
        );
      })}
    </div>
  );
}

// ---------- Pine branch ----------

const NEEDLES = ['#0d4426', '#135530', '#165b33', '#1d6c3e', '#28804e'];

function needlesAlong(rand, p0, c, p1, maxLen, steps, out) {
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const x = quad(p0[0], c[0], p1[0], t);
    const y = quad(p0[1], c[1], p1[1], t);
    const dx = 2 * (1 - t) * (c[0] - p0[0]) + 2 * t * (p1[0] - c[0]);
    const dy = 2 * (1 - t) * (c[1] - p0[1]) + 2 * t * (p1[1] - c[1]);
    const a = Math.atan2(dy, dx);
    const len = maxLen * (1 - 0.45 * t) * (0.8 + rand() * 0.35);
    for (const side of [-1, 1]) {
      const spread = ((48 + rand() * 18) * Math.PI * side) / 180;
      out.push({
        x1: x,
        y1: y,
        x2: x + Math.cos(a + spread) * len,
        y2: y + Math.sin(a + spread) * len,
        c: NEEDLES[Math.floor(rand() * NEEDLES.length)],
      });
    }
  }
}

/**
 * A fir branch drawn needle by needle, reaching in from the top-left corner.
 * `flip` mirrors it for the right-hand corner.
 */
export function PineBranch({ className = '', flip = false, seed = 7, berries = true, style }) {
  const id = useId().replace(/:/g, '');
  const { stems, needles } = useMemo(() => {
    const rand = seeded(seed);
    const out = [];
    const main = [
      [-10, 18],
      [190, 30],
      [380, 140],
    ];
    const twigs = [
      [main[0], [70, 70], [120, 120], 0.6],
      [[150, 34], [210, 10], [270, 22], 0.5],
      [[230, 62], [250, 120], [240, 170], 0.55],
      [[300, 92], [350, 90], [400, 84], 0.45],
    ];
    twigs.forEach(([p0, c, p1, scale]) => needlesAlong(rand, p0, c, p1, 30 * scale + 8, 16, out));
    needlesAlong(rand, main[0], main[1], main[2], 34, 40, out);
    // Darker needles first so the lighter ones sit on top, like light catching the tips.
    out.sort((a, b) => NEEDLES.indexOf(a.c) - NEEDLES.indexOf(b.c));
    return { stems: [main, ...twigs.map(([p0, c, p1]) => [p0, c, p1])], needles: out };
  }, [seed]);

  return (
    <svg
      viewBox="0 0 420 200"
      className={className}
      style={{ ...style, transform: flip ? 'scaleX(-1)' : undefined }}
      aria-hidden="true"
      fill="none"
    >
      <defs>
        <radialGradient id={`${id}-berry`} cx="35%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#ff8b9b" />
          <stop offset="55%" stopColor="#c41e3a" />
          <stop offset="100%" stopColor="#6e0f20" />
        </radialGradient>
      </defs>
      {stems.map(([p0, c, p1], i) => (
        <path key={i} d={`M ${p0[0]} ${p0[1]} Q ${c[0]} ${c[1]} ${p1[0]} ${p1[1]}`} stroke="#3e2c1c" strokeWidth={i === 0 ? 4 : 2.5} strokeLinecap="round" />
      ))}
      {needles.map((n, i) => (
        <line key={i} x1={n.x1} y1={n.y1} x2={n.x2} y2={n.y2} stroke={n.c} strokeWidth="2.6" strokeLinecap="round" />
      ))}
      {berries && (
        <g>
          {[
            [176, 58, 7],
            [190, 66, 6.5],
            [178, 73, 6],
          ].map(([cx, cy, r], i) => (
            <circle key={i} cx={cx} cy={cy} r={r} fill={`url(#${id}-berry)`} />
          ))}
        </g>
      )}
    </svg>
  );
}

// ---------- Ornaments ----------

const BAUBLES = {
  red: ['#ff8b9b', '#c41e3a', '#5e0c1b'],
  gold: ['#fff3c4', '#d4af37', '#6e5410'],
  green: ['#8fe6b2', '#1f7a46', '#0a3520'],
  cream: ['#ffffff', '#f3e6cc', '#9c8a6a'],
};

/**
 * A glass bauble hanging on a thread. `size` is its width in any CSS unit and `drop` is
 * the thread length as a multiple of that width. It sways gently unless motion is reduced.
 */
export function Ornament({ color = 'red', size = 56, drop = 1, delay = 0, duration = 6, className = '', style }) {
  const id = useId().replace(/:/g, '');
  const [hi, mid, lo] = BAUBLES[color] ?? BAUBLES.red;
  const r = 50;
  const string = Math.round(drop * 104);
  const h = string + 18 + r * 2 + 4;
  return (
    <div
      className={`sway pointer-events-none ${className}`}
      style={{ width: size, animationDelay: `${delay}s`, animationDuration: `${duration}s`, ...style }}
      aria-hidden="true"
    >
      <svg viewBox={`0 0 104 ${h}`} width="100%" style={{ display: 'block', overflow: 'visible' }}>
        <defs>
          <radialGradient id={`${id}-ball`} cx="36%" cy="32%" r="72%">
            <stop offset="0%" stopColor={hi} />
            <stop offset="45%" stopColor={mid} />
            <stop offset="100%" stopColor={lo} />
          </radialGradient>
          <linearGradient id={`${id}-cap`} x1="0" x2="1">
            <stop offset="0%" stopColor="#8a6d12" />
            <stop offset="50%" stopColor="#f3d98a" />
            <stop offset="100%" stopColor="#8a6d12" />
          </linearGradient>
        </defs>
        <line x1="52" y1="0" x2="52" y2={string + 4} stroke="#d4af37" strokeOpacity="0.7" strokeWidth="1.5" />
        <circle cx="52" cy={string + 4} r="4" fill="none" stroke="#d4af37" strokeWidth="1.5" />
        <rect x="42" y={string + 6} width="20" height="12" rx="3" fill={`url(#${id}-cap)`} />
        <circle cx="52" cy={string + 18 + r} r={r} fill={`url(#${id}-ball)`} />
        <ellipse cx="52" cy={string + 18 + r} rx={r} ry={r * 0.22} fill="none" stroke="#f3d98a" strokeOpacity="0.55" strokeWidth="2" />
        <ellipse cx="36" cy={string + 18 + r * 0.62} rx="10" ry="16" transform={`rotate(28 36 ${string + 18 + r * 0.62})`} fill="#fff" opacity="0.35" />
      </svg>
    </div>
  );
}

// ---------- Stars ----------

/** A scatter of tiny twinkling stars for night skies. */
export function StarField({ count = 40, seed = 3, className = '' }) {
  const stars = useMemo(() => {
    const rand = seeded(seed);
    return Array.from({ length: count }, () => ({
      left: rand() * 100,
      top: rand() * 100,
      size: 1 + rand() * 2.2,
      delay: rand() * 5,
      dur: 3 + rand() * 4,
      gold: rand() < 0.3,
    }));
  }, [count, seed]);
  return (
    <div className={`pointer-events-none absolute ${className}`} aria-hidden="true">
      {stars.map((s, i) => (
        <span
          key={i}
          className="twinkle absolute rounded-full"
          style={{
            left: `${s.left}%`,
            top: `${s.top}%`,
            width: s.size,
            height: s.size,
            background: s.gold ? '#f3d98a' : '#fff8ea',
            boxShadow: `0 0 ${s.size * 3}px ${s.gold ? 'rgb(212 175 55 / 0.8)' : 'rgb(255 244 227 / 0.7)'}`,
            animationDelay: `${s.delay}s`,
            animationDuration: `${s.dur}s`,
          }}
        />
      ))}
    </div>
  );
}

/** A faceted gold star for the champion, two tones per arm like folded foil. */
export function Star({ className = '' }) {
  const cx = 100;
  const cy = 104;
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = ((-90 + i * 36) * Math.PI) / 180;
    const r = i % 2 ? 40 : 96;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
      {pts.map((p, i) => {
        const q = pts[(i + 1) % 10];
        return (
          <polygon
            key={i}
            points={`${cx},${cy} ${p[0]},${p[1]} ${q[0]},${q[1]}`}
            fill={i % 2 ? '#b8901f' : '#f3d98a'}
            stroke={i % 2 ? '#b8901f' : '#f3d98a'}
            strokeWidth="0.6"
            strokeLinejoin="round"
          />
        );
      })}
    </svg>
  );
}

// ---------- Gift tag ----------

/**
 * A paper gift tag with a punched hole and a red string.
 * Sized in em, so it scales with the font size it is given.
 */
export function GiftTag({ children, tone = 'kraft', tilt = 0, className = '', shadow = true }) {
  const paper = tone === 'gold' ? 'linear-gradient(160deg, #f6dc8c, #d4af37)' : 'linear-gradient(160deg, #fffaf0, #f3e3c3)';
  const hole = 'radial-gradient(circle at 0.62em 50%, transparent 0.12em, #000 calc(0.12em + 0.5px))';
  return (
    <span
      className={`relative ml-[1em] inline-flex align-middle ${className}`}
      style={{
        transform: tilt ? `rotate(${tilt}deg)` : undefined,
        filter: shadow ? 'drop-shadow(0 0.08em 0.2em rgb(0 0 0 / 0.35))' : undefined,
      }}
    >
      <span
        className="relative inline-flex items-center"
        style={{
          background: paper,
          color: 'var(--tag-ink)',
          padding: '0.28em 0.6em 0.3em 1.2em',
          borderRadius: '0 0.14em 0.14em 0',
          clipPath: 'polygon(0.5em 0, 100% 0, 100% 100%, 0.5em 100%, 0 calc(100% - 0.5em), 0 0.5em)',
          WebkitMaskImage: hole,
          maskImage: hole,
        }}
      >
        <span
          aria-hidden="true"
          className="absolute rounded-full"
          style={{ left: '0.42em', top: 'calc(50% - 0.2em)', width: '0.4em', height: '0.4em', border: '0.045em solid rgb(58 41 19 / 0.28)' }}
        />
        {children}
      </span>
      <svg
        aria-hidden="true"
        viewBox="0 0 19 12"
        className="pointer-events-none absolute"
        style={{ left: '-1.18em', top: 'calc(50% - 1em)', width: '1.9em', height: '1.2em', overflow: 'visible' }}
      >
        <path d="M18 10 C 12 11.5, 5.5 10, 6 5.5 S 3 0.8, 0.5 0.6" fill="none" stroke="#c41e3a" strokeWidth="0.9" strokeLinecap="round" />
      </svg>
    </span>
  );
}

// ---------- Gift opening ----------

function Bow({ className }) {
  return (
    <svg viewBox="0 0 120 64" className={className} aria-hidden="true">
      <path d="M60 46 C 34 70, 0 52, 10 30 C 18 12, 44 22, 60 42 Z" fill="#e8c766" stroke="#b8901f" strokeWidth="3" />
      <path d="M60 46 C 86 70, 120 52, 110 30 C 102 12, 76 22, 60 42 Z" fill="#e8c766" stroke="#b8901f" strokeWidth="3" />
      <path d="M58 46 L 40 64 M62 46 L 80 64" stroke="#b8901f" strokeWidth="6" strokeLinecap="round" />
      <circle cx="60" cy="44" r="10" fill="#f3d98a" stroke="#b8901f" strokeWidth="3" />
    </svg>
  );
}

/**
 * A wrapped present that wiggles, pops its lid and releases what's inside.
 * Change the `key` to open it again. With reduced motion the content just appears.
 */
export function GiftReveal({ children, size, className = '' }) {
  return (
    <div className={`gift ${className}`} style={size ? { '--gift': size } : undefined}>
      <span className="gift-glow" aria-hidden="true" />
      <div className="gift-stage" aria-hidden="true">
        <div className="gift-body" />
        <div className="gift-lid">
          <Bow className="gift-bow" />
        </div>
      </div>
      <div className="gift-content">{children}</div>
    </div>
  );
}

// ---------- Snow ----------

/**
 * Gentle falling snow on a canvas. Larger flakes fall faster, so the snow has depth.
 * Pauses with the tab (requestAnimationFrame) and renders nothing when motion is reduced.
 */
export function Snowfall({ density = 1, className = 'fixed inset-0 z-0' }) {
  const ref = useRef(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (reduced) return undefined;
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return undefined;
    const color = getComputedStyle(canvas).getPropertyValue('--snow').trim() || '255, 255, 255';
    const dpr = 1; // soft round flakes don't need retina sharpness, and it halves the pixels to clear
    let w = 0;
    let h = 0;
    let flakes = [];
    let raf = 0;
    let last = performance.now();

    const make = (anywhere) => ({
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : -8,
      r: 0.8 + Math.random() ** 2 * 2.8,
      vy: 16 + Math.random() * 26,
      phase: Math.random() * Math.PI * 2,
      sway: 6 + Math.random() * 16,
      a: 0.3 + Math.random() * 0.55,
    });

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(240, Math.round(((w * h) / 16000) * density));
      flakes = Array.from({ length: n }, () => make(true));
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.vy * dt * (0.5 + f.r / 3);
        f.phase += dt * 0.7;
        if (f.y > h + 8) Object.assign(f, make(false));
        ctx.beginPath();
        ctx.fillStyle = `rgba(${color}, ${f.a})`;
        ctx.arc(f.x + Math.sin(f.phase) * f.sway, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [reduced, density]);

  if (reduced) return null;
  return <canvas ref={ref} aria-hidden="true" className={`pointer-events-none h-full w-full ${className}`} />;
}

// ---------- Scroll reveal ----------

/** Fades its content in the first time it scrolls into view. */
export function Reveal({ as: Tag = 'div', className = '', delay = 0, children, ...rest }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.06, rootMargin: '0px 0px -32px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref} className={`reveal ${visible ? 'is-visible' : ''} ${className}`} style={delay ? { transitionDelay: `${delay}ms` } : undefined} {...rest}>
      {children}
    </Tag>
  );
}

// ---------- Confetti ----------

const CONFETTI = ['#ff5a6e', '#ffd25e', '#5fd08f', '#fff1c9', '#d4af37'];

/** One burst of confetti that falls once. Change burstKey to fire it again. */
export function Confetti({ burstKey, count = 110, delay = 0 }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const size = 0.5 + Math.random() * 0.6;
        return {
          left: Math.random() * 100,
          w: size,
          h: Math.random() < 0.3 ? size : size * 0.45,
          round: Math.random() < 0.25,
          color: CONFETTI[i % CONFETTI.length],
          dur: 2.8 + Math.random() * 1.8,
          delay: delay + Math.random() * 0.6,
          dx: (Math.random() - 0.5) * 24,
          rot: (Math.random() - 0.5) * 900,
        };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [burstKey, count, delay],
  );

  return createPortal(
    <div key={burstKey} className="pointer-events-none fixed inset-0 z-40 overflow-hidden" aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="confetti-piece"
          style={{
            left: `${p.left}%`,
            width: `${p.w}vw`,
            height: `${p.h}vw`,
            borderRadius: p.round ? '50%' : '0.08vw',
            background: p.color,
            '--dur': `${p.dur}s`,
            '--delay': `${p.delay}s`,
            '--dx': `${p.dx}vw`,
            '--rot': `${p.rot}deg`,
          }}
        />
      ))}
    </div>,
    document.body,
  );
}
