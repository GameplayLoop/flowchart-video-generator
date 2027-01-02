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

const INTRO_FRAMES = 195; // 6.5s @ 30fps
const OUTRO_FRAMES = 600; // 20s @ 30fps
const FADE_START = INTRO_FRAMES - 18; // 8.4s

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

  const overlayOpacity = interpolate(frame, [FADE_START, INTRO_FRAMES], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const blurPx = interpolate(frame, [FADE_START, INTRO_FRAMES], [10, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const shots = broll?.files?.length ? broll.files : [];
  const perShot = shots.length > 0 ? Math.floor(OUTRO_FRAMES / shots.length) : OUTRO_FRAMES;

  return (
    <AbsoluteFill style={{ backgroundColor: '#050507' }}>
      {/* 0s-9s: Blurred B-Roll + Brand Green Veil + Flowchart */}
      <Sequence from={0} durationInFrames={INTRO_FRAMES}>
        {broll?.mode === 'video' && broll.intro ? (
          <OffthreadVideo
            src={staticFile(broll.intro)}
            muted
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              filter: `blur(${blurPx}px)`,
              transform: 'scale(1.06)',
            }}
          />
        ) : shots[0] ? (
          <Img
            src={staticFile(shots[0])}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              filter: `blur(${blurPx}px) brightness(0.85)`,
              transform: 'scale(1.08)',
            }}
          />
        ) : null}

        {/* Brand Green (#3FA35B) at 56% opacity */}
        <AbsoluteFill
          style={{
            backgroundColor: 'rgba(63, 163, 91, 0.56)',
            opacity: overlayOpacity,
          }}
        />

        {/* Crisp Green-Palette Flowchart with Transparent Background */}
        <AbsoluteFill style={{ opacity: overlayOpacity }}>
          <FlowchartVideo {...flowchartProps} transparentBackground />
        </AbsoluteFill>
      </Sequence>

      {/* 9s-29s: 20s Crisp Full-Color Gameplay Video OR Animated Multi-Screenshot Slideshow */}
      <Sequence from={FADE_START} durationInFrames={OUTRO_FRAMES + 18}>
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
              durationInFrames={perShot + 18}
            >
              <KenBurnsSlide src={file} duration={perShot + 18} reverse={i % 2 === 1} />
            </Sequence>
          ))
        )}
      </Sequence>

      {/* Persistent bottom-only darkened vignette */}
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0) 72%, rgba(0, 0, 0, 0.55) 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Persistent @GameplayLoop Handle IN FRONT of the green transparency and vignette */}
      <div
        style={{
          position: 'absolute',
          bottom: 185,
          width: '100%',
          textAlign: 'center',
          fontSize: 48,
          fontWeight: 900,
          color: '#FFFFFF',
          letterSpacing: '-0.01em',
          textShadow: '4px 6px 0px #1E5B30',
          fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
          pointerEvents: 'none',
        }}
      >
        @GameplayLoop
      </div>
    </AbsoluteFill>
  );
};



