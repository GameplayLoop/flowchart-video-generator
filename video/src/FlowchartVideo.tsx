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
const CARD_HEIGHT = 174;

const NODE_POSITIONS = [
  { x: CX, y: CY - RADIUS }, // North: Action (540, 620)
  { x: CX + RADIUS, y: CY }, // East: Risk (830, 910)
  { x: CX, y: CY + RADIUS }, // South: Reward (540, 1200)
  { x: CX - RADIUS, y: CY }, // West: Repeat (250, 910)
];

const HW = CARD_WIDTH / 2;  // 200
const HH = CARD_HEIGHT / 2; // 87
const END_GAP = 22;         // Clean gap before arrowhead meets next box

type Point = { x: number; y: number };
type BezierCurve = { p0: Point; p1: Point; p2: Point };

// Quadratic Bezier curves starting at the midpoint of each outgoing box edge
// and curving cleanly to just outside the midpoint of the next box's incoming edge.
const CURVES: BezierCurve[] = [
  // Action (right-mid) -> Risk (top-mid)
  {
    p0: { x: NODE_POSITIONS[0].x + HW, y: NODE_POSITIONS[0].y },
    p1: { x: NODE_POSITIONS[1].x, y: NODE_POSITIONS[0].y },
    p2: { x: NODE_POSITIONS[1].x, y: NODE_POSITIONS[1].y - HH - END_GAP },
  },
  // Risk (bottom-mid) -> Reward (right-mid)
  {
    p0: { x: NODE_POSITIONS[1].x, y: NODE_POSITIONS[1].y + HH },
    p1: { x: NODE_POSITIONS[1].x, y: NODE_POSITIONS[2].y },
    p2: { x: NODE_POSITIONS[2].x + HW + END_GAP, y: NODE_POSITIONS[2].y },
  },
  // Reward (left-mid) -> Repeat (bottom-mid)
  {
    p0: { x: NODE_POSITIONS[2].x - HW, y: NODE_POSITIONS[2].y },
    p1: { x: NODE_POSITIONS[3].x, y: NODE_POSITIONS[2].y },
    p2: { x: NODE_POSITIONS[3].x, y: NODE_POSITIONS[3].y + HH + END_GAP },
  },
  // Repeat (top-mid) -> Action (left-mid)
  {
    p0: { x: NODE_POSITIONS[3].x, y: NODE_POSITIONS[3].y - HH },
    p1: { x: NODE_POSITIONS[3].x, y: NODE_POSITIONS[0].y },
    p2: { x: NODE_POSITIONS[0].x - HW - END_GAP, y: NODE_POSITIONS[0].y },
  },
];

function evalQuad(c: BezierCurve, t: number): Point {
  const mt = 1 - t;
  return {
    x: mt * mt * c.p0.x + 2 * mt * t * c.p1.x + t * t * c.p2.x,
    y: mt * mt * c.p0.y + 2 * mt * t * c.p1.y + t * t * c.p2.y,
  };
}

function evalQuadAngleDeg(c: BezierCurve, t: number): number {
  const mt = 1 - t;
  const dx = 2 * mt * (c.p1.x - c.p0.x) + 2 * t * (c.p2.x - c.p1.x);
  const dy = 2 * mt * (c.p1.y - c.p0.y) + 2 * t * (c.p2.y - c.p1.y);
  return (Math.atan2(dy, dx) * 180) / Math.PI;
}

function partialQuadPath(c: BezierCurve, tEnd: number): string {
  const segments = 24;
  const pts: string[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = (tEnd * i) / segments;
    const p = evalQuad(c, t);
    pts.push(`${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`);
  }
  return pts.join(' ');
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

      {/* Animated SVG Arrows originating from box edge midpoints */}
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

        {CURVES.map((curve, i) => {
          const startFrame = i * 30;
          const endFrame = startFrame + 30;

          const progress = interpolate(frame, [startFrame, endFrame], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });

          if (progress <= 0.01) return null;

          const tip = evalQuad(curve, progress);
          const angle = evalQuadAngleDeg(curve, progress);

          return (
            <g key={i} filter="url(#glow)">
              <path
                d={partialQuadPath(curve, progress)}
                fill="none"
                stroke="#38bdf8"
                strokeWidth={10}
                strokeLinecap="round"
              />
              <polygon
                points="14,0 -12,-11 -12,11"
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