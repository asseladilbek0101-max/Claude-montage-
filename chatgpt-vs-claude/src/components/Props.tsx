import React from 'react';
import {C, FONT} from '../theme';
import {clamp, osc, ramp, spr} from '../anim';
import {InkText} from './Comic';

const ink = C.ink;
const T: React.FC<{x: number; y: number; size: number; fill?: string; anchor?: 'start' | 'middle' | 'end'; weight?: number; children: React.ReactNode}> = ({
  x,
  y,
  size,
  fill = ink,
  anchor = 'middle',
  weight = 900,
  children,
}) => (
  <text x={x} y={y} fontFamily={FONT} fontWeight={weight} fontSize={size} textAnchor={anchor} dominantBaseline="central" fill={fill}>
    {children}
  </text>
);

// ------------------------------------------------------------------ phone & chat
export const Phone: React.FC<{w?: number; h?: number; children?: React.ReactNode; glow?: number}> = ({w = 64, h = 112, children, glow = 0}) => (
  <g>
    {glow > 0 && <rect x={-w / 2 - 14} y={-h / 2 - 14} width={w + 28} height={h + 28} rx={20} fill={C.yellow} opacity={0.55 * glow} />}
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={10} fill="#2E2A36" stroke={ink} strokeWidth={5} />
    <rect x={-w / 2 + 5} y={-h / 2 + 9} width={w - 10} height={h - 18} rx={4} fill={C.white} />
    <g transform={`translate(${-w / 2 + 5} ${-h / 2 + 9})`}>{children}</g>
  </g>
);

/** Chat UI drawn inside a phone / laptop screen of size w × h. */
export const ChatUI: React.FC<{w: number; h: number; label: string; color: string; frame: number; typeAt?: number; replyAt?: number; scale?: number}> = ({
  w,
  h,
  label,
  color,
  frame,
  typeAt = 0,
  replyAt,
  scale = 1,
}) => {
  const hb = 20 * scale;
  const typed = clamp((frame - typeAt) / 14);
  return (
    <g>
      <rect x={0} y={0} width={w} height={hb} fill={color} />
      <T x={w / 2} y={hb / 2 + 1} size={11 * scale} fill={C.white}>
        {label}
      </T>
      {/* user message being typed */}
      <rect x={w * 0.3} y={hb + 8 * scale} width={w * 0.62 * Math.max(0.15, typed)} height={16 * scale} rx={7 * scale} fill={C.sky} stroke={ink} strokeWidth={1.5} />
      {replyAt !== undefined && frame >= replyAt && (
        <g>
          <rect x={w * 0.08} y={hb + 32 * scale} width={w * 0.7} height={30 * scale} rx={7 * scale} fill="#EFEFEF" stroke={ink} strokeWidth={1.5} />
          {[0, 1].map((i) => (
            <rect key={i} x={w * 0.13} y={hb + (38 + i * 10) * scale} width={w * (0.5 - i * 0.15)} height={4 * scale} rx={2} fill="#9A9A9A" />
          ))}
        </g>
      )}
      {typed > 0 && typed < 1 && (
        <g>
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={w * 0.2 + i * 8 * scale} cy={h - 14 * scale} r={2.6 * scale} fill={color} opacity={0.4 + 0.6 * Math.abs(Math.sin(frame / 3 + i))} />
          ))}
        </g>
      )}
    </g>
  );
};

// ------------------------------------------------------------------ room props
export const WallClock: React.FC<{x: number; y: number; r: number; frame: number; speed?: number}> = ({x, y, r, frame, speed = 1}) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={r + 8} fill={C.brick} stroke={ink} strokeWidth={7} />
    <circle r={r - 4} fill={C.paper} stroke={ink} strokeWidth={4} />
    {Array.from({length: 12}).map((_, i) => (
      <line
        key={i}
        x1={0}
        y1={-(r - 12)}
        x2={0}
        y2={-(r - (i % 3 === 0 ? 26 : 19))}
        stroke={ink}
        strokeWidth={i % 3 === 0 ? 6 : 3}
        transform={`rotate(${i * 30})`}
        strokeLinecap="round"
      />
    ))}
    <line x1={0} y1={0} x2={0} y2={-(r - 26)} stroke={ink} strokeWidth={6} strokeLinecap="round" transform={`rotate(${frame * 24 * speed})`} />
    <line x1={0} y1={0} x2={0} y2={-(r - 42)} stroke={C.red} strokeWidth={8} strokeLinecap="round" transform={`rotate(${frame * 2.4 * speed + 60})`} />
    <circle r={7} fill={ink} />
  </g>
);

