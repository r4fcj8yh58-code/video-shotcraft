import React from 'react';
import { Composition } from 'remotion';
import { HouseOfWisdom, DURATION, FPS } from './HouseOfWisdom';


export const Root: React.FC = () => (
  <Composition id="HouseOfWisdom" component={HouseOfWisdom} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
);
