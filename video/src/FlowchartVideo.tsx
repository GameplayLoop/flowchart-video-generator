import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

export interface LoopStep {
  title: string;
  description: string;
}

export type FlowchartProps = {
  title: string;
  subtitle?: string;
  steps: LoopStep[];
};

const CARD_WIDTH = 440;
const CARD_MIN_HEIGHT = 176;

const NODE_POSITIONS = [
  { x: 540, y: 540 }, // North: Action
  { x: 820, y: 900 }, // East: Risk
  { x: 540, y: 1260 }, // South: Reward
  { x: 260, y: 900 }, // West: Repeat
];

// Clockwise quadratic Bezier curves connecting N -> E -> S -> W -> N
const ARROW_PATHS = [
  'M 760 540 Q 820 540 820 800',  // Action -> Risk
  'M 820 1000 Q 820 1260 760 1260', // Risk -> Reward
  'M 320 1260 Q 260 1260 260 1000', // Reward -> Repeat
  'M 260 800 Q 260 540 320 540',   // Repeat -> Action
];

// Rough path lengths for stroke-dash animation (overestimating slightly avoids clipping)
const ARROW_LENGTH = 360;

export const FlowchartVideo: React.FC<FlowchartProps> = ({
  title,
  subtitle = 'Core Gameplay Loop',
  steps,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const safeSteps =
    steps && steps.length >= 4
      ? steps.slice(0, 4)
      : [
          { title: 'Action', description: 'Clear rooms with fast combos & dashes' },
          { title: 'Risk', description: 'Low healing; dying ends the run' },
          { title: 'Reward', description: 'Collect boons, obols & gems' },
          { title: 'Repeat', description: 'Upgrade & try another escape' },
        ];

  return (
    <AbsoluteFill
      style={{
        background: 'linear-gradient(180deg, #0f172a 0%, #1e293b 100%)',
        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
        color: '#ffffff',
      }}
    >
      {/* Top Safe Zone: Title & Subtitle */}
      <div
        style={{
          position: 'absolute',
          top: 160,
          width: '100%',
          textAlign: 'center',
          padding: '0 60px',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            fontSize: 82,
            fontWeight: 800,
            letterSpacing: '-0.02em',
            lineHeight: 1.05,
            color: '#f8fafc',
          }}
        >
          {title}
        </div>
        <div
          style={{
            fontSize: 36,
            fontWeight: 500,
            color: '#94a3b8',
            marginTop: 14,
          }}
        >
          {subtitle}
        </div>
      </div>

      {/* Animated SVG Clockwise Arrows */}
      <svg
        width={1080}
        height={1920}
        viewBox="0 0 1080 1920"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          pointerEvents: 'none',
        }}
      >
        <defs>
          <marker
            id="arrowhead"
            markerWidth="10"
            markerHeight="10"
            refX="6"
            refY="5"
            orient="auto"
          >
            <polygon points="0 0, 10 5, 0 10" fill="#38bdf8" />
          </marker>
          <filter id="glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="6" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {ARROW_PATHS.map((d, i) => {
          const startFrame = i * 30;
          const endFrame = startFrame + 30;

          const progress = interpolate(frame, [startFrame, endFrame], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });

          const dashOffset = ARROW_LENGTH * (1 - progress);
          const showHead = progress > 0.05;

          return (
            <path
              key={i}
              d={d}
              fill="none"
              stroke="#38bdf8"
              strokeWidth={10}
              strokeLinecap="round"
              strokeDasharray={ARROW_LENGTH}
              strokeDashoffset={dashOffset}
              markerEnd={showHead ? 'url(#arrowhead)' : undefined}
              filter="url(#glow)"
              opacity={progress > 0 ? 1 : 0}
            />
          );
        })}
      </svg>

      {/* Four Uniform Widened Nodes */}
      {safeSteps.map((step, i) => {
        const pos = NODE_POSITIONS[i];

        // Gentle highlight pulse when the incoming arrow arrives
        const arriveFrame = i === 0 ? 0 : i * 30;
        const pulse = spring({
          frame: Math.max(0, frame - arriveFrame),
          fps,
          config: { damping: 12, stiffness: 120 },
        });
        const isActive = frame >= arriveFrame;
        const scale = isActive ? interpolate(pulse, [0, 1], [1.0, 1.04]) : 1;
        const shadowOpacity = isActive
          ? interpolate(pulse, [0, 1], [0.25, 0.55])
          : 0.2;

        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: pos.x - CARD_WIDTH / 2,
              top: pos.y - CARD_MIN_HEIGHT / 2,
              width: CARD_WIDTH,
              minHeight: CARD_MIN_HEIGHT,
              backgroundColor: 'rgba(15, 23, 42, 0.94)',
              border: '4px solid #38bdf8',
              borderRadius: 24,
              padding: '22px 26px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              boxShadow: `0 0 28px rgba(56, 189, 248, ${shadowOpacity})`,
              transform: `scale(${scale})`,
            }}
          >
            <div
              style={{
                fontSize: 40,
                fontWeight: 800,
                color: '#ffffff',
                marginBottom: 8,
                lineHeight: 1.15,
              }}
            >
              {step.title}
            </div>
            <div
              style={{
                fontSize: 26,
                fontWeight: 500,
                color: '#e2e8f0',
                lineHeight: 1.3,
              }}
            >
              {step.description}
            </div>
          </div>
        );
      })}

      {/* Bottom Safe Zone Watermark */}
      <div
        style={{
          position: 'absolute',
          bottom: 240,
          width: '100%',
          textAlign: 'center',
          fontSize: 30,
          fontWeight: 500,
          color: '#94a3b8',
          letterSpacing: '0.03em',
        }}
      >
        gameplayloop.com
      </div>
    </AbsoluteFill>
  );
};