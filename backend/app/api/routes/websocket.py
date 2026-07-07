from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from typing import Dict, Any, Optional
import json
import asyncio
import time

from app.services.algorithm_service import AlgorithmService
from app.models.schemas import AlgorithmType, Coordinate
from app.utils.geo_utils import get_node_coordinates

router = APIRouter()


class ConnectionManager:
    """Manages WebSocket connections for real-time updates."""

    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}
        self.subscriptions: Dict[str, set] = {}

    async def connect(self, websocket: WebSocket, client_id: str):
        await websocket.accept()
        self.active_connections[client_id] = websocket
        self.subscriptions[client_id] = set()

    def disconnect(self, client_id: str):
        if client_id in self.active_connections:
            del self.active_connections[client_id]
        if client_id in self.subscriptions:
            del self.subscriptions[client_id]

    async def send_message(self, client_id: str, message: dict):
        if client_id in self.active_connections:
            try:
                await self.active_connections[client_id].send_json(message)
            except Exception:
                self.disconnect(client_id)

    async def broadcast(self, message: dict, topic: Optional[str] = None):
        for client_id, websocket in list(self.active_connections.items()):
            if topic is None or topic in self.subscriptions.get(client_id, set()):
                try:
                    await websocket.send_json(message)
                except Exception:
                    self.disconnect(client_id)

    def subscribe(self, client_id: str, topic: str):
        if client_id in self.subscriptions:
            self.subscriptions[client_id].add(topic)

    def unsubscribe(self, client_id: str, topic: str):
        if client_id in self.subscriptions:
            self.subscriptions[client_id].discard(topic)

    @property
    def connection_count(self) -> int:
        return len(self.active_connections)


manager = ConnectionManager()


@router.websocket("/algorithm/{client_id}")
async def algorithm_websocket(websocket: WebSocket, client_id: str):
    """
    WebSocket endpoint for real-time algorithm visualization.

    Actions:
    - run: Execute algorithm with streaming steps
    - run_mst: Execute MST algorithm
    - run_tsp: Execute TSP algorithm
    - run_coloring: Execute graph coloring
    - run_rl: Execute RL pathfinding
    - run_gnn: Execute GNN pathfinding
    - compare: Compare multiple algorithms
    - ping: Health check
    - status: Get system status
    """
    await manager.connect(websocket, client_id)
    graph = websocket.app.state.graph
    mqtt_service = getattr(websocket.app.state, 'mqtt_service', None)
    service = AlgorithmService(graph, mqtt_service)

    try:
        await manager.send_message(client_id, {
            "type": "connected",
            "client_id": client_id,
            "graph_nodes": graph.number_of_nodes(),
            "graph_edges": graph.number_of_edges(),
        })

        while True:
            data = await websocket.receive_text()
            message = json.loads(data)
            action = message.get("action")

            if action == "run":
                await _handle_pathfinding(client_id, message, service, graph)
            elif action == "run_mst":
                await _handle_mst(client_id, message, service, graph)
            elif action == "run_tsp":
                await _handle_tsp(client_id, message, service, graph)
            elif action == "run_coloring":
                await _handle_coloring(client_id, message, service, graph)
            elif action == "run_rl":
                await _handle_rl(client_id, message, service, graph)
            elif action == "run_gnn":
                await _handle_gnn(client_id, message, service, graph)
            elif action == "compare":
                await _handle_compare(client_id, message, service)
            elif action == "ping":
                await manager.send_message(client_id, {
                    "type": "pong",
                    "timestamp": message.get("timestamp"),
                    "server_time": time.time(),
                })
            elif action == "status":
                await manager.send_message(client_id, {
                    "type": "status",
                    "connections": manager.connection_count,
                    "graph_nodes": graph.number_of_nodes(),
                    "graph_edges": graph.number_of_edges(),
                })
            elif action == "subscribe":
                topic = message.get("topic")
                if topic:
                    manager.subscribe(client_id, topic)
                    await manager.send_message(client_id, {
                        "type": "subscribed",
                        "topic": topic,
                    })
            else:
                await manager.send_message(client_id, {
                    "type": "error",
                    "message": f"Unknown action: {action}",
                })

    except WebSocketDisconnect:
        manager.disconnect(client_id)
    except Exception as e:
        await manager.send_message(client_id, {"type": "error", "message": str(e)})
        manager.disconnect(client_id)


