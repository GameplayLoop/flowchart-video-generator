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
const CY = 980;
const R = 304;

const CARD_WIDTH = 356;
const CARD_HEIGHT = 196;
const HW = CARD_WIDTH / 2;
const HH = CARD_HEIGHT / 2;

const NODE_POSITIONS = [
  { x: CX, y: CY - R }, // North: 1. Action
  { x: CX + R, y: CY }, // East: 2. Risk
  { x: CX, y: CY + R }, // South: 3. Reward
  { x: CX - R, y: CY }, // West: 4. Repeat
];

const ARROW_R = 330;

// Matched symmetrically so 2->3 and 4->1 kiss the card edges just as closely as 1->2 and 3->4
const ARCS = [
  { startDeg: -64, endDeg: -26 }, // 1. Action -> 2. Risk
  { startDeg: 8, endDeg: 48 },    // 2. Risk -> 3. Reward
  { startDeg: 116, endDeg: 154 }, // 3. Reward -> 4. Repeat
  { startDeg: 188, endDeg: 228 }, // 4. Repeat -> 1. Action
];

const BRAND = {
  greenBase: '#3FA35B',
  greenBorder: '#1E5B30',
  greenShadow: 'rgba(30, 91, 48, 0.48)',
  greenText: '#1A4D2A',
  white: '#FFFFFF',
  cardShadow: '8px 10px 0px rgba(30, 91, 48, 0.48)',
  textShadow: '6px 9px 0px rgba(30, 91, 48, 0.52)',
  subtitleShadow: '4px 6px 0px rgba(30, 91, 48, 0.52)',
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

  const titleFontSize = title.length > 22 ? 72 : title.length > 14 ? 98 : 158;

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
          top: 175,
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
            letterSpacing: '-0.03em',
            lineHeight: 1.0,
            color: BRAND.white,
            textTransform: title.length > 18 ? 'uppercase' : 'none',
            textShadow: BRAND.textShadow,
          }}
        >
          {title}
        </div>
        <div
          style={{
            fontSize: 48,
            fontWeight: 800,
            color: BRAND.white,
            marginTop: 14,
            letterSpacing: '0.03em',
            textTransform: 'uppercase',
            textShadow: BRAND.subtitleShadow,
          }}
        >
          {subtitle}
        </div>
      </div>

      {/* Layer 1: Card Drop Shadows ONLY (behind arrows so shadows never overlap arrowheads) */}
      {safeSteps.map((_, i) => {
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
            key={`shadow-${i}`}
            style={{
              position: 'absolute',
              left: pos.x - HW,
              top: pos.y - HH,
              width: CARD_WIDTH,
              height: CARD_HEIGHT,
              borderRadius: 26,
              backgroundColor: 'transparent',
              boxShadow: BRAND.cardShadow,
              opacity,
              transform: `scale(${scale})`,
            }}
          />
        );
      })}

      {/* Layer 2: Arrows (above card shadows, below card faces) */}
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
              {/* Arrow drop shadow */}
              <g transform="translate(8, 10)">
                <path
                  d={d}
                  fill="none"
                  stroke={BRAND.greenShadow}
                  strokeWidth={42}
                  strokeLinecap="butt"
                />
                <polygon
                  points="58,0 -20,-48 -20,48"
                  fill={BRAND.greenShadow}
                  transform={`translate(${tip.x}, ${tip.y}) rotate(${angle})`}
                />
              </g>

              {/* Outer dark green border */}
              <path
                d={d}
                fill="none"
                stroke={BRAND.greenBorder}
                strokeWidth={42}
                strokeLinecap="butt"
              />
              <polygon
                points="58,0 -20,-48 -20,48"
                fill={BRAND.greenBorder}
                transform={`translate(${tip.x}, ${tip.y}) rotate(${angle})`}
              />

              {/* Seamless white inner shaft + arrowhead */}
              <path
                d={d}
                fill="none"
                stroke={BRAND.white}
                strokeWidth={30}
                strokeLinecap="butt"
              />
              <polygon
                points="46,0 -15,-38 -15,38"
                fill={BRAND.white}
                transform={`translate(${tip.x}, ${tip.y}) rotate(${angle})`}
              />
            </g>
          );
        })}
      </svg>

      {/* Layer 3: Crisp White Loop Card Faces (no boxShadow here so they don't cover arrows) */}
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
              borderRadius: 26,
              padding: '20px 24px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              opacity,
              transform: `scale(${scale})`,
            }}
          >
            <div
              style={{
                fontSize: 44,
                fontWeight: 900,
                color: BRAND.greenText,
                marginBottom: 8,
                lineHeight: 1.08,
              }}
            >
              {i + 1}. {step.title}
            </div>
            <div
              style={{
                fontSize: 26,
                fontWeight: 500,
                color: '#111827',
                lineHeight: 1.25,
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
          fontSize: 48,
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
