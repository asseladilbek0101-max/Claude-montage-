import data from './timeline.json';
import {FPS} from './theme';

export type Word = {text: string; start: number; end: number; sentence: number};
export type Sentence = {start: number; end: number; first: number; last: number};

export const TL = data as unknown as {
  duration: number;
  words: Word[];
  sentences: Sentence[];
  chunks: number[][];
  voice?: string | null;
};

export const TAIL_SEC = 1.6;
export const TOTAL_FRAMES = Math.ceil((TL.duration + TAIL_SEC) * FPS);

export const f = (sec: number) => Math.round(sec * FPS);

export const sStart = (i: number) => f(TL.sentences[i].start);
export const sEnd = (i: number) => f(TL.sentences[i].end);

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

/** Frame at which the first word of sentence `si` starting with `prefix` begins. */
export const wordAt = (si: number, prefix: string, which: 'start' | 'end' = 'start') => {
  const s = TL.sentences[si];
  const p = norm(prefix);
  for (let i = s.first; i <= s.last; i++) {
    if (norm(TL.words[i].text).startsWith(p)) {
      return f(which === 'start' ? TL.words[i].start : TL.words[i].end);
    }
  }
  throw new Error(`word "${prefix}" not found in sentence ${si}`);
};

/** Scene boundaries: a scene starts a little before its first sentence. */
const LEAD = 0.18;
const bound = (si: number) => f(Math.max(TL.sentences[si - 1].end + 0.05, TL.sentences[si].start - LEAD));

export const SCENES = {
  hook: {from: 0, to: bound(2)},
  s1: {from: bound(2), to: bound(4)},
  s2: {from: bound(4), to: bound(6)},
  s3: {from: bound(6), to: bound(8)},
  s4: {from: bound(8), to: bound(10)},
  sum: {from: bound(10), to: bound(11)},
  cta: {from: bound(11), to: TOTAL_FRAMES},
};

export type SceneKey = keyof typeof SCENES;

/** Anchors (absolute frames) for every animated event; scenes and sound effects share them. */
export const A = {
  vs: 4,
  hookTurn: wordAt(0, 'әлде'),
  hookShow: sStart(1),
  s1Reveal: sStart(3) - 3,
  s1Type: wordAt(3, 'бір'),
  s1Pop: wordAt(3, 'сурет'),
  s1Joy: wordAt(3, 'дайын'),
  s2Reveal: sStart(5) - 3,
  s2Upload: wordAt(5, 'файлды'),
  s2Card: wordAt(5, 'негізгі'),
  s2Happy: wordAt(5, 'береді'),
  s3Reveal: sStart(7) - 3,
  s3Talk: wordAt(7, 'не'),
  s3Build: wordAt(7, 'жұмыс'),
  s3Click: wordAt(7, 'береді'),
  s4Reveal: wordAt(8, 'екеуінің') - 3,
  s4Stamp: wordAt(9, 'тегін'),
  sumRow1: wordAt(10, 'сурет'),
  sumRow2: wordAt(10, 'ұзын'),
  ctaSave: wordAt(11, 'сақтап'),
  ctaSend: wordAt(11, 'досыңа'),
};
