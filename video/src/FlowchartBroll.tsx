import React from 'react';
import {
  AbsoluteFill,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import { FlowchartVideo, FlowchartProps } from './FlowchartVideo';

export interface BrollManifest {
  mode: 'video' | 'screenshots';
  intro?: string;
  outro?: string;
  files?: string[];
}

export interface FlowchartBrollProps extends FlowchartProps {
  broll?: BrollManifest;
}

const INTRO_FRAMES = 270; // 9s @ 30fps
const OUTRO_FRAMES = 600; // 20s @ 30fps

const KenBurnsSlide: React.FC<{ src: string; duration: number; reverse?: boolean }> = ({
  src,
  duration,
  reverse = false,
}) => {
  const frame = useCurrentFrame();
  const scale = interpolate(frame, [0, duration], reverse ? [1.14, 1.02] : [1.02, 1.14], {
    extrapolateRight: 'clamp',
  });
  const translateX = interpolate(frame, [0, duration], reverse ? [2, -2] : [-2, 2], {
    extrapolateRight: 'clamp',
  });
  const opacity = interpolate(frame, [0, 15, duration - 15, duration], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ opacity, overflow: 'hidden', backgroundColor: '#000' }}>
      <Img
        src={staticFile(src)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(${scale}) translateX(${translateX}%)`,
        }}
      />
    </AbsoluteFill>
  );
};

export const FlowchartBroll: React.FC<FlowchartBrollProps> = ({ broll, ...flowchartProps }) => {
  const frame = useCurrentFrame();

  // Smooth fade-out of the 9s flowchart overlay at the handoff
  const overlayOpacity = interpolate(frame, [INTRO_FRAMES - 18, INTRO_FRAMES], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const shots = broll?.files?.length ? broll.files : [];
  const perShot = shots.length > 0 ? Math.floor(OUTRO_FRAMES / shots.length) : OUTRO_FRAMES;

  return (
    <AbsoluteFill style={{ backgroundColor: '#050507' }}>
      {/* 0s-9s: Blurred / Darkened Background + Existing Flowchart */}
      <Sequence from={0} durationInFrames={INTRO_FRAMES}>
        {broll?.mode === 'video' && broll.intro ? (
          <OffthreadVideo
            src={staticFile(broll.intro)}
            muted
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : shots[0] ? (
          <Img
            src={staticFile(shots[0])}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              filter: 'blur(20px) brightness(0.45)',
              transform: 'scale(1.1)',
            }}
          />
        ) : null}

        <AbsoluteFill style={{ opacity: overlayOpacity }}>
          <FlowchartVideo {...flowchartProps} />
        </AbsoluteFill>
      </Sequence>

      {/* 9s-29s: 20s Gameplay Video OR Animated Multi-Screenshot Slideshow */}
      <Sequence from={INTRO_FRAMES} durationInFrames={OUTRO_FRAMES}>
        {broll?.mode === 'video' && broll.outro ? (
          <OffthreadVideo
            src={staticFile(broll.outro)}
            muted
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          shots.map((file, i) => (
            <Sequence
              key={file}
              from={i * perShot}
              durationInFrames={perShot + 18} // slight overlap for smooth crossfade
            >
              <KenBurnsSlide src={file} duration={perShot + 18} reverse={i % 2 === 1} />
            </Sequence>
          ))
        )}
      </Sequence>
    </AbsoluteFill>
  );
};
