import React from 'react';
import {Composition} from 'remotion';
import {loadFonts} from './fonts';
import {Main} from './Main';
import {RigTest} from './RigTest';
import {FPS, H, W} from './theme';
import {TOTAL_FRAMES} from './timeline';

loadFonts();

export const Root: React.FC = () => (
  <>
    <Composition id="Main" component={Main} durationInFrames={TOTAL_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="RigTest" component={RigTest} durationInFrames={1} fps={FPS} width={W} height={H} />
  </>
);
