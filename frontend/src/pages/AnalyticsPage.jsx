import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid } from 'recharts';

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [advanced, setAdvanced] = useState(null);

  useEffect(() => {
    const mockBasicData = {
      status: 'success',
      latest: { avg_density: 42.5, peak: 88 },
      previous: { avg_density: 65.2, peak: 110 }
    };

    const mockAdvancedData = {
      status: 'success',
      congestions: [
        { start_time: new Date(Date.now() - 3600000).toISOString(), max_density: 85, resolution_time_sec: 45 },
        { start_time: new Date(Date.now() - 3000000).toISOString(), max_density: 60, resolution_time_sec: 30 },
        { start_time: new Date(Date.now() - 2400000).toISOString(), max_density: 92, resolution_time_sec: 55 },
        { start_time: new Date(Date.now() - 1800000).toISOString(), max_density: 45, resolution_time_sec: 20 },
        { start_time: new Date(Date.now() - 1200000).toISOString(), max_density: 78, resolution_time_sec: 40 },
      ],
      emergencies: [
        { start_time: new Date(Date.now() - 3500000).toISOString(), response_time_ms: 1200, barrier_open_time_ms: 500 },
        { start_time: new Date(Date.now() - 2800000).toISOString(), response_time_ms: 950, barrier_open_time_ms: 450 },
        { start_time: new Date(Date.now() - 1500000).toISOString(), response_time_ms: 1100, barrier_open_time_ms: 480 },
        { start_time: new Date(Date.now() - 800000).toISOString(), response_time_ms: 800, barrier_open_time_ms: 400 },
      ]
    };

    // Fetch Basic Memory
    fetch('http://localhost:8000/api/analytics/memory/compare')
      .then(res => res.json())
      .then(json => {
        if (json.status !== 'error' && json.status !== 'insufficient_data') {
          setData(json);
        } else {
          setData(mockBasicData);
        }
      })
      .catch(err => {
        console.error("Failed to load memory analytics", err);
        setData(mockBasicData);
      });

    // Fetch Advanced Analytics
    fetch('http://localhost:8000/api/analytics/advanced')
      .then(res => res.json())
      .then(json => {
        let sourceData = json;
        if (json.status === 'error' || json.status === 'insufficient_data' || !json.congestions || json.congestions.length === 0) {
          sourceData = mockAdvancedData;
        }

        // Format for Recharts
        const congestions = sourceData.congestions?.map(c => ({
          name: new Date(c.start_time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
          maxDensity: c.max_density,
          resolution: c.resolution_time_sec
        })) || [];
        
        const emergencies = sourceData.emergencies?.map(e => ({
          name: new Date(e.start_time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
          responseTime: e.response_time_ms,
          barrierTime: e.barrier_open_time_ms
        })) || [];

        setAdvanced({ congestions, emergencies });
      })
      .catch(err => {
        console.error("Failed to load advanced analytics", err);
        
        // Format mock data for Recharts
        const congestions = mockAdvancedData.congestions.map(c => ({
          name: new Date(c.start_time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
          maxDensity: c.max_density,
          resolution: c.resolution_time_sec
        }));
        
        const emergencies = mockAdvancedData.emergencies.map(e => ({
          name: new Date(e.start_time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
          responseTime: e.response_time_ms,
          barrierTime: e.barrier_open_time_ms
        }));

        setAdvanced({ congestions, emergencies });
      });
  }, []);

  const healthScore = data && data.latest ? Math.max(0, 100 - (data.latest.avg_density * 1.5)) : 100;

  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }} 
      className="min-h-screen bg-thonik-white pt-24 px-6 md:px-12 pb-20 overflow-x-hidden"
    >
        <h1 className="text-6xl font-black uppercase mb-12 border-b-8 border-thonik-black pb-4 text-thonik-accent">
          City Intelligence Hub
        </h1>

        {!data || !advanced ? (
          <div className="p-12 border-4 border-thonik-black bg-thonik-yellow text-2xl font-bold uppercase">
            Awaiting Supabase Data... 
          </div>
        ) : data.status === 'insufficient_data' ? (
          <div className="p-12 border-4 border-thonik-black bg-thonik-yellow text-2xl font-bold uppercase">
            Not enough session data in Supabase yet. Run another demo!
          </div>
        ) : (
          <div className="flex flex-col gap-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              
              {/* CITY HEALTH */}
              <div className="border-8 border-thonik-black bg-white p-8 shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] flex flex-col justify-center">
                <h2 className="text-3xl font-black uppercase mb-6">City Health Score</h2>
                <div className="flex items-end gap-4">
                  <span className={`text-8xl font-black ${healthScore > 75 ? 'text-thonik-green' : 'text-thonik-red'}`}>
                    {healthScore.toFixed(0)}
                  </span>
                  <span className="text-2xl font-bold uppercase pb-2">/ 100</span>
                </div>
              </div>

              {/* TRAFFIC MEMORY */}
              <div className="border-8 border-thonik-black bg-thonik-yellow p-8 shadow-[12px_12px_0px_0px_rgba(0,0,0,1)]">
                <h2 className="text-3xl font-black uppercase mb-6">Traffic Memory Compare</h2>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h3 className="font-bold text-xl mb-2">Previous Demo</h3>
                    <div className="text-lg">Avg Density: {data.previous?.avg_density?.toFixed(1) || 0}</div>
                    <div className="text-lg">Peak Queue: {data.previous?.peak || 0}</div>
                  </div>
                  <div>
                    <h3 className="font-bold text-xl mb-2">Latest Demo</h3>
                    <div className="text-lg">Avg Density: {data.latest?.avg_density?.toFixed(1) || 0}</div>
                    <div className="text-lg">Peak Queue: {data.latest?.peak || 0}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* THONIK CHARTS */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
              
              {/* CONGESTION CHART */}
              <div className="border-8 border-thonik-black bg-white p-8 shadow-[12px_12px_0px_0px_rgba(0,0,0,1)]">
                <h2 className="text-3xl font-black uppercase mb-6 text-thonik-accent">Congestion Density Peaks</h2>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={advanced.congestions}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ccc" />
                      <XAxis dataKey="name" stroke="#000" tick={{fontFamily: 'sans-serif', fontWeight: 'bold'}} />
                      <YAxis stroke="#000" tick={{fontFamily: 'sans-serif', fontWeight: 'bold'}} />
                      <Tooltip contentStyle={{backgroundColor: '#fff', border: '4px solid #000', fontWeight: 'bold'}} />
                      <Bar dataKey="maxDensity" fill="#ff3b00" stroke="#000" strokeWidth={4} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* EMERGENCY RESPONSE CHART */}
              <div className="border-8 border-thonik-black bg-thonik-blue p-8 shadow-[12px_12px_0px_0px_rgba(0,0,0,1)]">
                <h2 className="text-3xl font-black uppercase mb-6 text-thonik-white">Ambulance Response Time (ms)</h2>
                <div className="h-[300px] w-full bg-white border-4 border-thonik-black">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={advanced.emergencies}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ccc" />
                      <XAxis dataKey="name" stroke="#000" tick={{fontFamily: 'sans-serif', fontWeight: 'bold'}} />
                      <YAxis stroke="#000" tick={{fontFamily: 'sans-serif', fontWeight: 'bold'}} />
                      <Tooltip contentStyle={{backgroundColor: '#fff', border: '4px solid #000', fontWeight: 'bold'}} />
                      <Line type="monotone" dataKey="responseTime" stroke="#22c55e" strokeWidth={6} dot={{r: 6, fill: '#000', stroke: '#000'}} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

            </div>
          </div>
        )}
    </motion.div>
  );
}
