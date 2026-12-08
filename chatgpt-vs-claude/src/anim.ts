import {Easing, interpolate, spring} from 'remotion';
import {FPS} from './theme';
import type {ArmPose, Expr, Pose} from './components/Character';

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** 0 → 1 spring that starts at frame `at` (0 before). */
export const spr = (frame: number, at: number, damping = 12, stiffness = 170, mass = 0.8) =>
  frame < at ? 0 : spring({frame: frame - at, fps: FPS, config: {damping, stiffness, mass}});

/** Linear 0 → 1 ramp from `at` over `dur` frames, eased. */
export const ramp = (frame: number, at: number, dur: number, ease = Easing.inOut(Easing.cubic)) =>
  interpolate(frame, [at, at + dur], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});

export const osc = (frame: number, period: number, amp = 1, phase = 0) =>
  Math.sin(((frame / period) * 2 + phase) * Math.PI) * amp;

/** Quick shake that decays after an impact at `at`. */
export const shake = (frame: number, at: number, strength = 14, dur = 12) => {
  const d = frame - at;
  if (d < 0 || d > dur) return {x: 0, y: 0};
  const k = 1 - d / dur;
  return {x: Math.sin(d * 2.7) * strength * k, y: Math.cos(d * 3.3) * strength * 0.6 * k};
};

// ------------------------------------------------------------------ pose blending
const mixNum = (a: number | undefined, b: number | undefined, t: number, def = 0) => lerp(a ?? def, b ?? def, t);

const mixArm = (a: ArmPose, b: ArmPose, t: number): ArmPose => ({
  sh: mixNum(a.sh, b.sh, t),
  el: mixNum(a.el, b.el, t),
  wr: mixNum(a.wr, b.wr, t),
  hand: t < 0.5 ? a.hand : b.hand,
  prop: t < 0.5 ? a.prop : b.prop,
  propY: mixNum(a.propY, b.propY, t),
  over: t < 0.5 ? a.over : b.over,
});

const mixExpr = (a: Expr, b: Expr, t: number): Expr => ({
  ...(t < 0.5 ? a : b),
  lookX: mixNum(a.lookX, b.lookX, t),
  lookY: mixNum(a.lookY, b.lookY, t),
  turn: mixNum(a.turn, b.turn, t),
  blush: mixNum(a.blush, b.blush, t),
  sweat: mixNum(a.sweat, b.sweat, t),
});

export const mixPose = (a: Pose, b: Pose, t: number): Pose => ({
  ...(t < 0.5 ? a : b),
  x: mixNum(a.x, b.x, t),
  y: mixNum(a.y, b.y, t),
  scale: mixNum(a.scale, b.scale, t, 1),
  lean: mixNum(a.lean, b.lean, t),
  lift: mixNum(a.lift, b.lift, t),
  squash: mixNum(a.squash, b.squash, t, 1),
  headTilt: mixNum(a.headTilt, b.headTilt, t),
  headY: mixNum(a.headY, b.headY, t),
  legL: mixNum(a.legL, b.legL, t, 2),
  legR: mixNum(a.legR, b.legR, t, 2),
  kneeL: mixNum(a.kneeL, b.kneeL, t),
  kneeR: mixNum(a.kneeR, b.kneeR, t),
  armL: mixArm(a.armL, b.armL, t),
  armR: mixArm(a.armR, b.armR, t),
  expr: mixExpr(a.expr, b.expr, t),
});

export type Key = {at: number; pose: Pose; dur?: number};

/** Pose at `frame` from a list of keys; each key blends in over `dur` frames (default 8). */
export const poseAt = (frame: number, keys: Key[]): Pose => {
  let cur = keys[0].pose;
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (frame < k.at) break;
    const t = ramp(frame, k.at, k.dur ?? 8, Easing.out(Easing.back(1.4)));
    cur = mixPose(cur, k.pose, clamp(t, 0, 1.15));
  }
  return cur;
};
