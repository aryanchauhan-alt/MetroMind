from collections import deque
import datetime
from .supabase_service import supabase_client
import json

class AnalyticsService:
    def __init__(self):
        # Store last 10 snapshots of densities
        self.history = deque(maxlen=10)
        self.last_prediction_time = datetime.datetime.now()

    def update(self, mqtt_service, graph, intent, phase):
        # Extract edge densities
        edge_N = graph.edges[2, 5, 0] if graph.has_edge(2, 5) else {}
        edge_W = graph.edges[4, 5, 0] if graph.has_edge(4, 5) else {}
        edge_S = graph.edges[8, 5, 0] if graph.has_edge(8, 5) else {}
        edge_E = graph.edges[6, 5, 0] if graph.has_edge(6, 5) else {}

        dN = int(edge_N.get("queue_length", 0))
        dW = int(edge_W.get("queue_length", 0))
        dS = int(edge_S.get("queue_length", 0))
        dE = int(edge_E.get("queue_length", 0))

        # Build snapshot
        snapshot = {
            "timestamp": datetime.datetime.now(),
            "north_density": dN,
            "south_density": dS,
            "east_density": dE,
            "west_density": dW,
            "phase": phase,
            "emergency": intent == "EMERGENCY"
        }
        self.history.append(snapshot)

        # Log Traffic History to Supabase
        supabase_client.log_traffic_history({
            "north_density": dN,
            "south_density": dS,
            "east_density": dE,
            "west_density": dW,
            "phase": phase,
            "emergency": intent == "EMERGENCY"
        })

        # Run Predictive Analytics Engine
        self._run_predictions(mqtt_service, phase)

    def _run_predictions(self, mqtt_service, current_phase):
        # Throttle predictions to avoid spam
        if (datetime.datetime.now() - self.last_prediction_time).seconds < 5:
            return

        if len(self.history) < 5:
            return

        # Simple Rule-based Engine
        # If N or S density > 20 for last 5 ticks and phase is B (E/W Green)
        recent_N = [s["north_density"] for s in list(self.history)[-5:]]
        recent_S = [s["south_density"] for s in list(self.history)[-5:]]
        
        avg_N = sum(recent_N) / 5
        avg_S = sum(recent_S) / 5

        if (avg_N > 15 or avg_S > 15) and current_phase == "B":
            msg = "North/South congestion predicted. Recommend Phase A override."
            self._dispatch_prediction(mqtt_service, "North/South", msg)
            return

        recent_E = [s["east_density"] for s in list(self.history)[-5:]]
        recent_W = [s["west_density"] for s in list(self.history)[-5:]]
        avg_E = sum(recent_E) / 5
        avg_W = sum(recent_W) / 5

        if (avg_E > 15 or avg_W > 15) and current_phase == "A":
            msg = "East/West congestion predicted. Recommend Phase B override."
            self._dispatch_prediction(mqtt_service, "East/West", msg)
            return

    def _dispatch_prediction(self, mqtt_service, road, message):
        self.last_prediction_time = datetime.datetime.now()
        # Log to Supabase
        supabase_client.log_event("PREDICTION", road, "MEDIUM", message)
        
        # Broadcast via WebSockets for UI Display
        alert = {
            "type": "prediction",
            "road": road,
            "message": message,
            "timestamp": datetime.datetime.now().isoformat()
        }
        # In a real architecture, we would queue this to a websocket manager
        # For now, it's logged to DB where the dashboard will fetch it.

analytics_service = AnalyticsService()