export const Calendar: React.FC<{x: number; y: number; frame: number; startAt: number; every?: number; w?: number; h?: number}> = ({
  x,
  y,
  frame,
  startAt,
  every = 9,
  w = 120,
  h = 140,
}) => {
  const n = Math.max(0, Math.floor((frame - startAt) / every));
  const day = 1 + n;
  const ph = frame < startAt ? 1 : ((frame - startAt) % every) / every;
  const flip = ph < 0.45 ? ph / 0.45 : 1;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-w / 2 + 6} y={-h / 2 + 8} width={w} height={h} rx={6} fill="rgba(0,0,0,0.2)" />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill={C.white} stroke={ink} strokeWidth={6} />
      <rect x={-w / 2} y={-h / 2} width={w} height={36} rx={6} fill={C.red} stroke={ink} strokeWidth={6} />
      {[-30, 30].map((dx) => (
        <rect key={dx} x={dx - 5} y={-h / 2 - 12} width={10} height={24} rx={4} fill={ink} />
      ))}
      <T x={0} y={14} size={70}>
        {day}
      </T>
      {/* page flying off */}
      {frame >= startAt && flip < 1 && (
        <g transform={`translate(0 ${-h / 2 + 36}) rotate(${-flip * 70}) translate(0 ${flip * -60})`} opacity={1 - flip}>
          <rect x={-w / 2} y={0} width={w} height={h - 36} fill={C.paper} stroke={ink} strokeWidth={4} />
          <T x={0} y={(h - 36) / 2} size={60} fill="#8A7A66">
            {Math.max(1, day - 1)}
          </T>
        </g>
      )}
    </g>
  );
};

export const PictureArt: React.FC<{w: number; h: number}> = ({w, h}) => {
  const clip = 'art' + React.useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
  <g>
    <rect x={-w / 2 - 14} y={-h / 2 - 14} width={w + 28} height={h + 28} rx={6} fill={C.sun} stroke={ink} strokeWidth={7} />
    <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#8FD3E8" stroke={ink} strokeWidth={5} />
    <clipPath id={clip}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} />
    </clipPath>
    <g clipPath={`url(#${clip})`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h * 0.55} fill="#FFB86B" />
      <circle cx={w * 0.18} cy={-h * 0.12} r={h * 0.2} fill={C.yellow} stroke={ink} strokeWidth={4} />
      <path d={`M ${-w / 2} ${h * 0.25} L ${-w * 0.18} ${-h * 0.18} L ${w * 0.04} ${h * 0.12} L ${w * 0.22} ${-h * 0.05} L ${w / 2} ${h * 0.25} Z`} fill="#7B5EA7" stroke={ink} strokeWidth={4} strokeLinejoin="round" />
      <path d={`M ${-w * 0.26} ${-h * 0.08} L ${-w * 0.18} ${-h * 0.18} L ${-w * 0.1} ${-h * 0.06} Z`} fill={C.white} />
      <rect x={-w / 2} y={h * 0.2} width={w} height={h * 0.3} fill="#3FAF6C" stroke={ink} strokeWidth={4} />
      <path d={`M ${-w * 0.35} ${-h * 0.3} q 14 -14 28 0 q 10 -10 22 0 z`} fill={C.white} stroke={ink} strokeWidth={3} />
    </g>
  </g>
  );
};

