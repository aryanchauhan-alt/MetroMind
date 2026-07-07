import { useState, useEffect, useRef } from 'react';

export function useSSOT() {
  const [ssotState, setSsotState] = useState({
    graph: null,
    algorithms: {
      highlighted_nodes: [],
      highlighted_edges: []
    },
    mqtt: {
      broker_connected: false
    }
  });

  const ws = useRef(null);

  useEffect(() => {
    const connect = () => {
      const clientId = `frontend_${Math.random().toString(36).substring(7)}`;
      const wsUrl = `ws://${window.location.hostname}:8000/ws/algorithm/${clientId}`;
      
      ws.current = new WebSocket(wsUrl);

      ws.current.onopen = () => {
      console.log('SSOT WebSocket Connected');
      setSsotState(prev => ({ ...prev, mqtt: { ...prev.mqtt, broker_connected: true } }));
      
      // Request initial graph state by triggering a mock action if needed, 
      // but the backend sends 'connected' and we also broadcast 'ssot_update' on telemetry.
    };

    ws.current.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'ssot_update') {
          setSsotState(prev => ({ 
            ...prev, 
            graph: data.graph,
            intent: data.intent,
            phase: data.phase,
            demo_mode: data.demo_mode,
            algorithm_metrics: data.algorithm_metrics
          }));
        }
      } catch (err) {
        console.error('Error parsing SSOT message', err);
      }
    };

      ws.current.onclose = () => {
        console.log('SSOT WebSocket Disconnected. Reconnecting in 2s...');
        setSsotState(prev => ({ ...prev, mqtt: { ...prev.mqtt, broker_connected: false } }));
        setTimeout(connect, 2000);
      };
    };

    connect();

    return () => {
      if (ws.current) {
        ws.current.close();
      }
    };
  }, []);

  return ssotState;
}
