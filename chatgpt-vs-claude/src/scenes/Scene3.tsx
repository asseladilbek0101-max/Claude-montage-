import React from 'react';
import {Easing, interpolate} from 'remotion';
import {C} from '../theme';
import {A, SCENES} from '../timeline';
import {clamp, osc, poseAt, spr} from '../anim';
import {Character, isBlink, Pose} from '../components/Character';
import {Bubble, Confetti, SfxWord} from '../components/Comic';
import {Cursor, ErrorScreen, Monitor, QMarks, Smoke, Table, WebPage} from '../components/Props';
import {Room, Split} from './Split';

const MON = {x: 650, y: 388, w: 300, h: 200};
const SCREEN = {x: MON.x - MON.w / 2 + 12, y: MON.y - MON.h - 34, w: MON.w - 24, h: MON.h - 24};

/** БҰРЫН: the site does not work, searching for a programmer. */
const Before: React.FC<{f: number}> = ({f}) => {
  const {from} = SCENES.s3;
  const jitter = osc(f, 3, 2.2);
  const pose: Pose = {
    x: 270 + jitter,
    y: 548,
    scale: 0.9,
    armL: {sh: 148, el: 62, hand: 'open', over: true},
    armR: {sh: 148, el: 62, hand: 'open', over: true},
    headTilt: osc(f, 7, 3),
    expr: {eyes: 'wide', brows: 'up', mouth: 'wavy', messy: true, sweat: 1, lookX: 1},
    breathe: f / 30,
  };
  return (
    <g>
      <Room wall={C.dust} floor={C.dustFloor} />
      <Table x={MON.x} y={402} w={340} h={146} />
      <g transform={`translate(${MON.x} ${MON.y})`}>
        <Monitor w={MON.w} h={MON.h} shakeX={osc(f, 2.5, 3)}>
          <ErrorScreen w={SCREEN.w} h={SCREEN.h} frame={f} />
        </Monitor>
      </g>
      <Smoke x={MON.x + 90} y={MON.y - MON.h - 40} frame={f} />
      <Smoke x={MON.x - 100} y={MON.y - MON.h - 30} frame={f + 20} n={3} />
      <Character pose={pose} />
      <QMarks frame={f} x={385} y={100} text="?!" color={C.red} />
      <SfxWord frame={f} at={from + 6} x={815} y={100} text="БЗЗ!" r={70} fill={C.white} life={22} />
    </g>
  );
};

/** БҮГІН: describe it to Claude → a working page appears. */
const After: React.FC<{f: number}> = ({f}) => {
  const {s3Talk, s3Build, s3Click} = A;
  const base: Pose = {
    x: 260,
    y: 548,
    scale: 0.9,
    armL: {sh: 10, el: 4, hand: 'relaxed'},
    armR: {sh: 12, el: 2, hand: 'relaxed'},
    expr: {eyes: 'open', mouth: 'smile', lookX: 0.6},
    blink: isBlink(f, 21),
    breathe: f / 45,
  };
  const talk: Pose = {
    ...base,
    armR: {sh: 70 + osc(f, 10, 8), el: -55, hand: 'open'},
    armL: {sh: 30, el: -80, hand: 'relaxed'},
    expr: {eyes: 'open', mouth: Math.floor(f / 4) % 2 ? 'talk' : 'smile', lookX: 1, lookY: -0.5, turn: 0.3},
  };
  const point: Pose = {
    ...base,
    armR: {sh: 88, el: -14, hand: 'point'},
    armL: {sh: 36, el: -96, hand: 'fist'},
    expr: {eyes: 'wide', brows: 'up', mouth: 'open', lookX: 1, turn: 0.5},
  };
  const jt = f - s3Click - 2;
  const yay: Pose = {
    ...base,
    lift: jt >= 0 && jt < 16 ? Math.sin((jt / 16) * Math.PI) * 60 : 0,
    kneeL: jt >= 0 && jt < 16 ? -16 : 0,
    kneeR: jt >= 0 && jt < 16 ? -16 : 0,
    armL: {sh: 150, el: 15, hand: 'fist'},
    armR: {sh: 150, el: 15, hand: 'fist'},
    expr: {eyes: 'happy', brows: 'up', mouth: 'grin', blush: 1},
  };
  const pose = poseAt(f, [
    {at: 0, pose: base},
    {at: s3Talk, pose: talk, dur: 6},
    {at: s3Build, pose: point, dur: 6},
    {at: s3Click + 2, pose: yay, dur: 5},
  ]);
  const bubble = f >= s3Talk && f < s3Build + 6 ? spr(f, s3Talk, 10, 220) * (1 - clamp((f - s3Build) / 6)) : 0;
  // cursor flies to the button and clicks
  const btn = {x: SCREEN.x + SCREEN.w / 2, y: SCREEN.y + SCREEN.h * 0.83};
  const ct = clamp((f - (s3Click - 10)) / 10);
  const cx = interpolate(ct, [0, 1], [btn.x + 170, btn.x + 6], {easing: Easing.out(Easing.cubic)});
  const cy = interpolate(ct, [0, 1], [btn.y + 120, btn.y + 4], {easing: Easing.out(Easing.cubic)});
  const press = f >= s3Click && f < s3Click + 5 ? 1 : 0;
  return (
    <g>
      <Room wall="#FFE08A" floor="#F2A65A" ht="ht-warm" />
      <Table x={MON.x} y={402} w={340} h={146} />
      <g transform={`translate(${MON.x} ${MON.y})`}>
        <Monitor w={MON.w} h={MON.h}>
          {f < s3Build ? (
            <g>
              <rect x={0} y={0} width={SCREEN.w} height={SCREEN.h} fill="#FFF8EC" />
              {Math.floor(f / 8) % 2 === 0 && <rect x={24} y={24} width={5} height={30} fill={C.ink} />}
            </g>
          ) : (
            <WebPage w={SCREEN.w} h={SCREEN.h} frame={f} at={s3Build} pressed={press} />
          )}
        </Monitor>
      </g>
      <Character pose={pose} />
      {bubble > 0 && (
        <Bubble x={345} y={60} w={220} h={100} tx={315} ty={175} scale={bubble}>
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={410 + i * 45} cy={110} r={11} fill={C.ink} opacity={0.35 + 0.65 * Math.abs(Math.sin(f / 4 + i))} />
          ))}
        </Bubble>
      )}
      {f >= s3Click - 10 && f < s3Click + 40 && (
        <g transform={`translate(${cx} ${cy})`}>
          <Cursor press={press} />
        </g>
      )}
      <Confetti frame={f} at={s3Click + 2} x={btn.x} y={btn.y - 30} n={40} power={0.8} />
      <SfxWord frame={f} at={s3Click + 2} x={800} y={100} text="ДАЙЫН!" r={84} fill={C.yellow} color={C.teal} life={34} />
    </g>
  );
};

export const Scene3: React.FC<{frame: number}> = ({frame}) => {
  const {from, to} = SCENES.s3;
  return <Split frame={frame} from={from} to={to} revealAt={A.s3Reveal} before={<Before f={frame} />} after={<After f={frame} />} />;
};
