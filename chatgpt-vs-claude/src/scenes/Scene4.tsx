import React from 'react';
import {C} from '../theme';
import {A, SCENES} from '../timeline';
import {osc, poseAt, ramp} from '../anim';
import {Character, isBlink, Pose} from '../components/Character';
import {Sparkles} from '../components/Comic';
import {AIBubble, Notepad, Pen, QMarks, Stamp} from '../components/Props';
import {Room, Split} from './Split';

/** БҰРЫН: staring at a blank page. */
const Before: React.FC<{f: number}> = ({f}) => {
  const pose: Pose = {
    x: 290,
    y: 548,
    scale: 0.9,
    armL: {sh: 16, el: -150, wr: 10, hand: 'hold', prop: <Pen />, over: true},
    armR: {sh: 24, el: -112, hand: 'fist'},
    headTilt: 8 + osc(f, 40, 3),
    expr: {eyes: 'open', brows: 'confused', mouth: 'wavy', lookX: 0.8, lookY: -1},
    blink: isBlink(f, 5),
    breathe: f / 50,
  };
  return (
    <g>
      <Room wall={C.dust} floor={C.dustFloor} />
      {/* easel */}
      <g stroke={C.ink} strokeWidth={8} strokeLinecap="round">
        <line x1={600} y1={548} x2={660} y2={120} stroke="#8A5A30" />
        <line x1={760} y1={548} x2={700} y2={120} stroke="#8A5A30" />
      </g>
      <g transform="translate(680 290) rotate(2)">
        <Notepad w={250} h={300} fill={0} />
      </g>
      <Character pose={pose} />
      <QMarks frame={f} x={395} y={95} />
    </g>
  );
};

/** БҮГІН: both assistants write, translate and give ideas — and both have a free plan. */
const After: React.FC<{f: number}> = ({f}) => {
  const {s4Reveal, s4Stamp} = A;
  const base: Pose = {
    x: 470,
    y: 548,
    scale: 0.86,
    armL: {sh: 78 + osc(f, 18, 6), el: 18, hand: 'open'},
    armR: {sh: 78 + osc(f, 18, 6, 1), el: 18, hand: 'open'},
    expr: {eyes: 'happy', brows: 'up', mouth: 'grin', blush: 1},
    breathe: f / 40,
  };
  const free: Pose = {
    ...base,
    armL: {sh: 52, el: -92, wr: -12, hand: 'thumb'},
    armR: {sh: 52, el: -92, wr: -12, hand: 'thumb'},
    lift: Math.abs(osc(f, 16, 10)),
    expr: {eyes: 'wink', brows: 'neutral', mouth: 'grin', blush: 1},
  };
  const pose = poseAt(f, [
    {at: 0, pose: base},
    {at: s4Stamp, pose: free, dur: 6},
  ]);
  const notes = ramp(f, s4Reveal + 6, 30);
  return (
    <g>
      <Room wall="#FFE7B0" floor="#F4B860" ht="ht-warm" />
      <g transform="translate(190 205)">
        <AIBubble frame={f} at={s4Reveal + 2} label="ChatGPT" color={C.teal} tail="right" w={300} h={185} />
        <g transform="translate(40 30)">
          <Stamp frame={f} at={s4Stamp} text="ТЕГІН" />
        </g>
      </g>
      <g transform="translate(752 205)">
        <AIBubble frame={f} at={s4Reveal + 6} label="Claude" color={C.orange} tail="left" w={300} h={185} />
        <g transform="translate(-30 30)">
          <Stamp frame={f} at={s4Stamp + 5} text="ТЕГІН" />
        </g>
      </g>
      <Character pose={pose} />
      <Sparkles frame={f} at={s4Reveal + 8} x={470} y={250} spread={170} n={5} />
      {notes > 0 && notes < 1 && <g />}
    </g>
  );
};

export const Scene4: React.FC<{frame: number}> = ({frame}) => {
  const {from, to} = SCENES.s4;
  return <Split frame={frame} from={from} to={to} revealAt={A.s4Reveal} before={<Before f={frame} />} after={<After f={frame} />} />;
};