export const PaperStack: React.FC<{x: number; y: number; w: number; h: number; frame: number; label?: string}> = ({x, y, w, h, frame, label}) => {
  const n = Math.floor(h / 16);
  return (
    <g transform={`translate(${x} ${y}) rotate(${osc(frame, 40, 1.6)} 0 0)`}>
      {Array.from({length: n}).map((_, i) => {
        const yy = -16 * (i + 1);
        const jx = Math.sin(i * 1.7) * 9;
        return (
          <g key={i} transform={`translate(${jx} ${yy}) rotate(${Math.sin(i * 2.3) * 2.5})`}>
            <rect x={-w / 2} y={0} width={w} height={16} fill={i % 2 ? C.white : '#F4EEE2'} stroke={ink} strokeWidth={3.5} />
          </g>
        );
      })}
      {label && (
        <g transform={`translate(0 ${-16 * n - 34}) rotate(-6)`}>
          <rect x={-70} y={-24} width={140} height={48} rx={6} fill={C.yellow} stroke={ink} strokeWidth={5} />
          <T x={0} y={1} size={30}>
            {label}
          </T>
        </g>
      )}
    </g>
  );
};

export const Sheet: React.FC<{w?: number; h?: number}> = ({w = 70, h = 92}) => (
  <g>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={3} fill={C.white} stroke={ink} strokeWidth={4} />
    {Array.from({length: 6}).map((_, i) => (
      <line key={i} x1={-w / 2 + 9} x2={w / 2 - (i % 3 === 2 ? 22 : 9)} y1={-h / 2 + 14 + i * 12} y2={-h / 2 + 14 + i * 12} stroke="#9C9488" strokeWidth={3} />
    ))}
  </g>
);

export const Mug: React.FC<{frame: number; color?: string; steam?: boolean; label?: string}> = ({frame, color = C.white, steam = true}) => (
  <g>
    {steam &&
      [-8, 8].map((dx, i) => (
        <path
          key={dx}
          d={`M ${dx} -30 q 8 -12 0 -24 q -8 -12 0 -24`}
          stroke="rgba(255,255,255,0.85)"
          strokeWidth={5}
          fill="none"
          strokeLinecap="round"
          transform={`translate(${osc(frame, 30, 3, i)} ${-((frame * 0.8 + i * 10) % 14)})`}
          opacity={0.8}
        />
      ))}
    <path d="M 18 -14 q 18 0 18 13 q 0 13 -18 13" stroke={ink} strokeWidth={6} fill="none" />
    <rect x={-22} y={-28} width={42} height={50} rx={7} fill={color} stroke={ink} strokeWidth={5} />
    <rect x={-22} y={-28} width={42} height={10} rx={4} fill="#5B3A22" stroke={ink} strokeWidth={4} />
  </g>
);

export const Window: React.FC<{x: number; y: number; w: number; h: number; night?: boolean; frame: number}> = ({x, y, w, h, night, frame}) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-8} y={-8} width={w + 16} height={h + 16} rx={6} fill={night ? '#3B4F7A' : C.white} stroke={ink} strokeWidth={6} />
    <rect x={0} y={0} width={w} height={h} fill={night ? '#121C33' : '#9BDCF0'} stroke={ink} strokeWidth={4} />
    {night ? (
      <g>
        <circle cx={w * 0.7} cy={h * 0.35} r={h * 0.18} fill="#FFF1B8" stroke={ink} strokeWidth={4} />
        <circle cx={w * 0.76} cy={h * 0.3} r={h * 0.16} fill="#121C33" />
        {[
          [0.2, 0.25],
          [0.35, 0.6],
          [0.15, 0.75],
          [0.5, 0.2],
          [0.88, 0.75],
        ].map(([sx, sy], i) => (
          <circle key={i} cx={w * sx} cy={h * sy} r={3 + (Math.sin(frame / 6 + i * 2) + 1) * 1.6} fill="#FFF1B8" />
        ))}
      </g>
    ) : (
      <g>
        <circle cx={w * 0.72} cy={h * 0.35} r={h * 0.2} fill={C.yellow} stroke={ink} strokeWidth={4} />
        <g transform={`translate(${((frame * 0.6) % (w + 120)) - 80} ${h * 0.62})`}>
          <path d="M 0 0 q 10 -22 30 -10 q 14 -18 32 0 q 16 0 14 12 l -76 0 z" fill={C.white} stroke={ink} strokeWidth={3.5} />
        </g>
      </g>
    )}
    <line x1={w / 2} y1={0} x2={w / 2} y2={h} stroke={ink} strokeWidth={6} />
    <line x1={0} y1={h / 2} x2={w} y2={h / 2} stroke={ink} strokeWidth={6} />
  </g>
);

