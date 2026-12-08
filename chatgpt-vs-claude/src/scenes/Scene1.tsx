import React from 'react';
import {C} from '../theme';
import {A, SCENES} from '../timeline';
import {clamp, osc, poseAt, spr} from '../anim';
import {Character, isBlink, Pose} from '../components/Character';
import {Bubble, InkText, Sparkles, SfxWord} from '../components/Comic';
import {Calendar, ChatUI, PictureArt, Phone, WallClock} from '../components/Props';
import {Room, Split} from './Split';

const GPT = C.teal;

/** БҰРЫН: waiting days for a designer. */
const Before: React.FC<{f: number}> = ({f}) => {
  const {from} = SCENES.s1;
  const tap = Math.max(0, osc(f, 9, 1));
  const base: Pose = {
    x: 300,
    y: 548,
    scale: 0.9,
    armL: {sh: 22, el: -124, hand: 'hold', propY: -30, prop: <Phone w={60} h={104}><ChatUI w={50} h={86} label="Дизайнер" color={C.navy} frame={0} /></Phone>},
    armR: {sh: 40, el: -98, hand: 'fist'},
    legR: 4 + tap * 6,
    kneeR: -tap * 10,
    headTilt: -5 + osc(f, 26, 3),
    expr: {eyes: 'half', brows: 'angry', mouth: 'wavy', sweat: 1, lookX: -0.5, lookY: 1},
    blink: isBlink(f, 7),
    breathe: f / 50,
  };
  const pose = poseAt(f, [
    {at: 0, pose: base},
    {at: from + 30, pose: {...base, headTilt: 6, expr: {...base.expr, eyes: 'open', lookX: 1, lookY: -0.8, mouth: 'frown'}}},
  ]);
  const bub = spr(f, from + 12, 10, 220);
  return (
    <g>
      <Room wall={C.dust} floor={C.dustFloor} />
      <WallClock x={790} y={160} r={74} frame={f} speed={1.2} />
      <Calendar x={612} y={175} frame={f} startAt={from + 8} every={12} />
      <Character pose={pose} />
      {bub > 0 && (
        <Bubble x={22} y={104} w={204} h={88} tx={262} ty={282} scale={bub}>
          <InkText x={124} y={148} size={36} fill={C.ink} stroke={0}>
            ЕРТЕҢ...
          </InkText>
        </Bubble>
      )}
    </g>
  );
};

/** БҮГІН: one sentence to ChatGPT → picture is ready. */
const After: React.FC<{f: number}> = ({f}) => {
  const {s1Type, s1Pop, s1Joy} = A;
  const typing = f >= s1Type && f < s1Pop ? osc(f, 4, 7) : 0;
  const phone = (
    <Phone w={84} h={146} glow={f >= s1Type && f < s1Pop + 10 ? 1 : 0}>
      <ChatUI w={74} h={128} label="ChatGPT" color={GPT} frame={f} typeAt={s1Type} replyAt={s1Pop - 2} scale={1.2} />
    </Phone>
  );
  const base: Pose = {
    x: 255,
    y: 548,
    scale: 0.9,
    armL: {sh: 38, el: -122, hand: 'hold', propY: -46, prop: phone},
    armR: {sh: 22, el: -126 + typing, hand: 'point'},
    expr: {eyes: 'open', brows: 'neutral', mouth: 'smile', lookX: -0.4, lookY: 0.6},
    blink: isBlink(f, 3),
    breathe: f / 45,
  };
  const wow: Pose = {...base, armR: {sh: 30, el: -60, hand: 'open'}, expr: {eyes: 'wide', brows: 'up', mouth: 'o', lookX: 1, lookY: -0.6, turn: 0.6}, headTilt: 6};
  const jumpT = f - s1Joy;
  const lift = jumpT >= 0 && jumpT < 16 ? Math.sin((jumpT / 16) * Math.PI) * 70 : jumpT >= 16 ? Math.abs(osc(f, 18, 6)) : 0;
  const joy: Pose = {
    ...base,
    lift,
    legL: 12,
    legR: 12,
    kneeL: jumpT >= 0 && jumpT < 16 ? -18 : 0,
    kneeR: jumpT >= 0 && jumpT < 16 ? -18 : 0,
    armL: {sh: 150, el: 22, hand: 'hold', propY: -46, prop: phone},
    armR: {sh: 150, el: 18, hand: 'open'},
    expr: {eyes: 'happy', brows: 'up', mouth: 'grin', blush: 1, turn: 0.2},
  };
  const pose = poseAt(f, [
    {at: 0, pose: base},
    {at: s1Pop, pose: wow, dur: 6},
    {at: s1Joy, pose: joy, dur: 6},
  ]);
  const art = spr(f, s1Pop, 9, 200);
  return (
    <g>
      <Room wall="#FFD66B" floor="#F2A65A" ht="ht-warm" />
      {art > 0 && (
        <g transform={`translate(${650} ${240 - (1 - art) * 60}) scale(${art}) rotate(${-4 + osc(f, 40, 2)})`}>
          <PictureArt w={300} h={210} />
        </g>
      )}
      <Sparkles frame={f} at={s1Pop + 4} x={650} y={240} spread={200} />
      <Character pose={pose} />
      <SfxWord frame={f} at={s1Pop} x={820} y={100} text="ПОП!" r={76} life={30} />
    </g>
  );
};

export const Scene1: React.FC<{frame: number}> = ({frame}) => {
  const {from, to} = SCENES.s1;
  return <Split frame={frame} from={from} to={to} revealAt={A.s1Reveal} before={<Before f={frame} />} after={<After f={frame} />} />;
};

export const clampUnused = clamp;
