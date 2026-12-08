import React from 'react';
import {C, FONT} from '../theme';
import {A, SCENES} from '../timeline';
import {osc, poseAt, spr} from '../anim';
import {Character, isBlink, Pose} from '../components/Character';
import {Confetti, Halftone, InkText, Rays, Sparkles} from '../components/Comic';
import {BookmarkIcon, Cursor, PlaneIcon} from '../components/Props';

const Btn: React.FC<{f: number; at: number; pressAt: number; x: number; y: number; text: string; color: string; icon: React.ReactNode}> = ({
  f,
  at,
  pressAt,
  x,
  y,
  text,
  color,
  icon,
}) => {
  const s = spr(f, at, 9, 230);
  if (s <= 0) return null;
  const pressed = f >= pressAt && f < pressAt + 6;
  const w = 460;
  const h = 128;
  return (
    <g transform={`translate(${x} ${y + (pressed ? 6 : 0)}) scale(${s * (pressed ? 0.94 : 1)}) rotate(${osc(f, 34, 1.5)})`}>
      <rect x={-w / 2 + 10} y={-h / 2 + 14} width={w} height={h} rx={34} fill={C.ink} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={34} fill={color} stroke={C.ink} strokeWidth={8} />
      <g transform={`translate(${-w / 2 + 60} 0)`}>{icon}</g>
      <text x={-w / 2 + 106} y={3} fontFamily={FONT} fontWeight={900} fontSize={36} dominantBaseline="central" fill={C.ink}>
        {text}
      </text>
    </g>
  );
};

/** Call to action: save it, send it to a friend. */
export const Cta: React.FC<{frame: number}> = ({frame: f}) => {
  const {from} = SCENES.cta;
  const enter = spr(f, from, 12, 160);
  const wave = osc(f, 10, 18);
  const pose: Pose = poseAt(f, [
    {
      at: 0,
      pose: {
        x: 540,
        y: 1150,
        scale: 0.98,
        armL: {sh: 52, el: -92, wr: -12, hand: 'thumb'},
        armR: {sh: 140 + wave, el: 20 - wave * 0.6, hand: 'open'},
        expr: {eyes: 'happy', brows: 'up', mouth: 'grin', blush: 1},
        blink: isBlink(f, 9),
        breathe: f / 40,
      },
    },
  ]);
  const save = {x: 300, y: 1300};
  const send = {x: 780, y: 1300};
  const cur = f < A.ctaSend + 4 ? save : send;
  const pressAt1 = A.ctaSave + 8;
  const pressAt2 = A.ctaSend + 8;
  const cursorT = f < A.ctaSend ? Math.min(1, Math.max(0, (f - A.ctaSave) / 8)) : Math.min(1, Math.max(0, (f - A.ctaSend) / 8));
  const title = spr(f, from + 2, 10, 200);
  return (
    <g>
      <Rays cx={540} cy={820} frame={f} c1="#FFC94A" c2={C.yellow} speed={0.35} />
      <Halftone x={0} y={0} w={1080} h={1920} id="ht-warm" fade="up" />
      <g transform={`translate(0 ${(1 - enter) * 300})`}>
        <g transform={`translate(540 420) scale(${title}) rotate(-4)`}>
          <InkText x={0} y={0} size={92} fill={C.white} italic stroke={16}>
            ПАЙДАЛЫ БОЛСА
          </InkText>
        </g>
        <Sparkles frame={f} at={from + 4} x={540} y={830} spread={330} n={8} color={C.white} />
        <Character pose={pose} />
        <Btn f={f} at={A.ctaSave} pressAt={pressAt1} x={save.x} y={save.y} text="САҚТАП ҚОЙ" color={C.yellow} icon={<BookmarkIcon s={1.3} />} />
        <Btn f={f} at={A.ctaSend} pressAt={pressAt2} x={send.x} y={send.y} text="ДОСЫҢА ЖІБЕР" color={C.teal} icon={<PlaneIcon s={1.1} />} />
        {f >= A.ctaSave && (
          <g transform={`translate(${cur.x + 60 + (1 - cursorT) * 160} ${cur.y + 10 + (1 - cursorT) * 140})`}>
            <Cursor press={(f >= pressAt1 && f < pressAt1 + 6) || (f >= pressAt2 && f < pressAt2 + 6) ? 1 : 0} />
          </g>
        )}
        <Confetti frame={f} at={pressAt2 + 2} x={540} y={1100} n={60} power={1.1} />
        <Confetti frame={f} at={pressAt1 + 2} x={300} y={1240} n={24} power={0.7} />
      </g>
    </g>
  );
};
