import json
import asyncio
from backend.app.core.graph_loader import create_city_graph
from backend.app.services.mqtt_service import MQTTService

graph = create_city_graph()
mqtt = MQTTService(graph)

# Simulate telemetry
mqtt.handle_telemetry({"sensor_id": "us4", "value": 40, "type": "us"})
mqtt.handle_telemetry({"sensor_id": "ir4", "value": 0, "type": "ir"})

# Get the exact data_dict that is broadcasted
from backend.app.services.graph_service import GraphService
service = GraphService(graph)
graph_data = service.get_graph_data(limit=100)
data_dict = graph_data.model_dump() if hasattr(graph_data, 'model_dump') else graph_data.dict()

payload = {
    "type": "ssot_update",
    "graph": data_dict,
    "intent": mqtt.intent,
    "phase": mqtt.current_phase,
    "algorithm_metrics": {
        "skyline": mqtt.ucb_state["current_skyline"],
        "dominated": mqtt.ucb_state["current_dominated"],
        "scores": mqtt.ucb_state["scores"],
        "best_road": mqtt.ucb_state["best_road"],
        "history": mqtt.ucb_state["history"],
        "t": mqtt.ucb_state["t"]
    }
}
print(json.dumps(payload, indent=2))
