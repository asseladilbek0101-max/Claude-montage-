import React from 'react';
import {C} from '../theme';
import {ramp} from '../anim';
import {ArrowBadge, Halftone} from '../components/Comic';
import {Panel} from '../components/Panel';
import {ARROW, BOT, FLOOR_Y, TOP} from '../layout';

/** Room background inside a panel: wall + halftone + floor. */
export const Room: React.FC<{wall: string; floor: string; ht?: string; w?: number; h?: number}> = ({wall, floor, ht = 'ht-dark', w = TOP.w, h = TOP.h}) => (
  <g>
    <rect x={0} y={0} width={w} height={h} fill={wall} />
    <Halftone w={w} h={FLOOR_Y} id={ht} fade="down" />
    <rect x={0} y={FLOOR_Y} width={w} height={h - FLOOR_Y} fill={floor} />
    <Halftone y={FLOOR_Y} w={w} h={h - FLOOR_Y} id="ht-dark-s" fade="none" />
    <line x1={0} y1={FLOOR_Y} x2={w} y2={FLOOR_Y} stroke={C.ink} strokeWidth={6} />
  </g>
);

export const Split: React.FC<{
  frame: number;
  from: number;
  to: number;
  revealAt: number;
  before: React.ReactNode;
  after: React.ReactNode;
}> = ({frame, from, to, revealAt, before, after}) => {
  const zoomTop = 0.035 * ramp(frame, from, to - from);
  const zoomBot = 0.035 * ramp(frame, revealAt, to - revealAt);
  const dim = ramp(frame, revealAt, 8);
  return (
    <g>
      <Panel frame={frame} {...TOP} enterAt={from} from="top" label="БҰРЫН" dim={dim} zoom={zoomTop}>
        {before}
      </Panel>
      <Panel frame={frame} {...BOT} enterAt={from + 3} from="bottom" label="БҮГІН" labelColor={C.ink} revealAt={revealAt} zoom={zoomBot}>
        {after}
      </Panel>
      <ArrowBadge frame={frame} x={ARROW.x} y={ARROW.y} appearAt={from + 6} pulseAt={revealAt} />
    </g>
  );
};
