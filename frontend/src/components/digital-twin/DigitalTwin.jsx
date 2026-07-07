import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// Mock initial state based on SSOT schema
const MOCK_GRAPH = {
  nodes: [
    { id: 1, x: 0.2, y: 0.8, type: 'delivery', is_physical: false },
    { id: 2, x: 0.5, y: 0.8, type: 'intersection', is_physical: false },
    { id: 3, x: 0.8, y: 0.8, type: 'delivery', is_physical: false },
    { id: 4, x: 0.2, y: 0.5, type: 'intersection', is_physical: false },
    { id: 5, x: 0.5, y: 0.5, type: 'intersection', is_physical: true, traffic_light_id: 'LED-1' },
    { id: 6, x: 0.8, y: 0.5, type: 'intersection', is_physical: false },
    { id: 7, x: 0.2, y: 0.2, type: 'delivery', is_physical: false },
    { id: 8, x: 0.5, y: 0.2, type: 'intersection', is_physical: false },
    { id: 9, x: 0.8, y: 0.2, type: 'hospital', is_physical: false },
  ],
  edges: [
    { source: 2, target: 5, is_physical_incoming: true, queue_length: 0, congestion_level: 'low', has_presence: false },
    { source: 4, target: 5, is_physical_incoming: true, queue_length: 0, congestion_level: 'low', has_presence: false },
    { source: 8, target: 5, is_physical_incoming: true, queue_length: 0, congestion_level: 'low', has_presence: false },
    { source: 6, target: 5, is_physical_incoming: true, queue_length: 0, congestion_level: 'low', has_presence: false },
    { source: 5, target: 2 }, { source: 5, target: 4 }, { source: 5, target: 8 }, { source: 5, target: 6 },
    { source: 1, target: 2 }, { source: 2, target: 1 }, { source: 2, target: 3 }, { source: 3, target: 2 },
    { source: 1, target: 4 }, { source: 4, target: 1 }, { source: 4, target: 7 }, { source: 7, target: 4 },
    { source: 7, target: 8 }, { source: 8, target: 7 }, { source: 8, target: 9 }, { source: 9, target: 8 },
    { source: 3, target: 6 }, { source: 6, target: 3 }, { source: 6, target: 9 }, { source: 9, target: 6 },
  ]
};

const getCongestionColor = (level) => {
  switch(level) {
    case 'high': return '#e94560'; // Thonik Red
    case 'medium': return '#f59e0b'; // Yellow
    case 'low': return '#3b82f6'; // Blue
    default: return '#1a1a1a'; // Black
  }
};

