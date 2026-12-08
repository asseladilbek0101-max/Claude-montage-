import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {C, FPS, H, W} from './theme';
import {A, SCENES, TL, TOTAL_FRAMES, f as sec} from './timeline';
import {shake} from './anim';
import {ComicDefs, Halftone, SpeedLines} from './components/Comic';
import {Subtitles} from './components/Subtitles';
import {Hook} from './scenes/Hook';
import {Scene1} from './scenes/Scene1';
import {Scene2} from './scenes/Scene2';
import {Scene3} from './scenes/Scene3';
import {Scene4} from './scenes/Scene4';
import {Summary} from './scenes/Summary';
import {Cta} from './scenes/Cta';

const inScene = (frame: number, k: keyof typeof SCENES) => frame >= SCENES[k].from && frame < SCENES[k].to;

/** Sound effects, all tied to the same anchors as the animation. */
const SFX: {at: number; name: string; vol: number}[] = [
  {at: A.vs, name: 'boom', vol: 0.75},
  {at: A.hookTurn, name: 'whoosh_short', vol: 0.45},
  ...(['s1', 's2', 's3', 's4', 'sum', 'cta'] as const).map((k) => ({at: SCENES[k].from, name: 'whoosh', vol: 0.55})),
  // scene 1
  {at: SCENES.s1.from + 4, name: 'ticktock', vol: 0.35},
  {at: SCENES.s1.from + 10, name: 'pageflip', vol: 0.45},
  {at: SCENES.s1.from + 12, name: 'pop', vol: 0.4},
  {at: A.s1Reveal, name: 'whoosh_short', vol: 0.5},
  {at: A.s1Type, name: 'typing', vol: 0.4},
  {at: A.s1Pop, name: 'pop', vol: 0.75},
  {at: A.s1Pop + 4, name: 'sparkle', vol: 0.35},
  {at: A.s1Joy, name: 'boing', vol: 0.45},
  // scene 2
  {at: A.s2Reveal, name: 'whoosh_short', vol: 0.5},
  {at: A.s2Upload, name: 'whoosh_short', vol: 0.55},
  {at: A.s2Upload + 13, name: 'pop', vol: 0.5},
  {at: A.s2Card, name: 'pop', vol: 0.6},
  {at: A.s2Card + 8, name: 'ding', vol: 0.3},
  {at: A.s2Card + 14, name: 'ding', vol: 0.25},
  {at: A.s2Card + 20, name: 'ding', vol: 0.25},
  {at: A.s2Happy, name: 'sparkle', vol: 0.35},
  // scene 3
  {at: SCENES.s3.from + 6, name: 'buzz', vol: 0.35},
  {at: A.s3Reveal, name: 'whoosh_short', vol: 0.5},
  {at: A.s3Talk, name: 'pop', vol: 0.4},
  ...[0, 5, 10, 15].map((k) => ({at: A.s3Build + k, name: 'pop', vol: 0.35})),
  {at: A.s3Click, name: 'click', vol: 0.6},
  {at: A.s3Click + 2, name: 'confetti', vol: 0.55},
  // scene 4
  {at: A.s4Reveal, name: 'whoosh_short', vol: 0.5},
  {at: A.s4Reveal + 2, name: 'pop', vol: 0.45},
  {at: A.s4Reveal + 6, name: 'pop', vol: 0.45},
  {at: A.s4Stamp, name: 'stamp', vol: 0.7},
  {at: A.s4Stamp + 5, name: 'stamp', vol: 0.7},
  // summary & CTA
  {at: A.sumRow1, name: 'pop', vol: 0.55},
  {at: A.sumRow2, name: 'pop', vol: 0.55},
  {at: A.ctaSave, name: 'pop', vol: 0.5},
  {at: A.ctaSend, name: 'pop', vol: 0.5},
  {at: A.ctaSave + 8, name: 'click', vol: 0.6},
  {at: A.ctaSend + 8, name: 'click', vol: 0.6},
  {at: A.ctaSend + 10, name: 'confetti', vol: 0.6},
];

/** Music ducks under the voice and fades out at the end. */
const musicVolume = (frame: number) => {
  const t = frame / FPS;
  let speaking = 0;
  for (const s of TL.sentences) {
    const a = s.start - 0.12;
    const b = s.end + 0.15;
    const v = t < a ? 1 - (a - t) / 0.25 : t > b ? 1 - (t - b) / 0.35 : 1;
    speaking = Math.max(speaking, Math.max(0, Math.min(1, v)));
  }
  const base = 0.34 - 0.21 * speaking;
  const fadeOut = Math.min(1, Math.max(0, (TOTAL_FRAMES - frame) / (FPS * 1.2)));
  return base * fadeOut;
};

export const Main: React.FC = () => {
  const frame = useCurrentFrame();
  const shakes = [
    shake(frame, A.vs, 18, 14),
    shake(frame, A.s1Pop, 8),
    shake(frame, SCENES.s3.from + 6, 7, 18),
    shake(frame, A.s4Stamp, 10),
    shake(frame, A.s4Stamp + 5, 10),
    shake(frame, A.s3Click + 2, 6),
  ];
  const sx = shakes.reduce((a, s) => a + s.x, 0);
  const sy = shakes.reduce((a, s) => a + s.y, 0);
  const cuts = (['s1', 's2', 's3', 's4', 'sum', 'cta'] as const).map((k) => SCENES[k].from);
  return (
    <AbsoluteFill style={{background: C.orange}}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute', inset: 0}}>
        <ComicDefs />
        {/* page background behind the panels */}
        <rect x={0} y={0} width={W} height={H} fill={C.orange} />
        <Halftone x={0} y={0} w={W} h={H} id="ht-warm" fade="up" />
        <g transform={`translate(${sx} ${sy})`}>
          {inScene(frame, 'hook') && <Hook frame={frame} />}
          {inScene(frame, 's1') && <Scene1 frame={frame} />}
          {inScene(frame, 's2') && <Scene2 frame={frame} />}
          {inScene(frame, 's3') && <Scene3 frame={frame} />}
          {inScene(frame, 's4') && <Scene4 frame={frame} />}
          {inScene(frame, 'sum') && <Summary frame={frame} />}
          {inScene(frame, 'cta') && <Cta frame={frame} />}
        </g>
        {cuts.map((c) => (
          <SpeedLines key={c} frame={frame} at={c} w={W} h={H} />
        ))}
      </svg>
      <Subtitles frame={frame} />
      {TL.voice && <Audio src={staticFile(TL.voice)} volume={1} />}
      <Audio src={staticFile('audio/music.wav')} volume={(fr) => musicVolume(fr)} />
      {SFX.filter((s) => s.at >= 0 && s.at < TOTAL_FRAMES).map((s, i) => (
        <Sequence key={i} from={s.at} durationInFrames={Math.min(sec(3), TOTAL_FRAMES - s.at)} layout="none">
          <Audio src={staticFile(`audio/sfx/${s.name}.wav`)} volume={s.vol} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
