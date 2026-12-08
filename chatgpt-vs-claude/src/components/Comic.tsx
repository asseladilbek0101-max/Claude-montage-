import React from 'react';
import {C, FONT} from '../theme';
import {clamp, osc, spr} from '../anim';

/** Shared SVG defs: halftone dot patterns and gradient masks. Render once inside the main <svg>. */
export const ComicDefs: React.FC = () => (
  <defs>
    {[
      ['ht-dark', 'rgba(23,18,15,0.16)', 16, 3.4],
      ['ht-dark-s', 'rgba(23,18,15,0.12)', 11, 2.2],
      ['ht-light', 'rgba(255,255,255,0.35)', 16, 3.4],
      ['ht-warm', 'rgba(232,71,44,0.22)', 18, 4.2],
      ['ht-night', 'rgba(255,255,255,0.09)', 14, 2.6],
    ].map(([id, fill, size, r]) => (
      <pattern
        key={id as string}
        id={id as string}
        width={size as number}
        height={size as number}
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(45)"
      >
        <circle cx={(size as number) / 2} cy={(size as number) / 2} r={r as number} fill={fill as string} />
      </pattern>
    ))}
    <linearGradient id="fade-down" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#fff" stopOpacity="0" />
      <stop offset="1" stopColor="#fff" stopOpacity="1" />
    </linearGradient>
    <linearGradient id="fade-up" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stopColor="#fff" stopOpacity="0" />
      <stop offset="1" stopColor="#fff" stopOpacity="1" />
    </linearGradient>
    <mask id="m-fade-down" maskContentUnits="objectBoundingBox">
      <rect width="1" height="1" fill="url(#fade-down)" />
    </mask>
    <mask id="m-fade-up" maskContentUnits="objectBoundingBox">
      <rect width="1" height="1" fill="url(#fade-up)" />
    </mask>
    <radialGradient id="lamp-glow">
      <stop offset="0" stopColor="#FFE08A" stopOpacity="0.75" />
      <stop offset="1" stopColor="#FFE08A" stopOpacity="0" />
    </radialGradient>
  </defs>
);

/** Halftone overlay that fades in toward the bottom of a rect. */
export const Halftone: React.FC<{x?: number; y?: number; w: number; h: number; id?: string; fade?: 'down' | 'up' | 'none'}> = ({
  x = 0,
  y = 0,
  w,
  h,
  id = 'ht-dark',
  fade = 'down',
}) => (
  <rect x={x} y={y} width={w} height={h} fill={`url(#${id})`} mask={fade === 'none' ? undefined : `url(#m-fade-${fade})`} />
);

/** Comic text with a thick ink outline (paint-order stroke). */
export const InkText: React.FC<{
  x: number;
  y: number;
  size: number;
  fill?: string;
  stroke?: number;
  anchor?: 'start' | 'middle' | 'end';
  italic?: boolean;
  children: React.ReactNode;
  rotate?: number;
  spacing?: number;
}> = ({x, y, size, fill = C.white, stroke, anchor = 'middle', italic, children, rotate = 0, spacing = 0}) => (
  <text
    x={x}
    y={y}
    fontFamily={FONT}
    fontWeight={900}
    fontStyle={italic ? 'italic' : 'normal'}
    fontSize={size}
    textAnchor={anchor}
    dominantBaseline="central"
    fill={fill}
    stroke={C.ink}
    strokeWidth={stroke ?? size * 0.16}
    strokeLinejoin="round"
    paintOrder="stroke fill"
    letterSpacing={spacing}
    transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined}
  >
    {children}
  </text>
);

/** Black plate with white bold label: "БҰРЫН" / "БҮГІН". */
export const Plate: React.FC<{x: number; y: number; text: string; size?: number; color?: string; textColor?: string}> = ({
  x,
  y,
  text,
  size = 44,
  color = C.ink,
  textColor = C.white,
}) => {
  const w = text.length * size * 0.74 + size * 1.0;
  const h = size * 1.45;
  return (
    <g transform={`translate(${x} ${y}) rotate(-2)`}>
      <rect x={6} y={6} width={w} height={h} rx={10} fill="rgba(0,0,0,0.25)" />
      <rect x={0} y={0} width={w} height={h} rx={10} fill={color} stroke={C.white} strokeWidth={4} />
      <text
        x={w / 2}
        y={h / 2 + 2}
        fontFamily={FONT}
        fontWeight={900}
        fontSize={size}
        textAnchor="middle"
        dominantBaseline="central"
        fill={textColor}
        letterSpacing={2}
      >
        {text}
      </text>
    </g>
  );
};

