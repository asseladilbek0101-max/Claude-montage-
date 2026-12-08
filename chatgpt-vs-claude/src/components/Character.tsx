import React from 'react';
import {C, STROKE} from '../theme';

/*
 * Comic character rig. Local units: origin on the ground between the feet,
 * y grows downward (SVG), so the body lives at negative y. Height ~ 490.
 * Arms are drawn hanging down (+y) and rotated at shoulder / elbow / wrist.
 * Angles: sh > 0 lifts the arm outward, el rotates the forearm further the same
 * way (negative folds it in front of the body), wr turns the hand.
 * The right arm (viewer's right) is mirrored, so the same numbers mirror the pose.
 */

export type HandPose = 'open' | 'relaxed' | 'fist' | 'point' | 'thumb' | 'hold';
export type ArmPose = {
  sh: number;
  el: number;
  wr?: number;
  hand?: HandPose;
  /** Object held in this hand, drawn upright in world space, centred on the palm. */
  prop?: React.ReactNode;
  /** World-space vertical offset of the held object (negative = the hand grips its lower part). */
  propY?: number;
  /** Draw this arm in front of the head (hands on head, hand at mouth). */
  over?: boolean;
};
export type Eyes = 'open' | 'half' | 'closed' | 'happy' | 'wide' | 'wink' | 'sleepy';
export type Brows = 'neutral' | 'up' | 'angry' | 'sad' | 'confused';
export type Mouth = 'smile' | 'grin' | 'open' | 'o' | 'frown' | 'flat' | 'wavy' | 'yawn' | 'smirk' | 'talk';
export type Expr = {
  eyes?: Eyes;
  brows?: Brows;
  mouth?: Mouth;
  lookX?: number;
  lookY?: number;
  blush?: number;
  sweat?: number;
  bags?: boolean;
  messy?: boolean;
  turn?: number;
};
export type Pose = {
  x: number;
  y: number;
  scale?: number;
  lean?: number;
  lift?: number;
  squash?: number;
  headTilt?: number;
  headY?: number;
  armL: ArmPose;
  armR: ArmPose;
  legL?: number;
  legR?: number;
  kneeL?: number;
  kneeR?: number;
  expr: Expr;
  blink?: boolean;
  breathe?: number;
};

const S = STROKE;
const ink = C.ink;

// ------------------------------------------------------------------ hands
const fingerRect = (x: number, len: number, rot: number, key: string, y = 20, w = 8.5) => (
  <rect key={key} x={x - w / 2} y={y} width={w} height={len} rx={w / 2} transform={`rotate(${rot} ${x} ${y})`} />
);

const palm = <path key="palm" d="M -14 -2 L 14 -2 Q 18 13 15.5 26 Q 0 32 -15.5 26 Q -18 13 -14 -2 Z" />;

