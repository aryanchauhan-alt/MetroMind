import React from 'react';
import { motion } from 'framer-motion';
import IntersectionCanvas from '../components/digital-twin/IntersectionCanvas';
import { useSSOT } from '../hooks/useSSOT';
import { Activity, Radio, Cpu, Network } from 'lucide-react';
import AlgorithmicOverlay from '../components/digital-twin/AlgorithmicOverlay';

const DashboardPage = () => {
  const ssotState = useSSOT();

  const toggleDemo = () => {
    fetch(`http://${window.location.hostname}:8000/api/demo/toggle`, { method: 'POST' }).catch(console.error);
  };

  return (
    <div className="pt-12 px-6 max-w-screen-2xl mx-auto space-y-6 pb-20 bg-thonik-white text-thonik-black">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex justify-between items-end mb-8 border-b-8 border-thonik-black pb-4"
      >
        <div>
          <h2 className="text-6xl font-display uppercase tracking-tighter">Algorithmic Engine</h2>
          <p className="text-xl font-bold text-gray-500 uppercase mt-2">Real-time Traffic Optimization via Skyline & UCB</p>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={toggleDemo}
            className={`font-bold py-3 px-6 border-4 border-thonik-black transition-colors uppercase tracking-widest text-sm bg-yellow-400 hover:bg-yellow-500 text-black`}
          >
            Toggle Demo Mode
          </button>
          <button 
            onClick={() => {
              const ws = new WebSocket(`ws://${window.location.hostname}:8000/ws/live`);
              ws.onopen = () => {
                ws.send(JSON.stringify({ action: 'button_press', button_id: 'BTN-DEMO', state: 'pressed' }));
                setTimeout(() => ws.close(), 100);
              };
            }}
            className={`font-bold py-3 px-6 border-4 border-thonik-black transition-colors uppercase tracking-widest text-sm ${ssotState?.intent === 'INITIAL' ? 'bg-black text-white hover:bg-gray-800' : 'bg-gray-200 text-black hover:bg-gray-300'}`}
          >
            {ssotState?.intent === 'INITIAL' ? 'Start Routing' : 'System Active'}
          </button>
          <button 
            onClick={() => {
              const ws = new WebSocket(`ws://${window.location.hostname}:8000/ws/live`);
              ws.onopen = () => {
                ws.send(JSON.stringify({ action: 'button_press', button_id: 'BTN-SIMULATE', state: 'pressed' }));
                setTimeout(() => ws.close(), 100);
              };
            }}
            className={`font-bold py-3 px-6 border-4 border-thonik-black transition-colors uppercase tracking-widest text-sm ${ssotState?.demo_mode ? 'bg-red-600 text-white shadow-[0_0_15px_rgba(239,68,68,0.7)]' : 'bg-thonik-accent text-white hover:bg-red-600'}`}
          >
            {ssotState?.demo_mode ? 'Stop Simulation' : 'Simulate Sensors'}
          </button>
          <button 
            onClick={() => {
              const ws = new WebSocket(`ws://${window.location.hostname}:8000/ws/live`);
              ws.onopen = () => {
                ws.send(JSON.stringify({ action: 'button_press', button_id: 'BTN-EMERGENCY', state: 'pressed' }));
                setTimeout(() => ws.close(), 100);
              };
            }}
            className="bg-red-600 hover:bg-red-500 text-white font-bold py-3 px-6 border-4 border-red-900 transition-colors uppercase tracking-widest text-sm animate-pulse"
          >
            Emergency (A*)
          </button>
        </div>
      </motion.div>

      {/* Full Width Layout */}
      <div className="flex flex-col gap-8 min-h-[800px]">
        
        {/* Top: Full Width Digital Twin Canvas & Physical Telemetry */}
        <div className="w-full flex flex-col gap-6">
          <div className="brutalist-panel p-0 border-4 border-thonik-black bg-white overflow-hidden relative">
            <div className="bg-thonik-black text-white p-3 font-display text-xl uppercase flex justify-between items-center">
              <span>Digital Twin Simulation</span>
              <span className="text-sm text-green-400 font-mono flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span> LIVE
              </span>
            </div>
            {/* The actual Canvas - Full Width */}
            <div className="w-full flex items-center justify-center p-8 bg-[#111]">
              <IntersectionCanvas ssotState={ssotState} />
            </div>
            
            {/* Legend for Visualizations */}
            <div className="absolute top-16 left-4 bg-black/80 text-white p-3 border border-gray-700 font-mono text-xs space-y-2 pointer-events-none">
              <div className="text-gray-400 font-bold border-b border-gray-600 pb-1 mb-2 uppercase">Visualization Legend</div>
              <div className="flex items-center gap-2"><span className="w-3 h-3 border-2 border-blue-500"></span> Skyline Candidate</div>
              <div className="flex items-center gap-2"><span className="w-3 h-3 bg-green-500/20 border-2 border-green-500"></span> UCB Selection (Green Light)</div>
              <div className="flex items-center gap-2"><span className="w-3 h-3 border-2 border-red-500 border-dashed"></span> A* Emergency Path</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-64">
             {/* Signal Phases & Hardware */}
            <div className="brutalist-panel p-0 border-4 border-thonik-black bg-thonik-white flex flex-col">
              <div className="bg-thonik-black text-white p-3 font-display text-lg uppercase">Physical State</div>
              <div className="p-4 flex-1 flex flex-col justify-between font-mono text-sm uppercase font-bold">
                <div className="flex justify-between border-b-2 border-gray-200 pb-2">
                  <span>Phase A (N-S)</span>
                  <span className={ssotState?.phase === 'A' ? 'text-green-600' : 'text-red-600'}>
                    {ssotState?.phase === 'A' ? 'GREEN' : 'RED'}
                  </span>
                </div>
                <div className="flex justify-between border-b-2 border-gray-200 pb-2">
                  <span>Phase B (E-W)</span>
                  <span className={ssotState?.phase === 'B' ? 'text-green-600' : 'text-red-600'}>
                    {ssotState?.phase === 'B' ? 'GREEN' : 'RED'}
                  </span>
                </div>
                <div className="flex justify-between border-b-2 border-gray-200 pb-2">
                  <span>Intent Mode</span>
                  <span className={ssotState?.intent === 'EMERGENCY' ? 'text-red-600 animate-pulse' : 'text-thonik-accent'}>
                    {ssotState?.intent}
                  </span>
                </div>
              </div>
            </div>

            {/* Telemetry Stream */}
            <div className="brutalist-panel p-0 border-4 border-thonik-black bg-slate-900 flex flex-col overflow-hidden">
              <div className="bg-thonik-black text-white p-3 font-display text-lg uppercase flex items-center justify-between">
                <span>MQTT Telemetry</span>
                <Radio className="w-4 h-4 animate-pulse text-green-400" />
              </div>
              <div className="p-3 flex-1 overflow-y-auto font-mono text-xs space-y-2 text-green-400">
                {[
                  { label: 'NORTH', source: 2 },
                  { label: 'WEST', source: 4 },
                  { label: 'EAST', source: 6 },
                  { label: 'SOUTH', source: 8 }
                ].map((physical, idx) => {
                  const bEdge = ssotState?.graph?.edges?.find(e => e.source === physical.source && e.target === 5);
                  if (!bEdge) return null;
                  return (
                    <div key={idx} className="border-b border-slate-800 pb-1">
                      <span className="text-gray-500">[{physical.label}]</span> queue: {bEdge.queue_length?.toFixed(1) || 0}cm | cars: {bEdge?.car_count?.toFixed(0) || 0} | prs: {bEdge?.car_count?.toFixed(0) || 0}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom: Algorithmic Overlay & UCB Engine */}
        <div className="w-full flex flex-col gap-6 mt-8 h-[600px]">
          <h2 className="text-4xl font-display uppercase tracking-tighter border-b-4 border-thonik-black pb-2">Algorithmic Breakdown</h2>
          <AlgorithmicOverlay algorithmMetrics={ssotState?.algorithm_metrics} intent={ssotState?.intent} />
        </div>

      </div>
    </div>
  );
};

export default DashboardPage;
