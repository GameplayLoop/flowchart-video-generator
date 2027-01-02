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
  steps?: LoopStep[];
  transparentBackground?: boolean;
};

const CX = 540;
const CY = 910;
const R = 305;

const CARD_WIDTH = 390;
const CARD_HEIGHT = 172;
const HW = CARD_WIDTH / 2;  // 195
const HH = CARD_HEIGHT / 2; // 86

// Four card centers sitting symmetrically on the exact circle (radius = R)
const NODE_POSITIONS = [
  { x: CX, y: CY - R }, // North: Action
  { x: CX + R, y: CY }, // East: Risk
  { x: CX, y: CY + R }, // South: Reward
  { x: CX - R, y: CY }, // West: Repeat
];

// True circular arc radius passing cleanly through the outer edge midpoints
const ARROW_R = 335;

// Clockwise angle ranges in degrees (0° = East, 90° = South, 180° = West, -90° = North)
const ARCS = [
  { startDeg: -56, endDeg: -22 }, // Action -> Risk
  { startDeg: 14, endDeg: 47 },   // Risk -> Reward
  { startDeg: 124, endDeg: 158 }, // Reward -> Repeat
  { startDeg: 194, endDeg: 227 }, // Repeat -> Action
];

const BRAND = {
  greenBase: '#3FA35B',
  greenBorder: '#1E5B30',
  greenText: '#1A4D2A',
  white: '#FFFFFF',
  cardShadow: '5px 7px 0px #1E5B30',
  textShadow: '4px 5px 0px rgba(26, 77, 42, 0.9)',
  subtitleShadow: '2px 3px 0px rgba(26, 77, 42, 0.9)',
};

function polarPoint(deg: number) {
  const rad = (deg * Math.PI) / 180;
  return {
    x: CX + ARROW_R * Math.cos(rad),
    y: CY + ARROW_R * Math.sin(rad),
  };
}

function buildTrueArcPath(startDeg: number, endDeg: number): string {
  const start = polarPoint(startDeg);
  const end = polarPoint(endDeg);
  const largeArc = endDeg - startDeg <= 180 ? '0' : '1';
  return `M ${start.x.toFixed(1)} ${start.y.toFixed(1)} A ${ARROW_R} ${ARROW_R} 0 ${largeArc} 1 ${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
}

export const FlowchartVideo: React.FC<FlowchartProps> = ({
  title,
  subtitle = 'CORE GAMEPLAY LOOP',
  steps,
  transparentBackground = false,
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

  const titleFontSize = title.length > 22 ? 68 : title.length > 14 ? 86 : 112;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: transparentBackground ? 'transparent' : BRAND.greenBase,
        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
        color: BRAND.white,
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
            fontSize: titleFontSize,
            fontWeight: 900,
            letterSpacing: '-0.025em',
            lineHeight: 1.04,
            color: BRAND.white,
            textTransform: title.length > 18 ? 'uppercase' : 'none',
            textShadow: BRAND.textShadow,
          }}
        >
          {title}
        </div>
        <div
          style={{
            fontSize: 38,
            fontWeight: 800,
            color: BRAND.white,
            marginTop: 14,
            letterSpacing: '0.05em',
            textTransform: 'uppercase',
            textShadow: BRAND.subtitleShadow,
          }}
        >
          {subtitle}
        </div>
      </div>

      {/* Original True Constant-Radius Circular SVG Arrows + Moving Arrowheads (Re-skinned) */}
      <svg
        width={1080}
        height={1920}
        viewBox="0 0 1080 1920"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          pointerEvents: 'none',
          filter: 'drop-shadow(5px 7px 0px #1E5B30)',
        }}
      >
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
          const tip = polarPoint(currentDeg);
          const angle = currentDeg + 90;
          const d = buildTrueArcPath(arc.startDeg, currentDeg);

          return (
            <g key={i}>
              {/* Outer dark green border shaft */}
              <path
                d={d}
                fill="none"
                stroke={BRAND.greenBorder}
                strokeWidth={24}
                strokeLinecap="butt"
              />
              {/* Crisp white inner shaft */}
              <path
                d={d}
                fill="none"
                stroke={BRAND.white}
                strokeWidth={14}
                strokeLinecap="butt"
              />
              {/* Moving flared triangle arrowhead riding the exact circle tangent */}
              <polygon
                points="28,0 -14,-22 -6,0 -14,22"
                fill={BRAND.white}
                stroke={BRAND.greenBorder}
                strokeWidth={5}
                strokeLinejoin="round"
                transform={`translate(${tip.x}, ${tip.y}) rotate(${angle})`}
              />
            </g>
          );
        })}
      </svg>

      {/* Four Uniform Widened Nodes with Original Bounce-In (Re-skinned) */}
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
              backgroundColor: BRAND.white,
              border: `6px solid ${BRAND.greenBorder}`,
              borderRadius: 24,
              padding: '18px 22px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              boxShadow: BRAND.cardShadow,
              opacity,
              transform: `scale(${scale})`,
            }}
          >
            <div
              style={{
                fontSize: 40,
                fontWeight: 900,
                color: BRAND.greenText,
                marginBottom: 8,
                lineHeight: 1.12,
              }}
            >
              {i + 1}. {step.title}
            </div>
            <div
              style={{
                fontSize: 25,
                fontWeight: 600,
                color: '#111827',
                lineHeight: 1.28,
              }}
            >
              {step.description}
            </div>
          </div>
        );
      })}

      {/* Bottom Safe Zone Handle */}
      <div
        style={{
          position: 'absolute',
          bottom: 185,
          width: '100%',
          textAlign: 'center',
          fontSize: 44,
          fontWeight: 900,
          color: BRAND.white,
          letterSpacing: '-0.01em',
          textShadow: BRAND.subtitleShadow,
        }}
      >
        @GameplayLoop
      </div>
    </AbsoluteFill>
  );
};