export const Table: React.FC<{x: number; y: number; w: number; h: number; color?: string}> = ({x, y, w, h, color = '#C98B4F'}) => (
  <g transform={`translate(${x} ${y})`}>
    {[-w / 2 + 22, w / 2 - 22].map((lx) => (
      <rect key={lx} x={lx - 8} y={0} width={16} height={h} fill="#8A5A30" stroke={ink} strokeWidth={5} />
    ))}
    <rect x={-w / 2} y={-14} width={w} height={22} rx={4} fill={color} stroke={ink} strokeWidth={6} />
  </g>
);

export const Laptop: React.FC<{w: number; children?: React.ReactNode; glow?: number}> = ({w, children, glow = 0}) => {
  const sh = w * 0.62;
  return (
    <g>
      {glow > 0 && <rect x={-w / 2 - 16} y={-sh - 30} width={w + 32} height={sh + 30} rx={14} fill={C.yellow} opacity={0.5 * glow} />}
      <rect x={-w / 2} y={-sh - 14} width={w} height={sh} rx={8} fill="#3A3644" stroke={ink} strokeWidth={6} />
      <rect x={-w / 2 + 9} y={-sh - 5} width={w - 18} height={sh - 18} rx={3} fill={C.white} />
      <g transform={`translate(${-w / 2 + 9} ${-sh - 5})`}>{children}</g>
      <path d={`M ${-w / 2 - 22} 0 L ${w / 2 + 22} 0 L ${w / 2 + 8} -14 L ${-w / 2 - 8} -14 Z`} fill="#8E8A99" stroke={ink} strokeWidth={6} strokeLinejoin="round" />
    </g>
  );
};

export const Monitor: React.FC<{w: number; h: number; children?: React.ReactNode; shakeX?: number}> = ({w, h, children, shakeX = 0}) => (
  <g transform={`translate(${shakeX} 0)`}>
    <rect x={-14} y={-50} width={28} height={50} fill="#5A5566" stroke={ink} strokeWidth={5} />
    <rect x={-60} y={-12} width={120} height={14} rx={5} fill="#5A5566" stroke={ink} strokeWidth={5} />
    <rect x={-w / 2} y={-h - 46} width={w} height={h} rx={10} fill="#2E2A36" stroke={ink} strokeWidth={7} />
    <rect x={-w / 2 + 12} y={-h - 34} width={w - 24} height={h - 24} rx={3} fill={C.white} />
    <g transform={`translate(${-w / 2 + 12} ${-h - 34})`}>{children}</g>
  </g>
);

export const FileDoc: React.FC<{w?: number; h?: number; label?: string}> = ({w = 74, h = 94, label = 'PDF'}) => (
  <g>
    <path d={`M ${-w / 2} ${-h / 2} L ${w / 2 - 22} ${-h / 2} L ${w / 2} ${-h / 2 + 22} L ${w / 2} ${h / 2} L ${-w / 2} ${h / 2} Z`} fill={C.white} stroke={ink} strokeWidth={5} strokeLinejoin="round" />
    <path d={`M ${w / 2 - 22} ${-h / 2} L ${w / 2 - 22} ${-h / 2 + 22} L ${w / 2} ${-h / 2 + 22}`} fill="#DDD5C8" stroke={ink} strokeWidth={4} strokeLinejoin="round" />
    {[0, 1, 2].map((i) => (
      <line key={i} x1={-w / 2 + 10} x2={w / 2 - 14} y1={-h / 2 + 32 + i * 11} y2={-h / 2 + 32 + i * 11} stroke="#A79F92" strokeWidth={3.5} />
    ))}
    <rect x={-w / 2 - 6} y={h / 2 - 30} width={w * 0.72} height={24} rx={4} fill={C.red} stroke={ink} strokeWidth={4} />
    <T x={-w / 2 - 6 + (w * 0.72) / 2} y={h / 2 - 18} size={15} fill={C.white}>
      {label}
    </T>
  </g>
);

