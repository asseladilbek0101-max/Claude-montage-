import React from 'react';
import {C} from '../theme';
import {A, SCENES} from '../timeline';
import {osc, poseAt, spr} from '../anim';
import {Character, isBlink, Pose} from '../components/Character';
import {Burst, Halftone, InkText, Rays} from '../components/Comic';
import {ChatUI, Phone, QMarks} from '../components/Props';

/** Hook: torn between two phones, "VS" slams in. */
export const Hook: React.FC<{frame: number}> = ({frame: f}) => {
  const {to} = SCENES.hook;
  const lookRight = f >= A.hookTurn;
  const phone = (label: string, color: string, lit: boolean) => (
    <g transform={`rotate(${lit ? osc(f, 8, 3) : 0})`}>
      <Phone w={112} h={192} glow={lit ? 1 : 0}>
        <ChatUI w={102} h={174} label={label} color={color} frame={f} typeAt={4} replyAt={14} scale={1.55} />
      </Phone>
    </g>
  );
  const base: Pose = {
    x: 540,
    y: 1452,
    scale: 1.4,
    armL: {sh: 98, el: 72, wr: 0, hand: 'hold', propY: -70, prop: phone('ChatGPT', C.teal, !lookRight)},
    armR: {sh: 98, el: 72, wr: 0, hand: 'hold', propY: -70, prop: phone('Claude', C.orange, lookRight)},
    headTilt: -7,
    expr: {eyes: 'open', brows: 'confused', mouth: 'wavy', lookX: -1, lookY: -0.3, turn: -0.7},
    blink: isBlink(f, 13),
    breathe: f / 40,
  };
  const right: Pose = {...base, headTilt: 7, expr: {...base.expr, lookX: 1, turn: 0.7, brows: 'confused'}};
  const sure: Pose = {
    ...base,
    armL: {sh: 82, el: 70, hand: 'hold', propY: -70, prop: phone('ChatGPT', C.teal, true)},
    armR: {sh: 82, el: 70, hand: 'hold', propY: -70, prop: phone('Claude', C.orange, true)},
    headTilt: 0,
    expr: {eyes: 'wink', brows: 'neutral', mouth: 'smirk', lookX: 0, turn: 0},
  };
  const pose = poseAt(f, [
    {at: 0, pose: base},
    {at: A.hookTurn, pose: right, dur: 6},
    {at: A.hookShow, pose: sure, dur: 7},
  ]);
  const vs = spr(f, A.vs, 8, 260);
  const vsScale = 2.6 - 1.6 * vs;
  const pulse = f >= A.hookShow ? 1 + 0.12 * Math.abs(Math.sin((f - A.hookShow) / 4)) : 1;
  const out = Math.max(0, (f - (to - 6)) / 6);
  return (
    <g>
      <Rays cx={540} cy={760} frame={f} c1={C.yellow} c2={C.sun} />
      <Halftone x={0} y={0} w={1080} h={1920} id="ht-warm" fade="up" />
      <g transform={`translate(0 ${out * 60})`} opacity={1 - out}>
        {f >= A.vs && (
          <g transform={`translate(540 470) scale(${vsScale * pulse}) rotate(${-6 + osc(f, 20, 3)})`} opacity={Math.min(1, vs * 2)}>
            <Burst x={0} y={0} r={150} fill={C.red} spikes={16} seed={3} />
            <InkText x={0} y={4} size={130} fill={C.white} italic stroke={18}>
              VS
            </InkText>
          </g>
        )}
        <Character pose={pose} />
        {f < A.hookShow && <QMarks frame={f} x={lookRight ? 700 : 300} y={500} />}
      </g>
    </g>
  );
};
