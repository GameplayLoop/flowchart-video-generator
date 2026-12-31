import React from 'react';
import { Composition } from 'remotion';
import { FlowchartVideo, FlowchartProps } from './FlowchartVideo';

const defaultProps: FlowchartProps = {
  title: 'Hades',
  subtitle: 'Core Gameplay Loop',
  steps: [
    { title: 'Action', description: 'Clear rooms with fast combos & dashes' },
    { title: 'Risk', description: 'Low healing; dying ends the run' },
    { title: 'Reward', description: 'Collect boons, obols & gems' },
    { title: 'Repeat', description: 'Upgrade & try another escape' },
  ],
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="FlowchartVideo"
      component={FlowchartVideo}
      durationInFrames={210}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={defaultProps}
    />
  );
};