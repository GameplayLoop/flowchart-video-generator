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

export interface FlowchartProps {
  title: string;
  subtitle?: string;
  steps?: LoopStep[];
  transparentBackground?: boolean;
}

const BRAND = {
  greenBase: '#3FA35B',
  greenDark: '#2B7540',
  greenBorder: '#1E5B30',
  greenText: '#1A4D2A',
  white: '#FFFFFF',
  cardShadow: '5px 7px 0px #1E5B30',
  textShadow: '4px 5px 0px rgba(26, 77, 42, 0.9)',
  subtitleShadow: '2px 3px 0px rgba(26, 77, 42, 0.9)',
};

const DEFAULT_STEPS: LoopStep[] = [
  { title: 'Action', description: 'Clear rooms with fast combos & dashes' },
  { title: 'Risk', description: 'Low healing; dying ends the run' },
  { title: 'Reward', description: 'Collect boons, obols & gems' },
  { title: 'Repeat', description: 'Upgrade & try another escape' },
];

// Tight circular/diamond layout matching the approved reference screenshot (1080x1920)
const CARD_POSITIONS = [
  { x: 540, y: 660 },  // 1. Action (Top)
  { x: 845, y: 990 },  // 2. Risk (Right)
  { x: 540, y: 1320 }, // 3. Reward (Bottom)
  { x: 235, y: 990 },  // 4. Repeat (Left)
];

// Clean clockwise circular-arc arrow paths connecting edge-to-edge
const ARROW_PATHS = [
  // 1. Action (right edge) -> 2. Risk (top edge)
  { d: 'M 716 655 A 210 210 0 0 1 855 838', startFrame: 42 },
  // 2. Risk (bottom edge) -> 3. Reward (right edge)
  { d: 'M 855 1142 A 210 210 0 0 1 716 1325', startFrame: 78 },
  // 3. Reward (left edge) -> 4. Repeat (bottom edge)
  { d: 'M 364 1325 A 210 210 0 0 1 225 1142', startFrame: 114 },
  // 4. Repeat (top edge) -> 1. Action (left edge)
  { d: 'M 225 838 A 210 210 0 0 1 364 655', startFrame: 150 },
];

export const FlowchartVideo: React.FC<FlowchartProps> = ({
  title,
  subtitle = 'CORE GAMEPLAY LOOP',
  steps = DEFAULT_STEPS,
  transparentBackground = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const titleFontSize = title.length > 22 ? 68 : title.length > 14 ? 86 : 124;

  const titleOpacity = interpolate(frame, [0, 14], [0, 1], {
    extrapolateRight: 'clamp',
  });
  const titleY = interpolate(frame, [0, 14], [-18, 0], {
    extrapolateRight: 'clamp',
  });

  const handleOpacity = interpolate(frame, [10, 26], [0, 1], {
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: transparentBackground ? 'transparent' : BRAND.greenBase,
        fontFamily:
          'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      {/* Top Safe-Zone Title & Subtitle */}
      <div
        style={{
          position: 'absolute',
          top: 195,
          left: 0,
          right: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          padding: '0 64px',
          opacity: titleOpacity,
          transform: `translateY(${titleY}px)`,
          textAlign: 'center',
        }}
      >
        <div
          style={{
            color: BRAND.white,
            fontSize: titleFontSize,
            fontWeight: 900,
            lineHeight: 1.02,
            letterSpacing: '-0.025em',
            maxWidth: '92%',
            textTransform: title.length > 18 ? 'uppercase' : 'none',
            textShadow: BRAND.textShadow,
          }}
        >
          {title}
        </div>
        <div
          style={{
            color: BRAND.white,
            fontSize: 42,
            fontWeight: 800,
            letterSpacing: '0.04em',
            marginTop: 14,
            textTransform: 'uppercase',
            textShadow: BRAND.subtitleShadow,
          }}
        >
          {subtitle}
        </div>
      </div>

      {/* Curved Clockwise Arrows Layer — markerUnits="userSpaceOnUse" fixes giant triangles */}
      <svg
        width={1080}
        height={1920}
        viewBox="0 0 1080 1920"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          filter: 'drop-shadow(5px 7px 0px #1E5B30)',
        }}
      >
        <defs>
          <marker
            id="arrow-head-border"
            markerUnits="userSpaceOnUse"
            markerWidth="58"
            markerHeight="58"
            refX="18"
            refY="29"
            orient="auto"
          >
            <polygon
              points="0,4 52,29 0,54"
              fill={BRAND.greenBorder}
            />
          </marker>
          <marker
            id="arrow-head-white"
            markerUnits="userSpaceOnUse"
            markerWidth="58"
            markerHeight="58"
            refX="18"
            refY="29"
            orient="auto"
          >
            <polygon
              points="7,12 42,29 7,46"
              fill={BRAND.white}
            />
          </marker>
        </defs>

        {ARROW_PATHS.map((arrow, idx) => {
          const progress = interpolate(
            frame,
            [arrow.startFrame, arrow.startFrame + 22],
            [0, 1],
            { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
          );

          if (progress <= 0) return null;

          return (
            <g key={idx} opacity={progress}>
              {/* Outer dark green stroke + border arrowhead */}
              <path
                d={arrow.d}
                fill="none"
                stroke={BRAND.greenBorder}
                strokeWidth={32}
                strokeLinecap="butt"
                markerEnd="url(#arrow-head-border)"
              />
              {/* Crisp white inner arrow + inner arrowhead */}
              <path
                d={arrow.d}
                fill="none"
                stroke={BRAND.white}
                strokeWidth={20}
                strokeLinecap="butt"
                markerEnd="url(#arrow-head-white)"
              />
            </g>
          );
        })}
      </svg>

      {/* Four Loop Cards */}
      {steps.slice(0, 4).map((step, i) => {
        const startFrame = 18 + i * 36;
        const pop = spring({
          frame: frame - startFrame,
          fps,
          config: { damping: 13, stiffness: 170, mass: 0.8 },
        });
        const opacity = interpolate(frame, [startFrame, startFrame + 10], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });

        const pos = CARD_POSITIONS[i];

        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: pos.x,
              top: pos.y,
              width: 344,
              minHeight: 204,
              transform: `translate(-50%, -50%) scale(${Math.max(0, pop)})`,
              opacity,
              backgroundColor: BRAND.white,
              border: `7px solid ${BRAND.greenBorder}`,
              borderRadius: 28,
              boxShadow: BRAND.cardShadow,
              padding: '22px 20px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              boxSizing: 'border-box',
            }}
          >
            <div
              style={{
                color: BRAND.greenText,
                fontSize: 42,
                fontWeight: 900,
                lineHeight: 1.1,
                marginBottom: 10,
              }}
            >
              {i + 1}. {step.title}
            </div>
            <div
              style={{
                color: '#111827',
                fontSize: 25,
                fontWeight: 600,
                lineHeight: 1.28,
              }}
            >
              {step.description}
            </div>
          </div>
        );
      })}

      {/* Bottom Handle */}
      <div
        style={{
          position: 'absolute',
          bottom: 180,
          left: 0,
          right: 0,
          textAlign: 'center',
          opacity: handleOpacity,
          color: BRAND.white,
          fontSize: 46,
          fontWeight: 900,
          letterSpacing: '-0.01em',
          textShadow: BRAND.subtitleShadow,
        }}
      >
        @GameplayLoop
      </div>
    </AbsoluteFill>
  );
};