function handShapes(pose: HandPose): {back: React.ReactNode[]; front: React.ReactNode[]} {
  switch (pose) {
    case 'open':
      return {
        back: [
          palm,
          fingerRect(9.5, 24, -12, 'f1', 20, 7.5),
          fingerRect(3.2, 27, -4, 'f2', 21, 7.5),
          fingerRect(-3, 25, 4, 'f3', 21, 7.5),
          fingerRect(-9.5, 19, 13, 'f4', 19, 7),
          fingerRect(12.5, 20, -62, 'th', 5, 9),
        ],
        front: [],
      };
    case 'relaxed':
      return {
        back: [
          palm,
          fingerRect(9.5, 18, -5, 'f1', 20, 7.5),
          fingerRect(3.2, 21, -1, 'f2', 21, 7.5),
          fingerRect(-3, 20, 3, 'f3', 21, 7.5),
          fingerRect(-9.5, 16, 8, 'f4', 19, 7),
          fingerRect(12.5, 17, -32, 'th', 5, 9),
        ],
        front: [],
      };
    case 'point':
      return {
        back: [palm, fingerRect(8.5, 27, -3, 'f1')],
        front: [
          <circle key="k2" cx={2.5} cy={27} r={6} />,
          <circle key="k3" cx={-4} cy={27} r={6} />,
          <circle key="k4" cx={-10} cy={25} r={5.5} />,
          <rect key="th" x={-2} y={8} width={17} height={9} rx={4.5} />,
        ],
      };
    case 'thumb':
      return {
        back: [palm],
        front: [
          <circle key="k1" cx={9} cy={27} r={6} />,
          <circle key="k2" cx={2.5} cy={28.5} r={6} />,
          <circle key="k3" cx={-4} cy={28} r={6} />,
          <circle key="k4" cx={-10} cy={25.5} r={5.5} />,
          <rect key="th" x={10} y={-2} width={9.5} height={22} rx={4.75} transform="rotate(-118 14.75 3)" />,
        ],
      };
    case 'hold':
      return {
        back: [palm, fingerRect(12, 12, -40, 'th', 4, 9.5)],
        front: [
          <rect key="h1" x={4.5} y={18} width={8.5} height={13} rx={4.25} />,
          <rect key="h2" x={-1.5} y={20} width={8.5} height={13} rx={4.25} />,
          <rect key="h3" x={-7.5} y={19} width={8.5} height={12} rx={4.25} />,
          <rect key="h4" x={-13} y={16} width={8} height={11} rx={4} />,
        ],
      };
    case 'fist':
    default:
      return {
        back: [palm],
        front: [
          <circle key="k1" cx={9} cy={27} r={6} />,
          <circle key="k2" cx={2.5} cy={28.5} r={6} />,
          <circle key="k3" cx={-4} cy={28} r={6} />,
          <circle key="k4" cx={-10} cy={25.5} r={5.5} />,
          <rect key="th" x={-3} y={9} width={18} height={9} rx={4.5} />,
        ],
      };
  }
}

const Union: React.FC<{children: React.ReactNode; fill: string; w?: number}> = ({children, fill, w = S}) => (
  <>
    <g fill={ink} stroke={ink} strokeWidth={w * 2} strokeLinejoin="round">
      {children}
    </g>
    <g fill={fill}>{children}</g>
  </>
);

export const Hand: React.FC<{pose: HandPose; prop?: React.ReactNode; propRot?: number; propY?: number; mirror?: boolean}> = ({
  pose,
  prop,
  propRot = 0,
  propY = 0,
  mirror,
}) => {
  const {back, front} = handShapes(pose);
  const spread = pose === 'open' || pose === 'relaxed';
  return (
    <g transform="scale(1.12)">
      <Union fill={C.skin} w={S * 0.8}>
        {back}
      </Union>
      {prop ? (
        <g transform={`translate(0 22) rotate(${propRot}) ${mirror ? 'scale(-1 1)' : ''} translate(0 ${propY})`}>{prop}</g>
      ) : null}
      {front.length ? (
        <Union fill={C.skin} w={S * 0.8}>
          {front}
        </Union>
      ) : null}
      {spread && (
        <g stroke={C.skinShade} strokeWidth={2.2} strokeLinecap="round">
          <line x1={6.4} y1={22} x2={6.4} y2={29} />
          <line x1={0.1} y1={23} x2={0.1} y2={30} />
          <line x1={-6.3} y1={22} x2={-6.3} y2={28} />
        </g>
      )}
      {/* knuckle shading */}
      {(pose === 'fist' || pose === 'thumb' || pose === 'point') && (
        <path d="M -12 22 Q 0 25 13 21" stroke={C.skinShade} strokeWidth={2.5} fill="none" strokeLinecap="round" />
      )}
    </g>
  );
};

// ------------------------------------------------------------------ arms & legs
const Arm: React.FC<{side: 'L' | 'R'; pose: ArmPose}> = ({side, pose}) => {
  const {sh, el, wr = 0, hand = 'relaxed', prop, propY = 0} = pose;
  const mirror = side === 'R';
  const total = sh + el + wr;
  const tree = (layer: 'outline' | 'fill') => {
    const st = layer === 'outline' ? {fill: ink, stroke: ink, strokeWidth: S * 2, strokeLinejoin: 'round' as const} : {fill: C.blazer};
    return (
      <g transform={`rotate(${sh})`}>
        <rect x={-15.5} y={-10} width={31} height={96} rx={15} {...st} />
        <g transform={`translate(0 82) rotate(${el})`}>
          <rect x={-13.5} y={-12} width={27} height={84} rx={13} {...st} />
          {layer === 'fill' && (
            <>
              <rect x={-13.5} y={60} width={27} height={12} fill={C.top} />
              <line x1={-13.5} y1={60} x2={13.5} y2={60} stroke={ink} strokeWidth={3} />
              <path d="M -8 -4 Q 0 2 8 -4" stroke={C.lapel} strokeWidth={3} fill="none" strokeLinecap="round" />
              <g transform={`translate(0 72) rotate(${wr})`}>
                <Hand pose={hand} prop={prop} propRot={-total} propY={propY} mirror={mirror} />
              </g>
            </>
          )}
        </g>
      </g>
    );
  };
  return (
    <g transform={`translate(${mirror ? 54 : -54} -318) ${mirror ? 'scale(-1 1)' : ''}`}>
      {tree('outline')}
      {tree('fill')}
    </g>
  );
};