export const SummaryCard: React.FC<{frame: number; at: number; w?: number; h?: number; title: string}> = ({frame, at, w = 330, h = 220, title}) => {
  const s = spr(frame, at, 11, 200);
  return (
    <g transform={`scale(${s})`}>
      <rect x={-w / 2 + 8} y={-h / 2 + 10} width={w} height={h} rx={16} fill="rgba(0,0,0,0.25)" />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={16} fill={C.white} stroke={ink} strokeWidth={7} />
      <rect x={-w / 2} y={-h / 2} width={w} height={56} rx={16} fill={C.teal} stroke={ink} strokeWidth={7} />
      <T x={0} y={-h / 2 + 29} size={30} fill={C.white}>
        {title}
      </T>
      {[0, 1, 2].map((i) => {
        const a = clamp((frame - at - 8 - i * 6) / 6);
        const yy = -h / 2 + 90 + i * 44;
        return (
          <g key={i} opacity={a} transform={`translate(${(1 - a) * 30} 0)`}>
            <circle cx={-w / 2 + 38} cy={yy} r={15} fill={C.teal} stroke={ink} strokeWidth={4} />
            <path d={`M ${-w / 2 + 30} ${yy} l 6 6 l 11 -12`} stroke={C.white} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <rect x={-w / 2 + 66} y={yy - 7} width={w * (0.62 - i * 0.08)} height={14} rx={7} fill="#B9B1A4" />
          </g>
        );
      })}
    </g>
  );
};

export const ErrorScreen: React.FC<{w: number; h: number; frame: number}> = ({w, h, frame}) => {
  const flick = Math.floor(frame / 4) % 2 === 0;
  return (
    <g>
      <rect x={0} y={0} width={w} height={h} fill={flick ? '#E8472C' : '#C7321C'} />
      {[0.22, 0.78].map((fx, i) => (
        <g key={i} transform={`translate(${w * fx} ${h * 0.3})`}>
          <path d="M 0 -26 L 28 22 L -28 22 Z" fill={C.yellow} stroke={ink} strokeWidth={4} strokeLinejoin="round" />
          <T x={0} y={6} size={28}>
            !
          </T>
        </g>
      ))}
      <InkText x={w / 2} y={h * 0.66 + (flick ? 0 : 2)} size={Math.min(56, w / 5.2)} fill={C.white} stroke={8}>
        ҚАТЕ!
      </InkText>
      {Array.from({length: 4}).map((_, i) => (
        <rect key={i} x={((frame * 37 + i * 83) % w) - 20} y={(i * 41 + frame * 7) % h} width={60} height={5} fill="rgba(255,255,255,0.4)" />
      ))}
    </g>
  );
};

export const WebPage: React.FC<{w: number; h: number; frame: number; at: number; pressed?: number}> = ({w, h, frame, at, pressed = 0}) => {
  const step = (k: number) => spr(frame, at + k * 5, 12, 220);
  const s1 = step(0);
  const s2 = step(1);
  const s3 = step(2);
  const s4 = step(3);
  return (
    <g>
      <rect x={0} y={0} width={w} height={h} fill="#FFF8EC" />
      <g transform={`translate(0 ${(1 - s1) * -40})`} opacity={s1}>
        <rect x={0} y={0} width={w} height={h * 0.16} fill={C.orange} />
        <circle cx={18} cy={h * 0.08} r={8} fill={C.white} />
        {[0, 1, 2].map((i) => (
          <rect key={i} x={w - 26 - i * 34} y={h * 0.06} width={24} height={6} rx={3} fill={C.white} />
        ))}
      </g>
      <g transform={`translate(${w * 0.06} ${h * 0.22}) scale(${s2})`}>
        <rect x={0} y={0} width={w * 0.5} height={h * 0.42} rx={6} fill={C.sky} stroke={ink} strokeWidth={3} />
        <circle cx={w * 0.38} cy={h * 0.12} r={h * 0.07} fill={C.yellow} stroke={ink} strokeWidth={2.5} />
        <path d={`M 0 ${h * 0.42} L ${w * 0.16} ${h * 0.2} L ${w * 0.3} ${h * 0.34} L ${w * 0.38} ${h * 0.26} L ${w * 0.5} ${h * 0.42} Z`} fill="#3FAF6C" stroke={ink} strokeWidth={2.5} strokeLinejoin="round" />
      </g>
      <g opacity={s3}>
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={w * 0.62} y={h * (0.25 + i * 0.09)} width={w * (0.32 - (i % 2) * 0.08) * s3} height={h * 0.045} rx={4} fill="#B9B1A4" />
        ))}
      </g>
      <g transform={`translate(${w / 2} ${h * 0.83}) scale(${s4 * (1 - pressed * 0.12)})`}>
        <rect x={-w * 0.22} y={-h * 0.08} width={w * 0.44} height={h * 0.16} rx={h * 0.08} fill={C.teal} stroke={ink} strokeWidth={3.5} />
        <T x={0} y={1} size={Math.min(24, h * 0.09)} fill={C.white}>
          БАСТАУ
        </T>
      </g>
    </g>
  );
};

