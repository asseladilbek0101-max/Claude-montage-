import React from 'react';
import {C, FONT, FPS, H} from '../theme';
import {TL} from '../timeline';
import {spr} from '../anim';
import {SUB_BOTTOM} from '../layout';

/** One line of 2–3 words; the word being spoken is yellow. Bottom edge sits at SUB_BOTTOM. */
export const Subtitles: React.FC<{frame: number}> = ({frame}) => {
  const t = frame / FPS;
  const {words, chunks} = TL;
  let idx = -1;
  for (let i = 0; i < chunks.length; i++) {
    const first = words[chunks[i][0]];
    const last = words[chunks[i][chunks[i].length - 1]];
    const nextStart = i + 1 < chunks.length ? words[chunks[i + 1][0]].start : Infinity;
    const end = Math.min(nextStart - 0.02, last.end + 0.45);
    if (t >= first.start - 0.06 && t < end) {
      idx = i;
      break;
    }
  }
  if (idx < 0) return null;
  const chunk = chunks[idx];
  const startF = Math.round((words[chunk[0]].start - 0.06) * FPS);
  const s = 0.82 + 0.18 * spr(frame, startF, 11, 300);
  const text = chunk.map((i) => words[i].text).join(' ');
  const fontSize = Math.min(76, Math.floor(920 / (text.length * 0.6)));
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: H - SUB_BOTTOM,
        height: fontSize * 1.3,
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          fontFamily: FONT,
          fontWeight: 900,
          fontSize,
          lineHeight: 1.2,
          whiteSpace: 'nowrap',
          transform: `scale(${s})`,
          transformOrigin: '50% 100%',
          letterSpacing: 0.5,
        }}
      >
        {chunk.map((wi, k) => {
          const w = words[wi];
          const next = k + 1 < chunk.length ? words[chunk[k + 1]].start : w.end + 0.45;
          const active = t >= w.start - 0.03 && t < next;
          return (
            <span
              key={wi}
              style={{
                display: 'inline-block',
                marginRight: k + 1 < chunk.length ? fontSize * 0.4 : 0,
                color: active ? C.subActive : C.white,
                WebkitTextStroke: `${Math.round(fontSize * 0.17)}px ${C.ink}`,
                paintOrder: 'stroke fill',
                textShadow: `0 ${Math.round(fontSize * 0.09)}px 0 ${C.ink}`,
                transform: active ? 'scale(1.08) translateY(-2px)' : 'none',
              }}
            >
              {w.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};