const Leg: React.FC<{side: 'L' | 'R'; swing: number; knee: number}> = ({side, swing, knee}) => {
  const mirror = side === 'R';
  const tree = (layer: 'outline' | 'fill') => {
    const st = layer === 'outline' ? {fill: ink, stroke: ink, strokeWidth: S * 2, strokeLinejoin: 'round' as const} : {fill: C.pants};
    return (
      <g transform={`rotate(${swing})`}>
        <rect x={-19} y={-6} width={38} height={94} rx={12} {...st} />
        <g transform={`translate(0 86) rotate(${knee})`}>
          <rect x={-16} y={-8} width={32} height={82} rx={10} {...st} />
          {layer === 'fill' && (
            <g transform="translate(0 74)">
              {/* shoe pointing outward */}
              <path
                d="M -14 -6 L 14 -6 Q 18 6 14 12 L -30 12 Q -36 4 -24 -2 Z"
                fill={C.shoe}
                stroke={ink}
                strokeWidth={S}
                strokeLinejoin="round"
              />
              <line x1={-31} y1={9} x2={15} y2={9} stroke={C.white} strokeWidth={3} />
            </g>
          )}
        </g>
      </g>
    );
  };
  return (
    <g transform={`translate(${mirror ? 21 : -21} -172) ${mirror ? 'scale(-1 1)' : ''}`}>
      {tree('outline')}
      {tree('fill')}
    </g>
  );
};

// ------------------------------------------------------------------ face
const Eye: React.FC<{cx: number; kind: Eyes; lookX: number; lookY: number; side: number}> = ({cx, kind, lookX, lookY, side}) => {
  const cy = -418;
  const uid = React.useId();
  if (kind === 'closed') {
    return <path d={`M ${cx - 11} ${cy} Q ${cx} ${cy + 5} ${cx + 11} ${cy}`} stroke={ink} strokeWidth={4} fill="none" strokeLinecap="round" />;
  }
  if (kind === 'happy') {
    return <path d={`M ${cx - 11} ${cy + 3} Q ${cx} ${cy - 9} ${cx + 11} ${cy + 3}`} stroke={ink} strokeWidth={4.5} fill="none" strokeLinecap="round" />;
  }
  const ry = kind === 'half' ? 4.5 : kind === 'sleepy' ? 2.8 : kind === 'wide' ? 11 : 8.5;
  const rx = kind === 'wide' ? 12.5 : 11.5;
  const pr = kind === 'wide' ? 4.2 : Math.min(6, ry + 0.5);
  const px = cx + lookX * 4.5;
  const py = cy + lookY * 3 + (kind === 'half' || kind === 'sleepy' ? 1.5 : 0);
  const id = 'eye' + uid.replace(/[^a-zA-Z0-9]/g, '');
  return (
    <g>
      <defs>
        <clipPath id={id}>
          <ellipse cx={cx} cy={cy} rx={rx} ry={ry} />
        </clipPath>
      </defs>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={C.white} />
      <g clipPath={`url(#${id})`}>
        <circle cx={px} cy={py} r={pr + 1.5} fill="#5A3A22" />
        <circle cx={px} cy={py} r={pr - 1.2} fill={ink} />
        <circle cx={px + 2} cy={py - 2} r={1.6} fill={C.white} />
      </g>
      {/* upper lid / eyeliner with a small wing */}
      <path
        d={`M ${cx - side * (rx + 1)} ${cy + 1} Q ${cx} ${cy - ry * 1.55} ${cx + side * (rx + 1)} ${cy + 1} L ${cx + side * (rx + 6)} ${cy - 4}`}
        stroke={ink}
        strokeWidth={4.2}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke={ink} strokeWidth={2} />
    </g>
  );
};