async def _handle_pathfinding(client_id: str, message: dict, service: AlgorithmService, graph):
    """Handle Dijkstra/A* pathfinding with streaming."""
    try:
        algorithm_str = message.get("algorithm", "dijkstra")
        algorithm = AlgorithmType(algorithm_str)
        origin = Coordinate(**message.get("origin", {"lat": 0, "lng": 0}))
        destination = Coordinate(**message.get("destination", {"lat": 0, "lng": 0}))
        delay_ms = message.get("delay_ms", 50)

        await manager.send_message(client_id, {
            "type": "started",
            "algorithm": algorithm.value,
        })

        async def step_callback(step_data: dict):
            step_data["type"] = "step" if "step_number" in step_data else step_data.get("type", "update")
            await manager.send_message(client_id, step_data)

        await service.run_with_streaming(algorithm, origin, destination, step_callback, delay_ms)

    except Exception as e:
        await manager.send_message(client_id, {"type": "error", "message": str(e)})


async def _handle_mst(client_id: str, message: dict, service: AlgorithmService, graph):
    """Handle MST with streaming updates."""
    try:
        algorithm = message.get("algorithm", "prim")
        max_nodes = message.get("max_nodes", 100)
        delay_ms = message.get("delay_ms", 100)

        await manager.send_message(client_id, {
            "type": "started",
            "algorithm": f"mst_{algorithm}",
        })

        result = service.run_mst(algorithm=algorithm, max_nodes=max_nodes, record_steps=True)

        # Stream steps
        steps = result.steps or []
        for i, step in enumerate(steps):
            await manager.send_message(client_id, {
                "type": "step",
                "step_number": i + 1,
                "total_steps": len(steps),
                "progress": (i + 1) / len(steps),
                **step,
            })
            await asyncio.sleep(delay_ms / 1000)

        await manager.send_message(client_id, {
            "type": "complete",
            "result": result.result,
            "execution_time_ms": result.execution_time_ms,
        })

    except Exception as e:
        await manager.send_message(client_id, {"type": "error", "message": str(e)})


async def _handle_tsp(client_id: str, message: dict, service: AlgorithmService, graph):
    """Handle TSP with streaming updates."""
    try:
        nodes_data = message.get("nodes", [])
        nodes = [Coordinate(**n) for n in nodes_data]
        algorithm = message.get("algorithm", "2opt")
        delay_ms = message.get("delay_ms", 100)

        if len(nodes) < 2:
            await manager.send_message(client_id, {
                "type": "error",
                "message": "Need at least 2 nodes for TSP",
            })
            return

        await manager.send_message(client_id, {
            "type": "started",
            "algorithm": f"tsp_{algorithm}",
            "num_nodes": len(nodes),
        })

        result = service.run_tsp(nodes=nodes, algorithm=algorithm, record_steps=True)

        steps = result.steps or []
        for i, step in enumerate(steps):
            await manager.send_message(client_id, {
                "type": "step",
                "step_number": i + 1,
                "total_steps": len(steps),
                "progress": (i + 1) / len(steps),
                **step,
            })
            await asyncio.sleep(delay_ms / 1000)

        await manager.send_message(client_id, {
            "type": "complete",
            "result": result.result,
            "execution_time_ms": result.execution_time_ms,
        })

    except Exception as e:
        await manager.send_message(client_id, {"type": "error", "message": str(e)})


async def _handle_coloring(client_id: str, message: dict, service: AlgorithmService, graph):
    """Handle graph coloring with streaming updates."""
    try:
        max_nodes = message.get("max_nodes", 200)
        delay_ms = message.get("delay_ms", 30)

        await manager.send_message(client_id, {
            "type": "started",
            "algorithm": "graph_coloring",
        })

        result = service.run_graph_coloring(max_nodes=max_nodes, record_steps=True)

        steps = result.steps or []
        for i, step in enumerate(steps):
            step_data = step.copy() if isinstance(step, dict) else step
            await manager.send_message(client_id, {
                "type": "step",
                "step_number": i + 1,
                "total_steps": len(steps),
                "progress": (i + 1) / len(steps),
                **(step_data if isinstance(step_data, dict) else {}),
            })
            await asyncio.sleep(delay_ms / 1000)

        await manager.send_message(client_id, {
            "type": "complete",
            "result": result.result,
            "execution_time_ms": result.execution_time_ms,
        })

    except Exception as e:
        await manager.send_message(client_id, {"type": "error", "message": str(e)})


async def _handle_rl(client_id: str, message: dict, service: AlgorithmService, graph):
    """Handle RL pathfinding with training progress updates."""
    try:
        origin = Coordinate(**message.get("origin", {"lat": 0, "lng": 0}))
        destination = Coordinate(**message.get("destination", {"lat": 0, "lng": 0}))
        episodes = message.get("episodes", 100)
        delay_ms = message.get("delay_ms", 10)

        await manager.send_message(client_id, {
            "type": "started",
            "algorithm": "rl_qlearning",
            "episodes": episodes,
        })

        result = service.run_rl(
            origin=origin,
            destination=destination,
            episodes=episodes,
            record_steps=True,
        )

        # Stream training progress
        steps = result.steps or []
        for i, step in enumerate(steps):
            step_data = step if isinstance(step, dict) else {}
            await manager.send_message(client_id, {
                "type": "training_step",
                "step_number": i + 1,
                "total_steps": len(steps),
                "progress": (i + 1) / len(steps),
                **step_data,
            })
            await asyncio.sleep(delay_ms / 1000)

        await manager.send_message(client_id, {
            "type": "complete",
            "result": result.result,
            "execution_time_ms": result.execution_time_ms,
            "metrics": result.metrics,
        })

    except Exception as e:
        await manager.send_message(client_id, {"type": "error", "message": str(e)})


