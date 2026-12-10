import React from 'react';
import { Composition, staticFile } from 'remotion';
import { loadFont } from '@remotion/fonts';
import { HouseOfWisdom, DURATION, FPS } from './HouseOfWisdom';

const fonts: [string, string, string][] = [
  ['Amiri', '400', 'amiri-arabic-400-normal'], ['Amiri', '400', 'amiri-latin-400-normal'],
  ['Amiri', '700', 'amiri-arabic-700-normal'],
  ['Cairo', '600', 'cairo-arabic-600-normal'], ['Cairo', '600', 'cairo-latin-600-normal'],
  ['Cairo', '800', 'cairo-arabic-800-normal'], ['Cairo', '800', 'cairo-latin-800-normal'],
];
for (const [family, weight, file] of fonts) {
  loadFont({ family, weight, url: staticFile(`fonts/${file}.woff2`), format: 'woff2' });
}

export const Root: React.FC = () => (
  <Composition id="HouseOfWisdom" component={HouseOfWisdom} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
);
