import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Character, Pose} from './components/Character';
import {C} from './theme';

const base = (x: number, y: number): Pose => ({
  x, y, scale: 0.95,
  armL: {sh: 8, el: 4, hand: 'relaxed'},
  armR: {sh: 8, el: 4, hand: 'relaxed'},
  expr: {eyes: 'open', brows: 'neutral', mouth: 'smile'},
});

const Phone = () => (
  <g>
    <rect x={-22} y={-38} width={44} height={76} rx={8} fill="#2E2A36" stroke={C.ink} strokeWidth={5} />
    <rect x={-16} y={-30} width={32} height={58} rx={3} fill={C.sky} />
  </g>
);

export const RigTest: React.FC = () => {
  const poses: Pose[] = [
    base(180, 600),
    {...base(540, 600), armL: {sh: 150, el: 20, hand: 'open'}, armR: {sh: 150, el: 20, hand: 'open'}, expr: {eyes: 'happy', mouth: 'grin', brows: 'up', blush: 1}},
    {...base(900, 600), armL: {sh: 20, el: -128, hand: 'hold', prop: <Phone />}, armR: {sh: 10, el: 2, hand: 'relaxed'}, expr: {eyes: 'half', mouth: 'flat', brows: 'angry', sweat: 1, lookY: 1}},
    {...base(180, 1150), armL: {sh: 150, el: 75, hand: 'open', over: true}, armR: {sh: 150, el: 75, hand: 'open', over: true}, expr: {eyes: 'wide', mouth: 'o', brows: 'up', messy: true}},
    {...base(540, 1150), armL: {sh: 35, el: -95, hand: 'fist'}, armR: {sh: 60, el: -100, hand: 'thumb', wr: 0}, expr: {eyes: 'wink', mouth: 'smirk', brows: 'neutral'}},
    {...base(900, 1150), armL: {sh: 130, el: 25, hand: 'open'}, armR: {sh: 60, el: -40, hand: 'point'}, expr: {eyes: 'sleepy', mouth: 'yawn', brows: 'sad', bags: true}},
    {...base(180, 1700), armL: {sh: 12, el: -150, hand: 'point', over: true}, armR: {sh: 8, el: 0}, expr: {eyes: 'open', mouth: 'wavy', brows: 'confused', lookX: -1, lookY: -1}},
    {...base(540, 1700), lift: 60, legL: 15, legR: 15, kneeL: -20, kneeR: -20, armL: {sh: 160, el: 10, hand: 'fist'}, armR: {sh: 120, el: 30, hand: 'open'}, expr: {eyes: 'happy', mouth: 'open', blush: 1}},
    {...base(900, 1700), expr: {eyes: 'open', mouth: 'frown', brows: 'sad', turn: 1, lookX: 1}},
  ];
  return (
    <AbsoluteFill style={{background: C.paper}}>
      <svg width={1080} height={1920}>
        {poses.map((p, i) => <Character key={i} pose={p} />)}
      </svg>
    </AbsoluteFill>
  );
};