async def _handle_gnn(client_id: str, message: dict, service: AlgorithmService, graph):
    """Handle GNN pathfinding with layer updates."""
    try:
        origin = Coordinate(**message.get("origin", {"lat": 0, "lng": 0}))
        destination = Coordinate(**message.get("destination", {"lat": 0, "lng": 0}))
        num_layers = message.get("num_layers", 3)
        delay_ms = message.get("delay_ms", 100)

        await manager.send_message(client_id, {
            "type": "started",
            "algorithm": "gnn_pathfinding",
            "num_layers": num_layers,
        })

        result = service.run_gnn(
            origin=origin,
            destination=destination,
            num_layers=num_layers,
            record_steps=True,
        )

        steps = result.steps or []
        for i, step in enumerate(steps):
            step_data = step if isinstance(step, dict) else {}
            await manager.send_message(client_id, {
                "type": "gnn_step",
                "step_number": i + 1,
                "total_steps": len(steps),
                "progress": (i + 1) / len(steps),
                **step_data,
            })
            await asyncio.sleep(delay_ms / 1000)

        await manager.send_message(client_id, {
            "type": "complete",
            "result": result.result,
            "execution_time_ms": result.execution_time_ms,
            "metrics": result.metrics,
        })

    except Exception as e:
        await manager.send_message(client_id, {"type": "error", "message": str(e)})


async def _handle_compare(client_id: str, message: dict, service: AlgorithmService):
    """Handle algorithm comparison."""
    try:
        origin = Coordinate(**message.get("origin", {"lat": 0, "lng": 0}))
        destination = Coordinate(**message.get("destination", {"lat": 0, "lng": 0}))
        algorithms = message.get("algorithms", ["dijkstra", "astar"])

        await manager.send_message(client_id, {
            "type": "started",
            "action": "compare",
            "algorithms": algorithms,
        })

        results = []
        for algo_name in algorithms:
            try:
                if algo_name in ["dijkstra", "astar"]:
                    algo = AlgorithmType(algo_name)
                    result = service.run_pathfinding(algo, origin, destination)
                elif algo_name == "rl":
                    result = service.run_rl(origin, destination, episodes=50)
                elif algo_name == "gnn":
                    result = service.run_gnn(origin, destination)
                else:
                    continue

                results.append({
                    "algorithm": result.algorithm,
                    "path_length": len(result.result.get("path", [])),
                    "execution_time_ms": result.execution_time_ms,
                })

                await manager.send_message(client_id, {
                    "type": "algorithm_complete",
                    "algorithm": result.algorithm,
                    "execution_time_ms": result.execution_time_ms,
                })

            except Exception as e:
                await manager.send_message(client_id, {
                    "type": "algorithm_error",
                    "algorithm": algo_name,
                    "error": str(e),
                })

        fastest = min(results, key=lambda x: x["execution_time_ms"]) if results else None

        await manager.send_message(client_id, {
            "type": "comparison_complete",
            "results": results,
            "winner": fastest["algorithm"] if fastest else None,
        })

    except Exception as e:
        await manager.send_message(client_id, {"type": "error", "message": str(e)})


@router.websocket("/live")
async def live_updates(websocket: WebSocket):
    """Simple WebSocket for live notifications."""
    await websocket.accept()
    client_id = f"live_{id(websocket)}"
    manager.active_connections[client_id] = websocket

    try:
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)

            if message.get("action") == "subscribe":
                topics = message.get("topics", [])
                for topic in topics:
                    manager.subscribe(client_id, topic)
                await websocket.send_json({
                    "type": "subscribed",
                    "topics": topics,
                })
            elif message.get("action") == "ping":
                await websocket.send_json({"type": "pong"})
            elif message.get("action") == "button_press":
                btn_id = message.get("button_id")
                state = message.get("state", "pressed")
                mqtt_service = getattr(websocket.app.state, 'mqtt_service', None)
                if mqtt_service:
                    mqtt_service.handle_buttons({"button_id": btn_id, "state": state})

    except WebSocketDisconnect:
        manager.disconnect(client_id)


@router.get("/connections")
async def get_connections():
    """Get current WebSocket connection count."""
    return {"active_connections": manager.connection_count}
