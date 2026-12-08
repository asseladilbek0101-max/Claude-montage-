import React from 'react';
import {Easing, interpolate} from 'remotion';
import {C, FONT} from '../theme';
import {spr} from '../anim';
import {Halftone, Plate} from './Comic';

export type PanelProps = {
  frame: number;
  x: number;
  y: number;
  w: number;
  h: number;
  enterAt: number;
  from?: 'top' | 'bottom' | 'left' | 'right';
  label?: string;
  labelColor?: string;
  /** Darken the panel (0..1) once the other panel has the focus. */
  dim?: number;
  /** Hide the content under a "?" cover until this frame. */
  revealAt?: number;
  zoom?: number;
  children: React.ReactNode;
};

export const Panel: React.FC<PanelProps> = ({
  frame,
  x,
  y,
  w,
  h,
  enterAt,
  from = 'top',
  label,
  labelColor = C.ink,
  dim = 0,
  revealAt,
  zoom = 0,
  children,
}) => {
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const e = spr(frame, enterAt, 14, 140, 0.9);
  const dist = 1300;
  const off = (1 - e) * dist;
  const dx = from === 'left' ? -off : from === 'right' ? off : 0;
  const dy = from === 'top' ? -off : from === 'bottom' ? off : 0;
  const rot = (1 - e) * (from === 'top' || from === 'left' ? -8 : 8);
  if (frame < enterAt) return null;

  const coverOut =
    revealAt === undefined
      ? 1
      : interpolate(frame, [revealAt, revealAt + 11], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.in(Easing.cubic),
        });
  const showCover = revealAt !== undefined && coverOut < 1;
  const s = 1 + zoom;

  return (
    <g transform={`translate(${x + dx} ${y + dy}) rotate(${rot} ${w / 2} ${h / 2})`}>
      <defs>
        <clipPath id={`clip${uid}`}>
          <rect x={0} y={0} width={w} height={h} rx={6} />
        </clipPath>
      </defs>
      <rect x={14} y={16} width={w} height={h} rx={8} fill="rgba(23,18,15,0.35)" />
      <g clipPath={`url(#clip${uid})`}>
        <g transform={`translate(${w / 2} ${h / 2}) scale(${s}) translate(${-w / 2} ${-h / 2})`}>{children}</g>
        {dim > 0 && <rect x={0} y={0} width={w} height={h} fill={C.ink} opacity={dim * 0.28} />}
        {showCover && (
          <g transform={`translate(${coverOut * 1150} ${coverOut * 120}) rotate(${coverOut * 22} ${w / 2} ${h / 2})`}>
            <rect x={-20} y={-20} width={w + 40} height={h + 40} fill={C.sun} />
            <Halftone w={w} h={h} id="ht-warm" fade="none" />
            <text
              x={w / 2}
              y={h / 2 + 8}
              fontFamily={FONT}
              fontWeight={900}
              fontSize={240}
              textAnchor="middle"
              dominantBaseline="central"
              fill={C.white}
              stroke={C.ink}
              strokeWidth={14}
              paintOrder="stroke fill"
              transform={`rotate(${Math.sin(frame / 5) * 5} ${w / 2} ${h / 2})`}
            >
              ?
            </text>
          </g>
        )}
      </g>
      <rect x={0} y={0} width={w} height={h} rx={6} fill="none" stroke={C.ink} strokeWidth={10} />
      {label && <Plate x={22} y={20} text={label} color={labelColor} />}
    </g>
  );
};