const browPath = (kind: Brows, side: number) => {
  // side: -1 = viewer-left eye, 1 = viewer-right; inner end is near x = side * 9
  const o = side * 9;
  const out = side * 33;
  switch (kind) {
    case 'up':
      return `M ${o} -446 Q ${side * 21} -455 ${out} -447`;
    case 'angry':
      return `M ${o} -434 Q ${side * 21} -440 ${out} -446`;
    case 'sad':
      return `M ${o} -447 Q ${side * 21} -444 ${out} -436`;
    case 'confused':
      return side < 0 ? `M ${o} -448 Q ${side * 21} -457 ${out} -449` : `M ${o} -436 Q ${side * 21} -438 ${out} -437`;
    default:
      return `M ${o} -440 Q ${side * 21} -447 ${out} -441`;
  }
};

const MouthShape: React.FC<{kind: Mouth; tx: number}> = ({kind, tx}) => {
  const y = -381;
  const dark = '#6E1E22';
  switch (kind) {
    case 'grin':
      return (
        <g transform={`translate(${tx} ${y})`}>
          <path d="M -19 -6 Q 0 -3 19 -6 Q 15 17 0 18 Q -15 17 -19 -6 Z" fill={dark} stroke={ink} strokeWidth={4} strokeLinejoin="round" />
          <path d="M -16 -4 Q 0 -1 16 -4 L 14 2 Q 0 4 -14 2 Z" fill={C.white} />
          <ellipse cx={0} cy={12} rx={9} ry={5} fill="#E86A6A" />
        </g>
      );
    case 'open':
    case 'talk':
      return (
        <g transform={`translate(${tx} ${y})`}>
          <ellipse cx={0} cy={2} rx={11} ry={kind === 'talk' ? 7 : 10} fill={dark} stroke={ink} strokeWidth={4} />
          <ellipse cx={0} cy={kind === 'talk' ? 5 : 7} rx={6} ry={3.5} fill="#E86A6A" />
        </g>
      );
    case 'o':
      return <ellipse cx={tx} cy={y + 2} rx={8} ry={10.5} fill={dark} stroke={ink} strokeWidth={4} />;
    case 'yawn':
      return (
        <g transform={`translate(${tx} ${y + 4})`}>
          <ellipse cx={0} cy={0} rx={13} ry={17} fill={dark} stroke={ink} strokeWidth={4} />
          <ellipse cx={0} cy={9} rx={7} ry={5} fill="#E86A6A" />
        </g>
      );
    case 'frown':
      return <path d={`M ${tx - 12} ${y + 5} Q ${tx} ${y - 6} ${tx + 12} ${y + 5}`} stroke={ink} strokeWidth={4.5} fill="none" strokeLinecap="round" />;
    case 'flat':
      return <path d={`M ${tx - 10} ${y} L ${tx + 10} ${y + 1}`} stroke={ink} strokeWidth={4.5} fill="none" strokeLinecap="round" />;
    case 'wavy':
      return (
        <path
          d={`M ${tx - 15} ${y} q 3.75 -5 7.5 0 q 3.75 5 7.5 0 q 3.75 -5 7.5 0 q 3.75 5 7.5 0`}
          stroke={ink}
          strokeWidth={4}
          fill="none"
          strokeLinecap="round"
        />
      );
    case 'smirk':
      return <path d={`M ${tx - 11} ${y + 1} Q ${tx + 4} ${y + 5} ${tx + 15} ${y - 7}`} stroke={ink} strokeWidth={4.5} fill="none" strokeLinecap="round" />;
    case 'smile':
    default:
      return (
        <path d={`M ${tx - 15} ${y - 3} Q ${tx} ${y + 12} ${tx + 15} ${y - 3}`} stroke="#8C2A30" strokeWidth={5} fill="none" strokeLinecap="round" />
      );
  }
};