export const Smoke: React.FC<{x: number; y: number; frame: number; n?: number}> = ({x, y, frame, n = 5}) => (
  <g transform={`translate(${x} ${y})`}>
    {Array.from({length: n}).map((_, i) => {
      const t = ((frame + i * 9) % 45) / 45;
      return (
        <circle
          key={i}
          cx={Math.sin(i * 2.1 + t * 4) * 26}
          cy={-t * 150}
          r={16 + t * 26}
          fill="#8D8794"
          stroke={ink}
          strokeWidth={4}
          opacity={0.9 * (1 - t)}
        />
      );
    })}
  </g>
);

export const Notepad: React.FC<{w: number; h: number; fill: number}> = ({w, h, fill}) => (
  <g>
    <rect x={-w / 2 - 10} y={-h / 2 - 10} width={w + 20} height={h + 20} rx={10} fill="#A8743F" stroke={ink} strokeWidth={6} />
    <rect x={-w / 2} y={-h / 2 + 10} width={w} height={h - 12} fill={C.white} stroke={ink} strokeWidth={4} />
    <rect x={-34} y={-h / 2 - 20} width={68} height={28} rx={6} fill="#B7B2BE" stroke={ink} strokeWidth={5} />
    {Array.from({length: 7}).map((_, i) => {
      const lineFill = clamp(fill * 7 - i);
      return lineFill > 0 ? (
        <rect key={i} x={-w / 2 + 16} y={-h / 2 + 34 + i * 30} width={(w - 32) * (i % 3 === 2 ? 0.6 : 0.9) * lineFill} height={9} rx={4} fill={C.navy} />
      ) : null;
    })}
  </g>
);

export const Bulb: React.FC<{s?: number; on?: boolean}> = ({s = 1, on = true}) => (
  <g transform={`scale(${s})`}>
    {on &&
      Array.from({length: 7}).map((_, i) => (
        <line key={i} x1={0} y1={-44} x2={0} y2={-56} stroke={ink} strokeWidth={4} strokeLinecap="round" transform={`rotate(${-90 + i * 30} 0 -12)`} />
      ))}
    <circle cx={0} cy={-12} r={22} fill={on ? C.yellow : C.white} stroke={ink} strokeWidth={5} />
    <rect x={-11} y={8} width={22} height={16} rx={3} fill="#9A96A3" stroke={ink} strokeWidth={4} />
  </g>
);

export const AIBubble: React.FC<{frame: number; at: number; label: string; color: string; w?: number; h?: number; tail?: 'left' | 'right'}> = ({
  frame,
  at,
  label,
  color,
  w = 300,
  h = 190,
  tail = 'left',
}) => {
  const s = spr(frame, at, 11, 200);
  const tx = tail === 'left' ? -w / 2 + 50 : w / 2 - 50;
  return (
    <g transform={`scale(${s}) translate(0 ${osc(frame, 26, 4)})`}>
      <path d={`M ${tx - 20} ${h / 2 - 6} L ${tx + (tail === 'left' ? 10 : -10)} ${h / 2 + 46} L ${tx + 22} ${h / 2 - 6} Z`} fill={C.white} stroke={ink} strokeWidth={6} strokeLinejoin="round" />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={26} fill={C.white} stroke={ink} strokeWidth={7} />
      <path d={`M ${tx - 17} ${h / 2 - 4} L ${tx + 19} ${h / 2 - 4}`} stroke={C.white} strokeWidth={10} />
      <rect x={-w / 2} y={-h / 2} width={w} height={58} rx={26} fill={color} stroke={ink} strokeWidth={7} />
      <rect x={-w / 2 + 4} y={-h / 2 + 34} width={w - 8} height={20} fill={color} />
      <T x={0} y={-h / 2 + 30} size={34} fill={C.white}>
        {label}
      </T>
      <g transform={`translate(${-w / 2 + 58} ${h / 2 - 38})`}>
        <Bulb s={0.95} on={frame > at + 6 && Math.floor((frame - at) / 8) % 2 === 0} />
      </g>
      {[0, 1, 2].map((i) => {
        const a = clamp((frame - at - 6 - i * 5) / 6);
        return <rect key={i} x={-w / 2 + 112} y={-h / 2 + 78 + i * 30} width={(w - 140) * (1 - i * 0.18) * a} height={12} rx={6} fill="#B9B1A4" />;
      })}
    </g>
  );
};

