import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

export default function ReplayPage() {
  const [sessions, setSessions] = useState([]);
  const [selectedSession, setSelectedSession] = useState(null);
  const [replayData, setReplayData] = useState(null);
  const [currentTimeIndex, setCurrentTimeIndex] = useState(0);

  const mockSessions = [
    { id: 'demo-1', name: 'Rush Hour Simulation', start_time: new Date(Date.now() - 86400000).toISOString() },
    { id: 'demo-2', name: 'Emergency Vehicle Test', start_time: new Date(Date.now() - 43200000).toISOString() },
    { id: 'demo-3', name: 'Baseline Hardware Test', start_time: new Date(Date.now() - 10000000).toISOString() }
  ];

  const generateMockReplay = (sessionId) => {
    const states = [];
    const baseTime = new Date().getTime();
    for(let i=0; i<100; i++) {
      states.push({
        timestamp: new Date(baseTime + (i * 1000)).toISOString(),
        north_density: Math.max(0, Math.floor(20 + Math.sin(i/10) * 15)),
        south_density: Math.max(0, Math.floor(15 + Math.cos(i/8) * 10)),
        east_density: Math.max(0, Math.floor(30 + Math.sin(i/5) * 20)),
        west_density: Math.max(0, Math.floor(10 + Math.cos(i/12) * 5)),
        active_phase: i % 20 < 10 ? 'A (NS)' : 'B (EW)'
      });
    }
    return { id: sessionId, states };
  };

  // Fetch all sessions
  useEffect(() => {
    fetch('http://localhost:8000/api/analytics/sessions')
      .then(res => res.json())
      .then(json => {
        if (Array.isArray(json) && json.length > 0) setSessions(json);
        else setSessions(mockSessions);
      })
      .catch(err => {
        console.error("Failed to load sessions", err);
        setSessions(mockSessions);
      });
  }, []);

  // Fetch replay data for selected session
  useEffect(() => {
    if (!selectedSession) return;
    fetch(`http://localhost:8000/api/analytics/replay/${selectedSession}`)
      .then(res => res.json())
      .then(json => {
        if (json.status !== 'error' && json.states && json.states.length > 0) {
          setReplayData(json);
        } else {
          setReplayData(generateMockReplay(selectedSession));
        }
        setCurrentTimeIndex(0);
      })
      .catch(err => {
        console.error("Failed to load replay data", err);
        setReplayData(generateMockReplay(selectedSession));
        setCurrentTimeIndex(0);
      });
  }, [selectedSession]);

  const currentState = replayData?.states?.[currentTimeIndex];

  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }} 
      className="min-h-screen bg-thonik-white pt-24 px-6 md:px-12 pb-20"
    >
      <div className="p-8 max-w-7xl mx-auto mt-20">
        <h1 className="text-6xl font-black uppercase mb-12 border-b-8 border-thonik-black pb-4 text-thonik-blue">
          Traffic Replay Engine
        </h1>

        {/* SESSION SELECTOR */}
        <div className="mb-8">
          <label className="block text-2xl font-bold uppercase mb-2">Select Demonstration Session:</label>
          <select 
            className="w-full p-4 text-xl border-4 border-thonik-black focus:outline-none focus:bg-gray-100 font-bold"
            onChange={(e) => setSelectedSession(e.target.value)}
            defaultValue=""
          >
            <option value="" disabled>-- Select a Session --</option>
            {sessions.map(s => (
              <option key={s.id} value={s.id}>
                {s.name} ({new Date(s.start_time).toLocaleString()})
              </option>
            ))}
          </select>
        </div>

        {/* REPLAY UI */}
        {replayData && replayData.states.length > 0 && (
          <div className="border-8 border-thonik-black bg-white p-8 shadow-[12px_12px_0px_0px_rgba(0,0,0,1)]">
            
            {/* SCRUBBER */}
            <div className="mb-8">
              <input 
                type="range" 
                min="0" 
                max={replayData.states.length - 1} 
                value={currentTimeIndex}
                onChange={(e) => setCurrentTimeIndex(parseInt(e.target.value))}
                className="w-full h-4 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
              <div className="flex justify-between mt-2 font-bold text-gray-500">
                <span>Start</span>
                <span>{currentState && new Date(currentState.timestamp).toLocaleTimeString()}</span>
                <span>End</span>
              </div>
            </div>

            {/* DATA DISPLAY */}
            {currentState && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-center">
                <div className="border-4 border-thonik-black p-4">
                  <div className="font-bold text-gray-500 mb-2">NORTH</div>
                  <div className="text-4xl font-black">{currentState.north_density}</div>
                </div>
                <div className="border-4 border-thonik-black p-4">
                  <div className="font-bold text-gray-500 mb-2">EAST</div>
                  <div className="text-4xl font-black">{currentState.east_density}</div>
                </div>
                <div className="border-4 border-thonik-black p-4">
                  <div className="font-bold text-gray-500 mb-2">SOUTH</div>
                  <div className="text-4xl font-black">{currentState.south_density}</div>
                </div>
                <div className="border-4 border-thonik-black p-4">
                  <div className="font-bold text-gray-500 mb-2">WEST</div>
                  <div className="text-4xl font-black">{currentState.west_density}</div>
                </div>
              </div>
            )}
            
            <div className="mt-8 bg-gray-100 border-4 border-thonik-black p-4">
              <h3 className="font-black text-xl mb-2">Active Phase</h3>
              <p className="text-2xl font-bold text-thonik-accent">{currentState?.active_phase || 'N/A'}</p>
            </div>
            
          </div>
        )}
      </div>
    </motion.div>
  );
}