const Head: React.FC<{expr: Expr; blink: boolean}> = ({expr, blink}) => {
  const {eyes = 'open', brows = 'neutral', mouth = 'smile', lookX = 0, lookY = 0, blush = 0, sweat = 0, bags, messy, turn = 0} = expr;
  const tx = turn * 9;
  const eyeL: Eyes = blink && eyes !== 'happy' && eyes !== 'closed' ? 'closed' : eyes === 'wink' ? 'open' : eyes;
  const eyeR: Eyes = blink && eyes !== 'happy' && eyes !== 'closed' ? 'closed' : eyes === 'wink' ? 'happy' : eyes;
  return (
    <g>
      {/* bun at the nape (behind) */}
      <circle cx={46 - tx * 0.6} cy={-371} r={22} fill={C.hair} stroke={ink} strokeWidth={S} />
      <path d={`M ${36 - tx * 0.6} -378 q 10 -8 18 2 q -6 8 -14 2`} stroke={C.hairShine} strokeWidth={3} fill="none" strokeLinecap="round" />
      {/* hair volume behind the face */}
      <ellipse cx={0} cy={-424} rx={62} ry={66} fill={C.hair} stroke={ink} strokeWidth={S} />
      {/* ears + earrings */}
      {[-1, 1].map((s) => (
        <g key={s}>
          <ellipse cx={s * 53 + tx * 0.3} cy={-410} rx={9} ry={13} fill={C.skin} stroke={ink} strokeWidth={4} />
          <circle cx={s * 54 + tx * 0.3} cy={-394} r={4.5} fill={C.gold} stroke={ink} strokeWidth={2.5} />
        </g>
      ))}
      {/* face */}
      <path
        d="M 0 -478 C 35 -478 55 -452 55 -418 C 55 -386 35 -356 0 -353 C -35 -356 -55 -386 -55 -418 C -55 -452 -35 -478 0 -478 Z"
        fill={C.skin}
        stroke={ink}
        strokeWidth={S}
      />
      {/* soft shade on the right cheek */}
      <path d="M 40 -440 C 52 -420 48 -380 18 -360 C 36 -380 44 -405 40 -440 Z" fill={C.skinShade} opacity={0.55} />
      {/* hair cap with centre part */}
      <path
        d="M -58 -414 C -64 -470 -32 -496 0 -494 C 32 -496 64 -470 58 -414 C 52 -440 34 -458 6 -460 L 0 -470 L -6 -460 C -34 -458 -52 -440 -58 -414 Z"
        fill={C.hair}
        stroke={ink}
        strokeWidth={S}
        strokeLinejoin="round"
      />
      <path d="M -40 -468 Q -26 -484 -8 -486" stroke={C.hairShine} strokeWidth={5} fill="none" strokeLinecap="round" />
      <path d="M 14 -486 Q 30 -482 40 -470" stroke={C.hairShine} strokeWidth={4} fill="none" strokeLinecap="round" />
      {messy && (
        <g fill={C.hair} stroke={ink} strokeWidth={4} strokeLinejoin="round">
          <path d="M -30 -486 L -44 -516 L -20 -492 Z" />
          <path d="M -4 -494 L -2 -530 L 10 -494 Z" />
          <path d="M 24 -488 L 46 -512 L 36 -480 Z" />
          <path d="M 54 -452 L 80 -462 L 58 -438 Z" />
        </g>
      )}
      {/* brows */}
      {[-1, 1].map((s) => (
        <path
          key={s}
          d={browPath(brows, s)}
          transform={`translate(${tx} 0)`}
          stroke={C.hair}
          strokeWidth={6}
          fill="none"
          strokeLinecap="round"
        />
      ))}
      {/* eyes */}
      <Eye cx={-21 + tx} kind={eyeL} lookX={lookX} lookY={lookY} side={-1} />
      <Eye cx={21 + tx} kind={eyeR} lookX={lookX} lookY={lookY} side={1} />
      {bags &&
        [-1, 1].map((s) => (
          <path key={s} d={`M ${s * 21 + tx - 10} -404 Q ${s * 21 + tx} -398 ${s * 21 + tx + 10} -404`} stroke="#8E6A80" strokeWidth={3} fill="none" strokeLinecap="round" />
        ))}
      {/* nose */}
      <path d={`M ${tx + 1} -408 Q ${tx + 7} -398 ${tx - 2} -395`} stroke={C.skinShade} strokeWidth={3.5} fill="none" strokeLinecap="round" />
      {blush > 0 &&
        [-1, 1].map((s) => <ellipse key={s} cx={s * 31 + tx} cy={-392} rx={10} ry={5.5} fill={C.blush} opacity={0.65 * blush} />)}
      <MouthShape kind={mouth} tx={tx} />
      {sweat > 0 && (
        <g opacity={sweat} transform="translate(60 -452)">
          <path d="M 0 -14 Q 9 2 0 8 Q -9 2 0 -14 Z" fill="#9EE3F5" stroke={ink} strokeWidth={3} />
        </g>
      )}
    </g>
  );
};

