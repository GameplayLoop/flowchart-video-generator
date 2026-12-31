import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

export type NodeItem = {
  id: string;
  label: string;
  sublabel?: string;
  x: number;
  y: number;
};

export type EdgeItem = {
  from: string;
  to: string;
};

export type FlowchartProps = {
  title: string;
  nodes: NodeItem[];
  edges: EdgeItem[];
};

export const FlowchartVideo: React.FC<FlowchartProps> = ({ title, nodes, edges }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const framesPerStep = 28; // stagger delay between steps

  const titleOpacity = interpolate(frame, [0, 15], [0, 1], { extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill
      style={{
        background: 'linear-gradient(180deg, #0f172a 0%, #1e293b 100%)',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        color: '#f8fafc',
      }}
    >
      {/* Title */}
      <div
        style={{
          position: 'absolute',
          top: 120,
          width: '100%',
          textAlign: 'center',
          fontSize: 64,
          fontWeight: 800,
          padding: '0 60px',
          opacity: titleOpacity,
        }}
      >
        {title}
      </div>

      {/* Animated SVG Edges */}
      <svg
        width="1080"
        height="1920"
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        {edges.map((edge, idx) => {
          const from = nodeMap.get(edge.from);
          const to = nodeMap.get(edge.to);
          if (!from || !to) return null;

          const startFrame = 20 + idx * framesPerStep;
          const progress = interpolate(frame, [startFrame, startFrame + 18], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });

          const y1 = from.y + 75;
          const y2 = y1 + (to.y - 75 - y1) * progress;

          return (
            <line
              key={`${edge.from}-${edge.to}`}
              x1={from.x}
              y1={y1}
              x2={from.x + (to.x - from.x) * progress}
              y2={y2}
              stroke="#38bdf8"
              strokeWidth={8}
              strokeLinecap="round"
            />
          );
        })}
      </svg>

      {/* Animated Nodes */}
      {nodes.map((node, idx) => {
        const startFrame = 10 + idx * framesPerStep;
        const scale = spring({
          frame: frame - startFrame,
          fps,
          config: { damping: 14, stiffness: 120 },
        });
        const opacity = interpolate(frame, [startFrame, startFrame + 8], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });

        return (
          <div
            key={node.id}
            style={{
              position: 'absolute',
              left: node.x - 320,
              top: node.y - 75,
              width: 640,
              height: 150,
              borderRadius: 28,
              background: '#1e293b',
              border: '4px solid #38bdf8',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.35)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              transform: `scale(${Math.max(0, scale)})`,
              opacity,
            }}
          >
            <div style={{ fontSize: 40, fontWeight: 700 }}>{node.label}</div>
            {node.sublabel && (
              <div style={{ fontSize: 26, color: '#94a3b8', marginTop: 6 }}>
                {node.sublabel}
              </div>
            )}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};