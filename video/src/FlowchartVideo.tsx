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

// Brand tokens matching GL-VIDEO-1080x1920.png
const BRAND = {
  greenBase: '#3FA35B',
  greenDark: '#2B7540',
  greenBorder: '#2B7540',
  greenText: '#1E542D',
  white: '#FFFFFF',
  shadowOffset: '6px 8px 0px #2B7540',
  textShadow: '4px 5px 0px #2B7540',
};

const DEFAULT_STEPS: LoopStep[] = [
  { title: 'Action', description: 'Clear rooms with fast combos & dashes' },
  { title: 'Risk', description: 'Low healing; dying ends the run' },
  { title: 'Reward', description: 'Collect boons, obols & gems' },
  { title: 'Repeat', description: 'Upgrade & try another escape' },
];

// Diamond/circular card centers inside 1080x1920 safe zone
const CARD_POSITIONS = [
  { x: 540, y: 690 },  // 1. Action (top)
  { x: 830, y: 1020 }, // 2. Risk (right)
  { x: 540, y: 1350 }, // 3. Reward (bottom)
  { x: 250, y: 1020 }, // 4. Repeat (left)
];

// Smooth clockwise curved SVG arrows between card midpoints
const ARROWS = [
  // Top -> Right
  { d: 'M 710 700 Q 825 735 835 875', startFrame: 42 },
  // Right -> Bottom
  { d: 'M 835 1165 Q 825 1305 710 1340', startFrame: 78 },
  // Bottom -> Left
  { d: 'M 370 1340 Q 255 1305 245 1165', startFrame: 114 },
  // Left -> Top
  { d: 'M 245 875 Q 255 735 370 700', startFrame: 150 },
];

export const FlowchartVideo: React.FC<FlowchartProps> = ({
  title,
  subtitle = 'CORE GAMEPLAY LOOP',
  steps = DEFAULT_STEPS,
  transparentBackground = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Dynamic font size so short titles stay bold and long titles wrap cleanly onto 2 lines
  const titleFontSize = title.length > 22 ? 68 : title.length > 14 ? 80 : 104;

  const titleOpacity = interpolate(frame, [0, 14], [0, 1], {
    extrapolateRight: 'clamp',
  });
  const titleY = interpolate(frame, [0, 14], [-20, 0], {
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
          top: 230,
          left: 0,
          right: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          padding: '0 64px',
          opacity: titleOpacity,
          transform: `translateY(${titleY}px)`, textAlign: 'center', }} > <div style={{ color: BRAND.white, fontSize: titleFontSize, fontWeight: 900, lineHeight: 1.05, letterSpacing: '-0.02em', maxWidth: '92\%', textTransform: title.length > 18 ? 'uppercase' : 'none', textShadow: BRAND.textShadow, }} > {title} </div> <div style={{ color: BRAND.white, fontSize: 38, fontWeight: 800, letterSpacing: '0.06em', marginTop: 18, textTransform: 'uppercase', textShadow: '3px 4px 0px #2B7540', }} > {subtitle} </div> </div>  {/* Curved Clockwise Arrows Layer */} <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: 'absolute', top: 0, left: 0 }} > <defs> <marker id="arrowhead-white" markerWidth="10" markerHeight="10" refX="7" refY="5" orient="auto" > <path d="M 0 0 L 10 5 L 0 10 z" fill={BRAND.white} stroke={BRAND.greenBorder} strokeWidth="1.5" /> </marker> </defs>  {ARROWS.map((arrow, idx) => { const progress = interpolate( frame, [arrow.startFrame, arrow.startFrame + 22], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } );  if (progress <= 0) return null;  return ( <g key={idx} opacity={progress}> {/* Uniform tight dark green shadow path */} <path d={arrow.d} fill="none" stroke={BRAND.greenDark} strokeWidth={26} strokeLinecap="round" transform="translate(5, 7)" markerEnd="url(#arrowhead-white)" /> {/* Dark green outer border */} <path d={arrow.d} fill="none" stroke={BRAND.greenBorder} strokeWidth={28} strokeLinecap="round" /> {/* Crisp white inner arrow */} <path d={arrow.d} fill="none" stroke={BRAND.white} strokeWidth={18} strokeLinecap="round" markerEnd="url(#arrowhead-white)" /> </g> ); })} </svg>  {/* Four Loop Cards */} {steps.slice(0, 4).map((step, i) => { const startFrame = 18 + i * 36; const pop = spring({ frame: frame - startFrame, fps, config: { damping: 12, stiffness: 160, mass: 0.8 }, }); const opacity = interpolate(frame, [startFrame, startFrame + 10], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', });  const pos = CARD_POSITIONS[i];  return ( <div key={i} style={{ position: 'absolute', left: pos.x, top: pos.y, width: 340, minHeight: 195, transform: `translate(-50\%, -50\%) scale(${Math.max(0, pop)})`,
              opacity,
              backgroundColor: BRAND.white,
              border: `6px solid ${BRAND.greenBorder}`,
              borderRadius: 28,
              boxShadow: BRAND.shadowOffset,
              padding: '24px 22px',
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
                fontSize: 38,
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
                fontSize: 24,
                fontWeight: 600,
                lineHeight: 1.25,
              }}
            >
              {step.description}
            </div>
          </div>
        );
      })}

      {/* Bottom Handle — Lowered cleanly with uniform tight shadow */}
      <div
        style={{
          position: 'absolute',
          bottom: 185,
          left: 0,
          right: 0,
          textAlign: 'center',
          opacity: handleOpacity,
          color: BRAND.white,
          fontSize: 44,
          fontWeight: 900,
          letterSpacing: '-0.01em',
          textShadow: '3px 4px 0px #2B7540',
        }}
      >
        @GameplayLoop
      </div>
    </AbsoluteFill>
  );
};
