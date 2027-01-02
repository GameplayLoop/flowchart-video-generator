import React from 'react';
import {
  AbsoluteFill,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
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
const FADE_START = INTRO_FRAMES - 18; // 5.9s
const END_CARD_FRAMES = 60; // Last 2s @ 30fps

const KenBurnsSlide: React.FC<{
  src: string;
  duration: number;
  reverse?: boolean;
  isFirst?: boolean;
}> = ({ src, duration, reverse = false, isFirst = false }) => {
  const frame = useCurrentFrame();
  const scale = interpolate(frame, [0, duration], reverse ? [1.14, 1.02] : [1.02, 1.14], {
    extrapolateRight: 'clamp',
  });
  const translateX = interpolate(frame, [0, duration], reverse ? [2, -2] : [-2, 2], {
    extrapolateRight: 'clamp',
  });
  const opacity = isFirst
    ? interpolate(frame, [duration - 15, duration], [1, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : interpolate(frame, [0, 15, duration - 15, duration], [0, 1, 1, 0], {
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
  const { fps, durationInFrames, height } = useVideoConfig();

  // Intro overlay dissolve (5.9s -> 6.5s)
  const overlayOpacity = interpolate(frame, [FADE_START, INTRO_FRAMES], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const blurPx = interpolate(frame, [FADE_START, INTRO_FRAMES], [7.5, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Green Brand End-Card crossfade over the last 2 seconds
  const endCardStart = Math.max(INTRO_FRAMES, durationInFrames - END_CARD_FRAMES);
  const endCardOpacity = interpolate(frame, [endCardStart, endCardStart + 20], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Matching card spring bounce driving @GameplayLoop via GPU translate3d
  const handlePop = spring({
    frame: Math.max(0, frame - endCardStart),
    fps,
    config: { damping: 10, stiffness: 140, mass: 0.7 },
  });
  const startBottom = 185;
  const centerBottom = height / 2 - 28;
  const translateY = interpolate(handlePop, [0, 1], [0, -(centerBottom - startBottom)]);
  const currentScale = interpolate(handlePop, [0, 1], [1, 1.5]);

  const shots = broll?.files?.length ? broll.files : [];
  const perShot = shots.length > 0 ? Math.floor(OUTRO_FRAMES / shots.length) : OUTRO_FRAMES;

  return (
    <AbsoluteFill style={{ backgroundColor: '#3FA35B' }}>
      {/* LAYER 1 (BEHIND): Crisp Full-Color Gameplay Video OR Multi-Screenshot Slideshow */}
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
              <KenBurnsSlide
                src={file}
                duration={perShot + 18}
                reverse={i % 2 === 1}
                isFirst={i === 0}
              />
            </Sequence>
          ))
        )}
      </Sequence>

      {/* LAYER 2 (ON TOP): 0s-6.5s Blurred Intro + Green Veil + Flowchart fades OUT to reveal Layer 1 */}
      <Sequence from={0} durationInFrames={INTRO_FRAMES}>
        <AbsoluteFill style={{ opacity: overlayOpacity }}>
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
                transform: 'scale(1.02) translateX(-2%)',
              }}
            />
          ) : null}

          {/* Brand Green (#3FA35B) at 56% opacity */}
          <AbsoluteFill
            style={{
              backgroundColor: 'rgba(63, 163, 91, 0.56)',
            }}
          />

          {/* Crisp Green-Palette Flowchart with Transparent Background */}
          <FlowchartVideo {...flowchartProps} transparentBackground />
        </AbsoluteFill>
      </Sequence>

      {/* Persistent bottom-only darkened vignette */}
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0) 72%, rgba(0, 0, 0, 0.55) 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Brand Green End-Card fade-in over the last 2 seconds */}
      <AbsoluteFill
        style={{
          backgroundColor: '#3FA35B',
          opacity: endCardOpacity,
          pointerEvents: 'none',
        }}
      />

      {/* Persistent @GameplayLoop Handle -> GPU-accelerated glide & bounce */}
      <div
        style={{
          position: 'absolute',
          bottom: startBottom,
          width: '100%',
          textAlign: 'center',
          fontSize: 48,
          fontWeight: 900,
          color: '#FFFFFF',
          letterSpacing: '-0.01em',
          textShadow: '4px 6px 0px #1E5B30',
          fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
          transform: `translate3d(0, ${translateY}px, 0) scale(${currentScale})`,
          transformOrigin: 'center center',
          willChange: 'transform',
          pointerEvents: 'none',
        }}
      >
        @GameplayLoop
      </div>
    </AbsoluteFill>
  );
};

