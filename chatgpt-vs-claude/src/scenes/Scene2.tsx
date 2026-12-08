import React from 'react';
import {Easing, interpolate} from 'remotion';
import {C} from '../theme';
import {A, SCENES} from '../timeline';
import {clamp, osc, poseAt} from '../anim';
import {Character, isBlink, Pose} from '../components/Character';
import {Sparkles} from '../components/Comic';
import {ChatUI, FileDoc, Laptop, Mug, PaperStack, Sheet, SummaryCard, Table, Window, Zzz} from '../components/Props';
import {Room, Split} from './Split';

const CLAUDE = C.orange;

/** БҰРЫН: reading a 100-page document all night. */
const Before: React.FC<{f: number}> = ({f}) => {
  const {from} = SCENES.s2;
  const yawn = (f - from) % 60 > 22 && (f - from) % 60 < 44;
  const pose: Pose = {
    x: 470,
    y: 548,
    scale: 0.9,
    armL: {sh: 18, el: -118, hand: 'hold', propY: -28, prop: <Sheet />},
    armR: {sh: 14, el: -132, hand: 'hold', propY: -8, prop: <Mug frame={f} color={C.white} />},
    headTilt: 7 + osc(f, 34, 5),
    headY: 4,
    expr: {eyes: yawn ? 'closed' : 'sleepy', brows: 'sad', mouth: yawn ? 'yawn' : 'flat', bags: true, lookY: 1},
    blink: false,
    breathe: f / 70,
  };
  return (
    <g>
      <Room wall="#2B3C63" floor="#1C2944" ht="ht-night" />
      <Window x={660} y={70} w={220} h={160} night frame={f} />
      <circle cx={470} cy={300} r={300} fill="url(#lamp-glow)" />
      <PaperStack x={185} y={548} w={170} h={300} frame={f} label="100 БЕТ" />
      <g transform="translate(300 528)">
        <Mug frame={f} steam={false} />
      </g>
      <g transform="translate(345 536) scale(0.8) rotate(80)">
        <Mug frame={f} steam={false} />
      </g>
      <Character pose={pose} />
      <Zzz frame={f} x={540} y={150} />
    </g>
  );
};

/** БҮГІН: upload the file to Claude → short summary. */
const After: React.FC<{f: number}> = ({f}) => {
  const {s2Upload, s2Card, s2Happy} = A;
  const flying = f >= s2Upload && f < s2Upload + 13;
  const landed = f >= s2Upload + 13;
  const base: Pose = {
    x: 230,
    y: 548,
    scale: 0.9,
    armL: {sh: 14, el: -132, hand: 'hold', propY: -8, prop: <Mug frame={f} color={C.yellow} />},
    armR: {sh: 34, el: -104, hand: 'hold', propY: -30, prop: <FileDoc label="100 БЕТ" />},
    expr: {eyes: 'open', brows: 'neutral', mouth: 'smile', lookX: 1, lookY: 0.2, turn: 0.3},
    blink: isBlink(f, 11),
    breathe: f / 45,
  };
  const throwPose: Pose = {...base, armR: {sh: 95, el: -20, hand: 'open'}, expr: {...base.expr, mouth: 'open', lookX: 1, lookY: -0.3}};
  const wow: Pose = {...throwPose, armR: {sh: 30, el: -40, hand: 'relaxed'}, expr: {eyes: 'wide', brows: 'up', mouth: 'o', lookX: 1, lookY: -0.6, turn: 0.4}};
  const happy: Pose = {
    ...base,
    armL: {sh: 10, el: -150, hand: 'hold', propY: -8, prop: <Mug frame={f} color={C.yellow} />},
    armR: {sh: 55, el: -95, wr: -12, hand: 'thumb'},
    headTilt: -6,
    expr: {eyes: 'happy', brows: 'up', mouth: 'grin', blush: 1, turn: 0.1},
  };
  const pose = poseAt(f, [
    {at: 0, pose: base},
    {at: s2Upload, pose: throwPose, dur: 5},
    {at: s2Card, pose: wow, dur: 6},
    {at: s2Happy, pose: happy, dur: 7},
  ]);
  // flying file from the hand to the laptop
  const t = clamp((f - s2Upload) / 13);
  const fx = interpolate(t, [0, 1], [300, 650], {easing: Easing.inOut(Easing.quad)});
  const fy = 330 - Math.sin(t * Math.PI) * 150 + t * -40;
  const progress = clamp((f - (s2Upload + 13)) / Math.max(6, s2Card - s2Upload - 13));
  const screen = (
    <g>
      <ChatUI w={242} h={137} label="Claude" color={CLAUDE} frame={f} typeAt={s2Upload + 13} replyAt={s2Card} scale={2.2} />
      {landed && f < s2Card && (
        <g>
          <rect x={46} y={104} width={150} height={14} rx={7} fill="#EDE6DA" stroke={C.ink} strokeWidth={2.5} />
          <rect x={46} y={104} width={150 * progress} height={14} rx={7} fill={CLAUDE} />
        </g>
      )}
    </g>
  );
  return (
    <g>
      <Room wall="#FFE7B0" floor="#F4B860" ht="ht-warm" />
      <Window x={330} y={70} w={190} h={140} frame={f} />
      <Table x={650} y={402} w={330} h={146} />
      <g transform="translate(650 388)">
        <Laptop w={260} glow={landed && f < s2Card + 10 ? 1 : 0}>
          {screen}
        </Laptop>
      </g>
      {f >= s2Card && (
        <g transform={`translate(650 128) rotate(${osc(f, 50, 1.5)})`}>
          <SummaryCard frame={f} at={s2Card} title="ҚЫСҚАША" w={310} h={210} />
        </g>
      )}
      <Character pose={pose} />
      {flying && (
        <g transform={`translate(${fx} ${fy}) rotate(${t * 360}) scale(${1 - t * 0.45})`}>
          <FileDoc label="100 БЕТ" />
        </g>
      )}
      <Sparkles frame={f} at={s2Happy} x={650} y={128} spread={190} />
    </g>
  );
};

export const Scene2: React.FC<{frame: number}> = ({frame}) => {
  const {from, to} = SCENES.s2;
  return <Split frame={frame} from={from} to={to} revealAt={A.s2Reveal} before={<Before f={frame} />} after={<After f={frame} />} />;
};
