import React from 'react';
import {C, FONT} from '../theme';
import {A, SCENES} from '../timeline';
import {osc, poseAt, ramp, spr} from '../anim';
import {Character, isBlink, Pose} from '../components/Character';
import {Halftone, Plate} from '../components/Comic';
import {Panel} from '../components/Panel';
import {FileDoc, PictureArt} from '../components/Props';
import {FULL} from '../layout';

const Row: React.FC<{f: number; at: number; y: number; icon: React.ReactNode; lines: string[]; name: string; color: string}> = ({
  f,
  at,
  y,
  icon,
  lines,
  name,
  color,
}) => {
  const s = spr(f, at, 11, 190);
  if (s <= 0) return null;
  const w = 860;
  const h = 210;
  return (
    <g transform={`translate(${FULL.w / 2} ${y}) scale(${s}) rotate(${(1 - s) * -6})`}>
      <rect x={-w / 2 + 10} y={-h / 2 + 12} width={w} height={h} rx={22} fill="rgba(23,18,15,0.3)" />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={22} fill={C.white} stroke={C.ink} strokeWidth={8} />
      <g transform={`translate(${-w / 2 + 95} 0)`}>{icon}</g>
      {lines.map((ln, i) => (
        <text
          key={i}
          x={-w / 2 + 185}
          y={(i - (lines.length - 1) / 2) * 58 + 2}
          fontFamily={FONT}
          fontWeight={900}
          fontSize={44}
          dominantBaseline="central"
          fill={C.ink}
        >
          {ln}
        </text>
      ))}
      <path d={`M ${w / 2 - 335} -14 L ${w / 2 - 290} -14 L ${w / 2 - 290} -32 L ${w / 2 - 258} 0 L ${w / 2 - 290} 32 L ${w / 2 - 290} 14 L ${w / 2 - 335} 14 Z`} fill={C.red} stroke={C.ink} strokeWidth={5} strokeLinejoin="round" />
      <g transform={`translate(${w / 2 - 130} 0) rotate(${osc(f, 30, 2)})`}>
        <rect x={-112} y={-46} width={224} height={92} rx={46} fill={color} stroke={C.ink} strokeWidth={7} />
        <text x={0} y={3} fontFamily={FONT} fontWeight={900} fontSize={42} textAnchor="middle" dominantBaseline="central" fill={C.white}>
          {name}
        </text>
      </g>
    </g>
  );
};

/** "Қысқасы": picture → ChatGPT, long documents & code → Claude. */
export const Summary: React.FC<{frame: number}> = ({frame: f}) => {
  const {from, to} = SCENES.sum;
  const base: Pose = {
    x: FULL.w / 2,
    y: FULL.h - 72,
    scale: 0.92,
    armL: {sh: 36, el: -98, hand: 'fist'},
    armR: {sh: 150, el: -18, hand: 'point'},
    expr: {eyes: 'wink', brows: 'neutral', mouth: 'smirk', lookX: 0.6, lookY: -1, turn: 0.2},
    blink: isBlink(f, 2),
    breathe: f / 45,
  };
  const pose = poseAt(f, [
    {at: 0, pose: {...base, armR: {sh: 20, el: 0, hand: 'relaxed'}, expr: {eyes: 'open', mouth: 'smile'}}},
    {at: A.sumRow1, pose: base, dur: 6},
    {at: A.sumRow2, pose: {...base, armR: {sh: 128, el: -16, hand: 'point'}, armL: {sh: 52, el: -92, wr: -12, hand: 'thumb'}, expr: {eyes: 'happy', mouth: 'grin', blush: 1}}, dur: 6},
  ]);
  const codeIcon = (
    <g>
      <g transform="translate(-18 -6) scale(0.95)">
        <FileDoc label="PDF" />
      </g>
      <g transform="translate(34 34)">
        <rect x={-34} y={-24} width={68} height={48} rx={10} fill={C.navy} stroke={C.ink} strokeWidth={5} />
        <text x={0} y={2} fontFamily={FONT} fontWeight={900} fontSize={26} textAnchor="middle" dominantBaseline="central" fill={C.yellow}>
          {'</>'}
        </text>
      </g>
    </g>
  );
  return (
    <Panel frame={f} {...FULL} enterAt={from} from="right" zoom={0.02 * ramp(f, from, to - from)}>
      <rect x={0} y={0} width={FULL.w} height={FULL.h} fill="#FFF1D0" />
      <Halftone w={FULL.w} h={FULL.h} id="ht-warm" fade="down" />
      <rect x={0} y={FULL.h - 120} width={FULL.w} height={120} fill="#F4B860" />
      <line x1={0} y1={FULL.h - 120} x2={FULL.w} y2={FULL.h - 120} stroke={C.ink} strokeWidth={6} />
      <g transform={`translate(${FULL.w / 2 - 175} 40)`}>
        <Plate x={0} y={0} text="ҚЫСҚАСЫ" size={58} />
      </g>
      <Row
        f={f}
        at={A.sumRow1}
        y={265}
        icon={
          <g transform="scale(0.42)">
            <PictureArt w={300} h={210} />
          </g>
        }
        lines={['СУРЕТ']}
        name="ChatGPT"
        color={C.teal}
      />
      <Row f={f} at={A.sumRow2} y={510} icon={codeIcon} lines={['ҰЗЫН ҚҰЖАТ', 'ЖӘНЕ КОД']} name="Claude" color={C.orange} />
      <Character pose={pose} />
    </Panel>
  );
};
