import React from 'react';
import { Composition } from 'remotion';
import { FlowchartVideo, FlowchartProps } from './FlowchartVideo';

const defaultProps: FlowchartProps = {
  title: 'The Core Gameplay Loop',
  nodes: [
    { id: '1', label: 'Explore', sublabel: 'Find resources', x: 540, y: 460 },
    { id: '2', label: 'Craft', sublabel: 'Build better gear', x: 540, y: 840 },
    { id: '3', label: 'Battle', sublabel: 'Test your build', x: 540, y: 1220 },
    { id: '4', label: 'Repeat', sublabel: 'Higher stakes', x: 540, y: 1600 },
  ],
  edges: [
    { from: '1', to: '2' },
    { from: '2', to: '3' },
    { from: '3', to: '4' },
  ],
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="FlowchartVideo"
      component={FlowchartVideo}
      durationInFrames={180} // 6 seconds at 30fps
      fps={30}
      width={1080}
      height={1920}
      defaultProps={defaultProps}
    />
  );
};