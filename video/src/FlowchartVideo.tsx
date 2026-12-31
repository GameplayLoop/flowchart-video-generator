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
const R = 305;

const CARD_WIDTH = 390;
const CARD_HEIGHT = 172;
const HW = CARD_WIDTH / 2;  // 195
const HH = CARD_HEIGHT / 2; // 86

// Four true-circle positions: North, East, South, West
const NODE_POSITIONS = [
  { x: CX, y: CY - R }, // Action (top)
  { x: CX + R, y: CY }, // Risk (right)
  { x: CX, y: CY + R }, // Reward (bottom)
  { x: CX - R, y: CY }, // Repeat (left)
];

// Clean gap before the arrowhead touches the next box border
const END_GAP = 32;

// Starting points (exact midpoint of outgoing edge) and ending points (just outside incoming edge midpoint)
const ARCS = [
  // Action (right-mid) -> Risk (top-mid)
  {
    start: { x: NODE_POSITIONS[0].x + HW, y: NODE_POSITIONS[0].y },
    end: { x: NODE_POSITIONS[1].x, y: NODE_POSITIONS[1].y - HH - END_GAP },
  },
  // Risk (bottom-mid) -> Reward (right-mid)
  {
    start: { x: NODE_POSITIONS[1].x, y: NODE_POSITIONS[1].y + HH },
    end: { x: NODE_POSITIONS[2].x + HW + END_GAP, y: NODE_POSITIONS[2].y },
  },
  // Reward (left-mid) -> Repeat (bottom-mid)
  {
    start: { x: NODE_POSITIONS[2].x - HW, y: NODE_POSITIONS[2].y },
    end: { x: NODE_POSITIONS[3].x, y: NODE_POSITIONS[3].y + HH + END_GAP },
  },
  // Repeat (top-mid) -> Action (left-mid)
  {
    start: { x: NODE_POSITIONS[3].x, y: NODE_POSITIONS[3].y - HH },
    end: { x: NODE_POSITIONS[0].x - HW - END_GAP, y: NODE_POSITIONS[0].y },
  },
];

// Compute a smooth circular arc centered near (CX, CY) by interpolating polar angle and radius
function getArcPoint(
  start: { x: number; y: number },
  end: { x: number; y: number },
  t: number
) {
  const a1 = Math.atan2(start.y - CY, start.x - CX);
  let a2 = Math.atan2(end.y - CY, end.x - CX);
  if (a2 < a1) a2 += Math.PI * 2; // Always sweep clockwise

  const r1 = Math.hypot(start.x - CX, start.y - CY);
  const r2 = Math.hypot(end.x - CX, end.y - CY);

  const angle = a1 + (a2 - a1) * t;
  const radius = r1 + (r2 - r1) * t;

  return {
    x: CX + radius * Math.cos(angle),
    y: CY + radius * Math.sin(angle),
  };
}

function buildArcPath(
  start: { x: number; y: number },
  end: { x: number; y: number },
  tEnd: number
): string {
  const steps = 32;
  const pts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const p = getArcPoint(start, end, (tEnd * i) / steps);
    pts.push(`${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`);
  }
  return pts.join(' ');
}

function getArcTangentDeg(
  start: { x: number; y: number },
  end: { x: number; y: number },
  t: number
): number {
  const eps = 0.01;
  const pPrev = getArcPoint(start, end, Math.max(0, t - eps));
  const pNext = getArcPoint(start, end, Math.min(1, t + eps));
  return (Math.atan2(pNext.y - pPrev.y, pNext.x - pPrev.x) * 180) / Math.PI;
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

      {/* True Circular SVG Arrows + Bold Moving Arrowheads */}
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

          const tip = getArcPoint(arc.start, arc.end, progress);
          const angle = getArcTangentDeg(arc.start, arc.end, progress);

          return (
            <g key={i} filter="url(#glow)">
              <path
                d={buildArcPath(arc.start, arc.end, progress)}
                fill="none"
                stroke="#38bdf8"
                strokeWidth={14}
                strokeLinecap="butt"
              />
              {/* Bold, flared triangle arrowhead matching the mockup */}
              <polygon
                points="28,0 -14,-22 -6,0 -14,22"
                fill="#38bdf8"
                transform={`translate(${tip.x}, ${tip.y}) rotate(${angle})`}
              />
            </g>
          );
        })}
      </svg>

      {/* Four Uniform Widened Nodes with Bounce-In */}
      {safeSteps.map((step, i) => {
        const pos = NODE_POSITIONS[i];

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
              left: pos.x - HW,
              top: pos.y - HH,
              width: CARD_WIDTH,
              height: CARD_HEIGHT,
              backgroundColor: 'rgba(15, 23, 42, 0.94)',
              border: '4px solid #38bdf8',
              borderRadius: 24,
              padding: '18px 22px',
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