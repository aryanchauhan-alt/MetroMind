import React from 'react';
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { Target, Activity, TrendingUp, AlertTriangle } from 'lucide-react';

const AlgorithmicOverlay = ({ algorithmMetrics }) => {
  if (!algorithmMetrics) {
    return (
      <div className="brutalist-panel p-6 bg-thonik-black text-white h-full flex items-center justify-center">
        <p className="font-mono animate-pulse">Waiting for algorithmic telemetry...</p>
      </div>
    );
  }

  const { skyline, dominated, scores, best_road, history, t } = algorithmMetrics;

  // Prepare Scatter Plot Data (Wait vs Queue)
  const scatterData = [
    ...(skyline || []).map(road => ({
      name: road,
      x: scores[road]?.wait_val || 0,
      y: scores[road]?.q_val || 0,
      type: 'skyline',
      fill: '#3b82f6' // blue
    })),
    ...(dominated || []).map(road => ({
      name: road,
      x: scores[road]?.wait_val || 0,
      y: scores[road]?.q_val || 0,
      type: 'dominated',
      fill: '#6b7280' // gray
    }))
  ];

  // Prepare Reward History Data
  const historyData = (history || []).map((h, i) => ({
    time: h.time,
    reward: parseFloat(h.reward.replace(/[^0-9.]/g, '')) || 0,
    label: h.reward
  }));

  return (
    <div className="brutalist-panel p-0 brutalist-shadow border-4 border-thonik-black bg-thonik-white h-full flex flex-col overflow-hidden">
      <div className="bg-thonik-black text-white p-3 font-display text-xl uppercase flex justify-between items-center">
        <span className="flex items-center gap-2"><Target className="w-5 h-5" /> ALGORITHM HUD</span>
        <span className="text-thonik-accent text-sm bg-gray-800 px-2 py-1 border border-gray-600">t={t}</span>
      </div>

      <div className="p-4 bg-gray-100 border-b-2 border-gray-300 text-sm font-mono text-gray-700">
        <strong className="text-thonik-black">How it works:</strong> The system uses <strong>Skyline Filtering</strong> to drop strictly worse roads, then applies <strong>Upper Confidence Bound (UCB)</strong> to balance maximizing traffic flow (Exploitation) against preventing starvation (Exploration). In emergencies, <strong>A* Search</strong> overrides all logic.
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        
        {/* Skyline Analysis */}
        <div>
          <h3 className="font-bold border-b-2 border-thonik-black pb-1 mb-3 uppercase flex items-center gap-2">
            <Activity className="w-4 h-4" /> Skyline Filter (Queue vs Wait)
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="h-40 bg-gray-50 border-2 border-thonik-black p-2">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" dataKey="x" name="Wait (s)" tick={{fontSize: 10}} />
                  <YAxis type="number" dataKey="y" name="Queue" tick={{fontSize: 10}} />
                  <RechartsTooltip cursor={{ strokeDasharray: '3 3' }} />
                  <Scatter name="Skyline" data={scatterData.filter(d => d.type === 'skyline')} fill="#3b82f6" shape="star" />
                  <Scatter name="Dominated" data={scatterData.filter(d => d.type === 'dominated')} fill="#6b7280" shape="circle" />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
            <div className="font-mono text-xs flex flex-col gap-2 justify-center">
              <p className="text-gray-600 mb-2 leading-relaxed">
                <strong>Skyline</strong> drops roads that have both a shorter queue <em>and</em> a shorter wait time than another road, as they are strictly inferior choices for a green light.
              </p>
              <div className="bg-blue-100 border-l-4 border-blue-500 p-2">
                <strong className="block text-blue-900">SKYLINE (CANDIDATES):</strong>
                <span className="text-blue-800">{skyline?.join(', ') || 'None'}</span>
              </div>
              <div className="bg-gray-100 border-l-4 border-gray-500 p-2">
                <strong className="block text-gray-700">DOMINATED (DROPPED):</strong>
                <span className="text-gray-600">{dominated?.join(', ') || 'None'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* UCB Scores */}
        <div>
          <h3 className="font-bold border-b-2 border-thonik-black pb-1 mb-2 uppercase flex items-center gap-2">
            <TrendingUp className="w-4 h-4" /> Upper Confidence Bound (UCB)
          </h3>
          <p className="text-xs font-mono text-gray-600 mb-2 leading-relaxed">
            UCB mathematically selects the next green light by calculating: 
            <br />
            <span className="font-bold text-thonik-black bg-yellow-200 px-1 mt-1 inline-block border border-yellow-400">
              Score = Q(a) + c × √( ln(t) / N(a) )
            </span>
            <br />
            Where <strong>Q(a)</strong> is the average cars cleared (Exploitation) and the square root term is the <strong>Exploration</strong> bonus. The phase with the highest score gets the green light!
          </p>
          <table className="w-full text-xs font-mono border-collapse border border-thonik-black">
            <thead>
              <tr className="bg-thonik-black text-white">
                <th className="border border-thonik-black p-1 text-left">ROAD</th>
                <th className="border border-thonik-black p-1 text-right">Q(a)</th>
                <th className="border border-thonik-black p-1 text-right">N(a)</th>
                <th className="border border-thonik-black p-1 text-right">SCORE</th>
              </tr>
            </thead>
            <tbody>
              {['Phase A', 'Phase B'].map(phase => {
                const s = scores?.[phase];
                const isBest = best_road === phase;
                const inSkyline = skyline?.includes(phase);
                return (
                  <tr key={phase} className={`${isBest ? 'bg-green-100 font-bold' : (!inSkyline ? 'bg-gray-100 text-gray-400' : '')}`}>
                    <td className="border border-thonik-black p-1">
                      {phase} {phase === 'Phase A' ? '(N/S)' : '(E/W)'}
                      {isBest && ' (SELECTED)'}
                      {s?.explore && isBest && <span className="ml-1 text-blue-600" title="Exploration">🔍</span>}
                    </td>
                    <td className="border border-thonik-black p-1 text-right">{s?.Q?.toFixed(2) || '0.00'}</td>
                    <td className="border border-thonik-black p-1 text-right">{s?.N || 0}</td>
                    <td className="border border-thonik-black p-1 text-right">
                      {s?.score === 999.9 ? 'INF (Exp)' : (s?.score?.toFixed(2) || '0.00')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="mt-2 text-xs bg-gray-100 p-2 border-l-4 border-green-500 font-mono">
            <strong>UCB Decision:</strong> {best_road ? `Selected ${best_road} ` + (scores?.[best_road]?.explore ? '(Exploration to prevent starvation)' : '(Exploitation for max clearance)') : 'Waiting...'}
          </div>
        </div>

        {/* Reward History */}
        <div>
          <h3 className="font-bold border-b-2 border-thonik-black pb-1 mb-3 uppercase flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" /> Reward History
          </h3>
          <div className="h-32 bg-gray-50 border-2 border-thonik-black p-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={historyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" tick={{fontSize: 10}} />
                <YAxis tick={{fontSize: 10}} />
                <RechartsTooltip />
                <Line type="monotone" dataKey="reward" stroke="#ef4444" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          {history && history.length > 0 && (
            <div className="text-xs font-mono mt-1 text-right text-gray-600">
              Latest: {history[history.length - 1].reward}
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default AlgorithmicOverlay;