export const Stamp: React.FC<{frame: number; at: number; text: string; color?: string}> = ({frame, at, text, color = C.red}) => {
  if (frame < at) return null;
  const d = frame - at;
  const s = d < 5 ? 2.4 - (d / 5) * 1.4 : 1;
  const w = text.length * 34 + 56;
  return (
    <g transform={`rotate(-14) scale(${s})`} opacity={d < 5 ? 0.5 + d * 0.1 : 1}>
      <rect x={-w / 2} y={-38} width={w} height={76} rx={10} fill={C.white} stroke={color} strokeWidth={9} />
      <rect x={-w / 2 + 9} y={-29} width={w - 18} height={58} rx={6} fill="none" stroke={color} strokeWidth={3} />
      <T x={0} y={2} size={48} fill={color}>
        {text}
      </T>
    </g>
  );
};

export const Cursor: React.FC<{press?: number}> = ({press = 0}) => (
  <g transform={`scale(${1 - press * 0.15})`}>
    <path d="M 0 0 L 0 52 L 13 40 L 23 62 L 33 57 L 23 36 L 40 36 Z" fill={C.white} stroke={ink} strokeWidth={5} strokeLinejoin="round" />
  </g>
);

export const Pen: React.FC = () => (
  <g transform="rotate(-30)">
    <rect x={-6} y={-48} width={12} height={70} rx={3} fill={C.red} stroke={ink} strokeWidth={4} />
    <path d="M -6 22 L 0 36 L 6 22 Z" fill="#F3D9B0" stroke={ink} strokeWidth={3.5} strokeLinejoin="round" />
  </g>
);

export const BookmarkIcon: React.FC<{s?: number}> = ({s = 1}) => (
  <g transform={`scale(${s})`}>
    <path d="M -18 -26 L 18 -26 L 18 28 L 0 14 L -18 28 Z" fill={C.white} stroke={ink} strokeWidth={5} strokeLinejoin="round" />
  </g>
);

export const PlaneIcon: React.FC<{s?: number}> = ({s = 1}) => (
  <g transform={`scale(${s})`}>
    <path d="M -28 2 L 28 -24 L 12 28 L 0 10 Z" fill={C.white} stroke={ink} strokeWidth={5} strokeLinejoin="round" />
    <path d="M 0 10 L 28 -24" stroke={ink} strokeWidth={4} />
  </g>
);

export const Zzz: React.FC<{frame: number; x: number; y: number}> = ({frame, x, y}) => (
  <g transform={`translate(${x} ${y})`}>
    {[0, 1, 2].map((i) => {
      const t = ((frame + i * 14) % 42) / 42;
      return (
        <InkText key={i} x={t * 40 + i * 8} y={-t * 110} size={26 + i * 8} fill={C.white} stroke={5}>
          Z
        </InkText>
      );
    })}
  </g>
);

export const QMarks: React.FC<{frame: number; x: number; y: number; text?: string; color?: string}> = ({frame, x, y, text = '?', color = C.yellow}) => (
  <g transform={`translate(${x} ${y})`}>
    {[0, 1].map((i) => (
      <InkText key={i} x={i * 46} y={-i * 30 + osc(frame, 16, 6, i)} size={58 - i * 12} fill={color} rotate={-12 + i * 20} stroke={8}>
        {text}
      </InkText>
    ))}
  </g>
);

export const useRamp = ramp;
