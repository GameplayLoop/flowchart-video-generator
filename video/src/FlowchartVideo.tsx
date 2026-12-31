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

const CX = 540;
const CY = 910;
const RADIUS = 290;

const CARD_WIDTH = 400;
const CARD_MIN_HEIGHT = 170;

// True circle positions: North, East, South, West
const NODE_POSITIONS = [
  { x: CX, y: CY - RADIUS }, // Action (top)
  { x: CX + RADIUS, y: CY }, // Risk (right)
  { x: CX, y: CY + RADIUS }, // Reward (bottom)
  { x: CX - RADIUS, y: CY }, // Repeat (left)
];

// Clockwise arc angle ranges in degrees (0° = East, 90° = South, 180° = West, -90°/270° = North)
// Gaps leave clean breathing room outside each box border so arrowheads never overlap.
const ARCS = [
  { startDeg: -60, endDeg: -26 },  // Action -> Risk
  { startDeg: 26, endDeg: 60 },    // Risk -> Reward
  { startDeg: 120, endDeg: 154 },  // Reward -> Repeat
  { startDeg: 206, endDeg: 240 },  // Repeat -> Action
];

function polarToCartesian(deg: number) {
  const rad = (deg * Math.PI) / 180;
  return {
    x: CX + RADIUS * Math.cos(rad),
    y: CY + RADIUS * Math.sin(rad),
  };
}

function describeArc(startDeg: number, endDeg: number) {
  const start = polarToCartesian(startDeg);
  const end = polarToCartesian(endDeg);
  const largeArcFlag = endDeg - startDeg <= 180 ? '0' : '1';
  return `M ${start.x} ${start.y} A ${RADIUS} ${RADIUS} 0 ${largeArcFlag} 1 ${end.x} ${end.y}`;
}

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
      {/* Top Safe Zone: Game Title & Subtitle */}
      <div
        style={{
          position: 'absolute',
          top: 170,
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

      {/* Animated Circular SVG Arrows + Moving Arrowheads */}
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
          <filter id="glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="5" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {ARCS.map((arc, i) => {
          const startFrame = i * 30;
          const endFrame = startFrame + 30;

          const progress = interpolate(frame, [startFrame, endFrame], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });

          if (progress <= 0.01) return null;

          const currentDeg =
            arc.startDeg + (arc.endDeg - arc.startDeg) * progress;
          const tip = polarToCartesian(currentDeg);
          // Tangent direction moving clockwise along the circle
          const headAngleDeg = currentDeg + 90;

          return (
            <g key={i} filter="url(#glow)">
              <path
                d={describeArc(arc.startDeg, currentDeg)}
                fill="none"
                stroke="#38bdf8"
                strokeWidth={10}
                strokeLinecap="round"
              />
              {/* Arrowhead rides the exact tip of the drawing line */}
              <polygon
                points="14,0 -12,-11 -12,11"
                fill="#38bdf8"
                transform={`translate(${tip.x}, ${tip.y}) rotate(${headAngleDeg})`}
              />
            </g>
          );
        })}
      </svg>

      {/* Four Uniform Widened Nodes with Bounce-In */}
      {safeSteps.map((step, i) => {
        const pos = NODE_POSITIONS[i];

        // Action bounces in immediately; Risk/Reward/Repeat bounce in as each arrow arrives
        const appearFrame = i === 0 ? 0 : i * 30 - 2;
        const bounce = spring({
          frame: Math.max(0, frame - appearFrame),
          fps,
          config: { damping: 10, stiffness: 140, mass: 0.7 },
        });

        const opacity = frame >= appearFrame ? Math.min(1, bounce * 1.4) : 0;
        const scale = frame >= appearFrame ? bounce : 0;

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
              padding: '22px 24px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              boxShadow: '0 0 28px rgba(56, 189, 248, 0.35)',
              opacity,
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
                fontSize: 25,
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