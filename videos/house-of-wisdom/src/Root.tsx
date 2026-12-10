import React from 'react';
import { Composition, continueRender, delayRender } from 'remotion';
import { HouseOfWisdom, DURATION, FPS } from './HouseOfWisdom';

const handle = typeof document !== 'undefined' ? delayRender('fonts') : null;
if (typeof document !== 'undefined') {
  Promise.race([Promise.allSettled([
    document.fonts.load('700 100px Amiri', 'بيت الحكمة'),
    document.fonts.load('400 100px Amiri', 'بيت الحكمة Algorithm'),
    document.fonts.load('800 100px Cairo', 'الحكمة'),
    document.fonts.load('600 100px Cairo', 'الحكمة'),
  ]), new Promise((r) => setTimeout(r, 8000))]).then(() => document.fonts.ready).finally(() => handle !== null && continueRender(handle));
}

export const Root: React.FC = () => (
  <Composition id="HouseOfWisdom" component={HouseOfWisdom} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
);