// ------------------------------------------------------------------ body
const Torso: React.FC = () => (
  <g>
    {/* neck */}
    <rect x={-13} y={-366} width={26} height={36} fill={C.skin} stroke={ink} strokeWidth={S} />
    <path d="M -13 -352 Q 0 -342 13 -352 L 13 -340 L -13 -340 Z" fill={C.skinShade} />
    {/* blazer */}
    <path
      d="M -28 -340 Q -58 -338 -64 -316 L -52 -232 Q -46 -200 -56 -158 L 56 -158 Q 46 -200 52 -232 L 64 -316 Q 58 -338 28 -340 Z"
      fill={C.blazer}
      stroke={ink}
      strokeWidth={S}
      strokeLinejoin="round"
    />
    {/* top */}
    <path d="M -24 -340 L 0 -262 L 24 -340 Z" fill={C.top} stroke={ink} strokeWidth={4} strokeLinejoin="round" />
    {/* lapels */}
    <path d="M -25 -341 L -3 -262 L -24 -272 L -38 -318 Z" fill={C.lapel} stroke={ink} strokeWidth={4} strokeLinejoin="round" />
    <path d="M 25 -341 L 3 -262 L 24 -272 L 38 -318 Z" fill={C.lapel} stroke={ink} strokeWidth={4} strokeLinejoin="round" />
    {/* shade + details */}
    <path d="M 40 -300 L 50 -232 Q 45 -200 52 -162 L 34 -162 Q 40 -210 40 -300 Z" fill={C.blazerShade} />
    <line x1={0} y1={-262} x2={0} y2={-160} stroke={ink} strokeWidth={3} />
    <circle cx={-5} cy={-232} r={5} fill={C.gold} stroke={ink} strokeWidth={2.5} />
    <path d="M -46 -200 L -22 -200" stroke={C.lapel} strokeWidth={4} strokeLinecap="round" />
    <path d="M 22 -200 L 44 -200" stroke={C.lapel} strokeWidth={4} strokeLinecap="round" />
  </g>
);

export const Character: React.FC<{pose: Pose}> = ({pose}) => {
  const {
    x,
    y,
    scale = 1,
    lean = 0,
    lift = 0,
    squash = 1,
    headTilt = 0,
    headY = 0,
    armL,
    armR,
    legL = 2,
    legR = 2,
    kneeL = 0,
    kneeR = 0,
    expr,
    blink = false,
    breathe = 0,
  } = pose;
  const br = Math.sin(breathe * Math.PI * 2);
  const shadowScale = Math.max(0.4, 1 - lift / 300);
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx={0} cy={4} rx={86 * shadowScale} ry={13 * shadowScale} fill={ink} opacity={0.18} />
      <g transform={`translate(0 ${-lift}) rotate(${lean}) scale(${1 / Math.sqrt(squash)} ${squash})`}>
        <Leg side="L" swing={legL} knee={kneeL} />
        <Leg side="R" swing={legR} knee={kneeR} />
        <g transform={`translate(0 ${br * 1.2})`}>
          <Torso />
          {!armL.over && <Arm side="L" pose={armL} />}
          {!armR.over && <Arm side="R" pose={armR} />}
          <g transform={`translate(0 ${headY + br * 1.6}) rotate(${headTilt} 0 -350) translate(0 -350) scale(1.13) translate(0 350)`}>
            <Head expr={expr} blink={blink} />
          </g>
          {armL.over && <Arm side="L" pose={armL} />}
          {armR.over && <Arm side="R" pose={armR} />}
        </g>
      </g>
    </g>
  );
};

/** Blink every ~3.3 s with a small per-character offset. */
export const isBlink = (frame: number, offset = 0) => {
  const p = (frame + offset) % 100;
  return p < 4;
};