const DigitalTwin = ({ ssotState, onNodeClick }) => {
  const [graph, setGraph] = useState(MOCK_GRAPH);

  useEffect(() => {
    if (ssotState && ssotState.graph) {
      setGraph(prev => {
        // Preserve the abstract 3x3 layout of nodes.
        // Only merge the telemetry fields from the backend into the mock edges.
        const updatedEdges = MOCK_GRAPH.edges.map(mockEdge => {
          const backendEdge = ssotState.graph.edges.find(e => e.source === mockEdge.source && e.target === mockEdge.target);
          if (backendEdge) {
             return { 
               ...mockEdge, 
               queue_length: backendEdge.queue_length ?? mockEdge.queue_length,
               congestion_level: backendEdge.congestion_level ?? mockEdge.congestion_level,
               has_presence: backendEdge.has_presence ?? mockEdge.has_presence
             };
          }
          return mockEdge;
        });

        return {
          nodes: MOCK_GRAPH.nodes,
          edges: updatedEdges
        };
      });
    }
  }, [ssotState]);

  const mapCoord = (val) => val * 1000;

  return (
    <div className="w-full h-full bg-thonik-white rounded-none overflow-hidden relative border-8 border-thonik-black flex flex-col font-display">
      
      {/* Top Banner */}
      <div className="border-b-8 border-thonik-black bg-thonik-white p-4 flex justify-between items-center z-10">
        <h2 className="text-3xl font-bold uppercase tracking-tighter text-thonik-black">SSOT DIGITAL TWIN</h2>
        <div className="flex gap-4">
          <div className={`px-4 py-1 border-4 border-thonik-black uppercase font-bold ${ssotState?.mqtt?.broker_connected ? 'bg-green-400 text-thonik-black' : 'bg-thonik-accent text-thonik-white'}`}>
            MQTT: {ssotState?.mqtt?.broker_connected ? 'ONLINE' : 'OFFLINE'}
          </div>
          <div className="px-4 py-1 border-4 border-thonik-black bg-purple-500 text-white uppercase font-bold">
            NODE 5: LIVE
          </div>
        </div>
      </div>

      <div className="flex-1 relative min-h-0">
        <svg viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid meet" className="w-full h-full">
          {/* Grid pattern background for a more technical look */}
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#e5e7eb" strokeWidth="2"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />

          {/* Draw Edges */}
          {graph.edges.map((edge, i) => {
            const sourceNode = graph.nodes.find(n => n.id === edge.source);
            const targetNode = graph.nodes.find(n => n.id === edge.target);
            if (!sourceNode || !targetNode) return null;

            const isHighlighted = ssotState?.algorithms?.highlighted_edges?.includes(`${edge.source}-${edge.target}`);
            const strokeColor = edge.is_physical_incoming ? getCongestionColor(edge.congestion_level) : (isHighlighted ? '#10b981' : '#1a1a1a');
            const strokeWidth = edge.is_physical_incoming || isHighlighted ? 16 : 8;

            const midX = (mapCoord(sourceNode.x) + mapCoord(targetNode.x)) / 2;
            const midY = (mapCoord(sourceNode.y) + mapCoord(targetNode.y)) / 2;

            return (
              <g key={`edge-${edge.source}-${edge.target}-${i}`}>
                <motion.line
                  x1={mapCoord(sourceNode.x)}
                  y1={mapCoord(sourceNode.y)}
                  x2={mapCoord(targetNode.x)}
                  y2={mapCoord(targetNode.y)}
                  stroke={strokeColor}
                  strokeWidth={strokeWidth}
                  strokeLinecap="square"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 1 }}
                />
                
                {/* Physical Edge Labels (Queue Length & IR) */}
                {edge.is_physical_incoming && (
                  <g>
                    {/* Background rect for text */}
                    <rect 
                      x={midX - 45} y={midY - 25} 
                      width="90" height="50" 
                      fill="white" stroke="#1a1a1a" strokeWidth="4" 
                    />
                    <text x={midX} y={midY - 5} fontSize="14" fill="#1a1a1a" textAnchor="middle" fontWeight="900" className="uppercase">
                      Q: {edge.queue_length?.toFixed(0) || 0}cm
                    </text>
                    <text x={midX} y={midY + 15} fontSize="12" fill={edge.has_presence ? '#e94560' : '#1a1a1a'} textAnchor="middle" fontWeight="900" className="uppercase">
                      {edge.has_presence ? 'DETECTED' : 'CLEAR'}
                    </text>
                    
                    {/* Pulsing red dot if IR detects something */}
                    {edge.has_presence && (
                      <motion.circle
                        cx={midX + 30} cy={midY + 11} r={5} fill="#e94560"
                        animate={{ scale: [1, 1.5, 1], opacity: [1, 0.5, 1] }}
                        transition={{ repeat: Infinity, duration: 0.5 }}
                      />
                    )}
                  </g>
                )}
              </g>
            );
          })}

          {/* Draw Nodes */}
          {graph.nodes.map(node => {
            const cx = mapCoord(node.x);
            const cy = mapCoord(node.y);
            const isHighlighted = ssotState?.algorithms?.highlighted_nodes?.includes(node.id);
            
            let fillColor = '#ffffff';
            if (node.type === 'hospital') fillColor = '#e94560'; // Thonik accent
            else if (node.type === 'delivery') fillColor = '#f59e0b';
            
            if (node.is_physical) fillColor = '#a855f7'; // Purple for hardware

            return (
              <g key={`node-${node.id}`} onClick={() => onNodeClick && onNodeClick(node)} className="cursor-pointer">
                {/* Square Nodes for Thonik Style */}
                {(node.is_physical || isHighlighted) && (
                  <motion.rect
                    x={cx - 35} y={cy - 35} width="70" height="70"
                    fill="transparent"
                    stroke={isHighlighted ? '#10b981' : '#a855f7'}
                    strokeWidth={8}
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ repeat: Infinity, duration: 1.5 }}
                  />
                )}
                
                <rect
                  x={cx - 25} y={cy - 25} width="50" height="50"
                  fill={fillColor}
                  stroke="#1a1a1a"
                  strokeWidth={6}
                  className="hover:scale-110 transition-transform origin-center"
                  style={{ transformOrigin: `${cx}px ${cy}px` }}
                />
                
                <text x={cx} y={cy + 8} fontSize="22" fill={node.type === 'intersection' && !node.is_physical ? '#1a1a1a' : '#ffffff'} textAnchor="middle" fontWeight="900">
                  {node.id}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Live Metrics Overlay Panel (Bottom Left) */}
        <div className="absolute bottom-6 left-6 w-80 border-4 border-thonik-black bg-thonik-white shadow-[8px_8px_0px_rgba(26,26,26,1)] flex flex-col pointer-events-none">
          <div className="bg-thonik-black text-white px-4 py-2 uppercase font-bold text-xl">
            Live Sensors (Node 5)
          </div>
          <div className="p-4 flex flex-col gap-2 uppercase font-bold">
            {graph.edges.filter(e => e.is_physical_incoming).map((edge) => (
              <div key={`metrics-${edge.source}`} className="flex justify-between items-center border-b-4 border-gray-200 pb-2">
                <span>R{edge.source}-5</span>
                <span className={`px-2 py-1 border-2 border-thonik-black text-sm ${edge.has_presence ? 'bg-thonik-accent text-white' : 'bg-gray-100'}`}>
                  Q: {edge.queue_length?.toFixed(1) || 0}cm
                </span>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
};

export default DigitalTwin;