/** Spiky starburst polygon. */
export const burstPath = (r1: number, r2: number, spikes = 14, jitter = 0.18, seed = 1) => {
  const pts: string[] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i / (spikes * 2)) * Math.PI * 2;
    const rnd = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
    const j = 1 + (rnd - Math.floor(rnd) - 0.5) * jitter;
    const r = (i % 2 === 0 ? r1 : r2) * j;
    pts.push(`${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`);
  }
  return `M ${pts.join(' L ')} Z`;
};

export const Burst: React.FC<{x: number; y: number; r: number; fill?: string; spikes?: number; rot?: number; seed?: number; scale?: number}> = ({
  x,
  y,
  r,
  fill = C.yellow,
  spikes = 14,
  rot = 0,
  seed = 1,
  scale = 1,
}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${scale})`}>
    <path d={burstPath(r, r * 0.68, spikes, 0.22, seed)} fill={fill} stroke={C.ink} strokeWidth={7} strokeLinejoin="round" />
  </g>
);

/** Onomatopoeia burst ("ПОП!") that pops in at `at`. */
export const SfxWord: React.FC<{frame: number; at: number; x: number; y: number; text: string; r?: number; fill?: string; color?: string; rot?: number; life?: number}> = ({
  frame,
  at,
  x,
  y,
  text,
  r = 90,
  fill = C.yellow,
  color = C.red,
  rot = -8,
  life = 26,
}) => {
  if (frame < at || frame > at + life) return null;
  const s = spr(frame, at, 9, 260);
  const out = clamp((frame - (at + life - 6)) / 6);
  const k = s * (1 - out);
  return (
    <g transform={`translate(${x} ${y}) scale(${k}) rotate(${rot + osc(frame, 14, 2)})`}>
      <path d={burstPath(r, r * 0.66, 12, 0.25, text.length)} fill={fill} stroke={C.ink} strokeWidth={6} strokeLinejoin="round" />
      <InkText x={0} y={2} size={r * 0.5} fill={color} italic stroke={r * 0.1}>
        {text}
      </InkText>
    </g>
  );
};

/** Speech / thought bubble with a tail toward (tx, ty) in local coords. */
export const Bubble: React.FC<{x: number; y: number; w: number; h: number; tx: number; ty: number; fill?: string; children?: React.ReactNode; scale?: number}> = ({
  x,
  y,
  w,
  h,
  tx,
  ty,
  fill = C.white,
  children,
  scale = 1,
}) => {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const bx = clamp(tx, x + w * 0.25, x + w * 0.75);
  const by = ty > cy ? y + h - 4 : y + 4;
  return (
    <g transform={`translate(${cx} ${cy}) scale(${scale}) translate(${-cx} ${-cy})`}>
      <path d={`M ${bx - 22} ${by} L ${tx} ${ty} L ${bx + 22} ${by} Z`} fill={fill} stroke={C.ink} strokeWidth={6} strokeLinejoin="round" />
      <rect x={x} y={y} width={w} height={h} rx={Math.min(h, w) * 0.42} fill={fill} stroke={C.ink} strokeWidth={6} />
      <path d={`M ${bx - 19} ${by + (ty > cy ? -4 : 4)} L ${bx + 19} ${by + (ty > cy ? -4 : 4)}`} stroke={fill} strokeWidth={9} />
      {children}
    </g>
  );
};

/** Little four-point sparkles around a centre. */
export const Sparkles: React.FC<{frame: number; at: number; x: number; y: number; spread?: number; color?: string; n?: number}> = ({
  frame,
  at,
  x,
  y,
  spread = 140,
  color = C.yellow,
  n = 6,
}) => {
  if (frame < at) return null;
  return (
    <g>
      {Array.from({length: n}).map((_, i) => {
        const a = (i / n) * Math.PI * 2 + 0.4;
        const d = frame - at - i * 2;
        if (d < 0) return null;
        const life = (d % 30) / 30;
        const s = Math.sin(life * Math.PI) * (i % 2 ? 16 : 24);
        const px = x + Math.cos(a) * spread * (0.75 + 0.25 * Math.sin(i));
        const py = y + Math.sin(a) * spread * 0.7;
        return (
          <path
            key={i}
            transform={`translate(${px} ${py}) scale(${s / 20})`}
            d="M 0 -20 Q 3 -3 20 0 Q 3 3 0 20 Q -3 3 -20 0 Q -3 -3 0 -20 Z"
            fill={color}
            stroke={C.ink}
            strokeWidth={3}
          />
        );
      })}
    </g>
  );
};

/** Confetti burst from (x, y). */
export const Confetti: React.FC<{frame: number; at: number; x: number; y: number; n?: number; power?: number}> = ({frame, at, x, y, n = 36, power = 1}) => {
  const d = frame - at;
  if (d < 0 || d > 70) return null;
  const cols = [C.yellow, C.red, C.teal, C.orange, C.sky, C.white];
  return (
    <g>
      {Array.from({length: n}).map((_, i) => {
        const rnd = (k: number) => {
          const v = Math.sin((i + 1) * 91.17 + k * 13.3) * 10000;
          return v - Math.floor(v);
        };
        const ang = -Math.PI / 2 + (rnd(1) - 0.5) * 2.4;
        const sp = (9 + rnd(2) * 11) * power;
        const t = d;
        const px = x + Math.cos(ang) * sp * t;
        const py = y + Math.sin(ang) * sp * t + 0.32 * t * t;
        const rot = t * (8 + rnd(3) * 12);
        const op = clamp(1 - (d - 45) / 25);
        return (
          <rect
            key={i}
            x={-7}
            y={-4}
            width={14}
            height={8}
            fill={cols[i % cols.length]}
            stroke={C.ink}
            strokeWidth={2}
            opacity={op}
            transform={`translate(${px} ${py}) rotate(${rot}) scale(1 ${Math.cos(t * 0.3 + i)})`}
          />
        );
      })}
    </g>
  );
};

/** The direction marker between "before" and "after". */
export const ArrowBadge: React.FC<{frame: number; x: number; y: number; pulseAt: number; appearAt: number}> = ({frame, x, y, pulseAt, appearAt}) => {
  const s = spr(frame, appearAt, 10, 220);
  const pulse = frame >= pulseAt ? 1 + 0.35 * Math.exp(-(frame - pulseAt) / 6) * Math.cos((frame - pulseAt) * 0.6) : 1;
  const bob = osc(frame, 22, 5);
  const lit = frame >= pulseAt;
  return (
    <g transform={`translate(${x} ${y + bob}) scale(${s * pulse})`}>
      {lit &&
        [-1, 1].map((sd) => (
          <g key={sd} stroke={C.ink} strokeWidth={6} strokeLinecap="round">
            <line x1={sd * 80} y1={-10} x2={sd * 120} y2={-16} />
            <line x1={sd * 80} y1={10} x2={sd * 124} y2={14} />
          </g>
        ))}
      <circle r={56} fill={lit ? C.yellow : C.white} stroke={C.ink} strokeWidth={8} />
      <path d="M -16 -30 L 16 -30 L 16 0 L 34 0 L 0 34 L -34 0 L -16 0 Z" fill={lit ? C.red : C.ink} stroke={C.ink} strokeWidth={5} strokeLinejoin="round" />
    </g>
  );
};

/** Rotating radial rays (full-frame energetic background). */
export const Rays: React.FC<{cx: number; cy: number; frame: number; c1?: string; c2?: string; n?: number; r?: number; speed?: number}> = ({
  cx,
  cy,
  frame,
  c1 = C.yellow,
  c2 = C.sun,
  n = 18,
  r = 2400,
  speed = 0.25,
}) => {
  const rot = frame * speed;
  const wedges = [];
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2;
    const a1 = ((i + 0.5) / n) * Math.PI * 2;
    wedges.push(
      <path key={i} d={`M 0 0 L ${Math.cos(a0) * r} ${Math.sin(a0) * r} L ${Math.cos(a1) * r} ${Math.sin(a1) * r} Z`} fill={c2} />,
    );
  }
  return (
    <g>
      <rect x={-2000} y={-2000} width={6000} height={6000} fill={c1} />
      <g transform={`translate(${cx} ${cy}) rotate(${rot})`}>{wedges}</g>
    </g>
  );
};

/** Speed lines around an area (for whip transitions). */
export const SpeedLines: React.FC<{frame: number; at: number; dur?: number; w: number; h: number}> = ({frame, at, dur = 10, w, h}) => {
  const d = frame - at;
  if (d < 0 || d > dur) return null;
  const op = 1 - d / dur;
  return (
    <g opacity={op} stroke={C.white} strokeLinecap="round">
      {Array.from({length: 18}).map((_, i) => {
        const y = ((i * 97) % h) + 10;
        const len = 120 + ((i * 53) % 260);
        const x = ((i * 211 + d * 90) % (w + 400)) - 200;
        return <line key={i} x1={x} y1={y} x2={x + len} y2={y} strokeWidth={4 + (i % 3) * 3} />;
      })}
    </g>
  );
};
