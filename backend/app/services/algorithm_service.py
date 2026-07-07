from typing import List, Dict, Any, Optional
import time
import asyncio
import networkx as nx

from app.models.schemas import (
    AlgorithmType,
    AlgorithmResult,
    Coordinate,
)
from app.algorithms.classical.dijkstra import dijkstra, DijkstraResult
from app.algorithms.classical.astar import astar, AStarResult
from app.algorithms.classical.mst import prim_mst, kruskal_mst, MSTResult
from app.algorithms.classical.tsp import tsp_nearest_neighbor, tsp_2opt, tsp_branch_and_bound, TSPResult
from app.algorithms.classical.graph_coloring import dsatur_coloring, ColoringResult
from app.algorithms.classical.knapsack import optimize_road_maintenance, KnapsackResult
from app.algorithms.ai.rl_router import rl_pathfinding, RLResult
from app.algorithms.ai.gnn_predictor import gnn_pathfinding, GNNResult
from app.utils.geo_utils import find_nearest_node, get_node_coordinates


class AlgorithmService:
    def __init__(self, graph: nx.MultiDiGraph, mqtt_service=None):
        self.graph = graph
        self.mqtt_service = mqtt_service

    def get_algorithm_info(self) -> Dict[str, Any]:
        """Get information about all available algorithms."""
        return {
            "classical": [
                {
                    "id": "dijkstra",
                    "name": "Dijkstra's Algorithm",
                    "category": "shortest_path",
                    "description": "Finds shortest path by exploring all directions equally",
                    "complexity": "O((V + E) log V)",
                    "optimal": True,
                    "available": True,
                },
                {
                    "id": "astar",
                    "name": "A* Search",
                    "category": "shortest_path",
                    "description": "Uses heuristic to guide search toward destination",
                    "complexity": "O(E)",
                    "optimal": True,
                    "available": True,
                },
                {
                    "id": "mst",
                    "name": "Minimum Spanning Tree",
                    "category": "optimization",
                    "description": "Finds tree connecting all nodes with minimum total weight",
                    "complexity": "O(E log V)",
                    "optimal": True,
                    "available": True,
                },
                {
                    "id": "tsp",
                    "name": "Traveling Salesman Problem",
                    "category": "optimization",
                    "description": "Finds shortest route visiting all specified nodes",
                    "complexity": "O(n²) heuristic",
                    "optimal": "Approximate",
                    "available": True,
                },
                {
                    "id": "graph_coloring",
                    "name": "Graph Coloring",
                    "category": "scheduling",
                    "description": "Assigns colors to nodes so no adjacent nodes share colors",
                    "complexity": "O(V + E)",
                    "optimal": "DSATUR heuristic",
                    "available": True,
                },
                {
                    "id": "knapsack",
                    "name": "Knapsack Problem",
                    "category": "optimization",
                    "description": "Optimizes road maintenance selection within budget",
                    "complexity": "O(nW)",
                    "optimal": True,
                    "available": True,
                },
            ],
            "ai": [
                {
                    "id": "rl",
                    "name": "Reinforcement Learning Router",
                    "category": "learning",
                    "description": "Q-Learning agent that learns routing through exploration",
                    "complexity": "O(episodes × steps)",
                    "optimal": "Approximate",
                    "available": True,
                },
                {
                    "id": "gnn",
                    "name": "Graph Neural Network",
                    "category": "prediction",
                    "description": "Message-passing GNN for path prediction",
                    "complexity": "O(layers × (V + E))",
                    "optimal": "Approximate",
                    "available": True,
                },
                {
                    "id": "traffic_control",
                    "name": "UCB + Skyline Traffic Control",
                    "category": "simulation",
                    "description": "Simulates multi-armed bandit traffic light scheduling across the city",
                    "complexity": "O(N²)",
                    "optimal": "Dynamic",
                    "available": True,
                },
            ],
        }

    def run_pathfinding(
        self,
        algorithm: AlgorithmType,
        origin: Coordinate,
        destination: Coordinate,
        record_steps: bool = False,
    ) -> AlgorithmResult:
        """Run a pathfinding algorithm."""
        start_time = time.perf_counter()

        origin_node, _ = find_nearest_node(
            self.graph, origin.lat, origin.lng
        )
        dest_node, _ = find_nearest_node(
            self.graph, destination.lat, destination.lng
        )

        steps = []
        result_data = {}

        if algorithm == AlgorithmType.DIJKSTRA:
            result: DijkstraResult = dijkstra(
                self.graph, origin_node, dest_node,
                record_steps=record_steps,
            )
            result_data = {
                "path": result.path,
                "distance_m": result.distance,
                "nodes_visited": result.visited_count,
                "path_length": len(result.path),
            }
            if record_steps:
                steps = []
                for s in result.steps:
                    s_dict = s.to_dict()
                    lat, lng = get_node_coordinates(self.graph, s.current_node)
                    s_dict["current_lat"] = lat
                    s_dict["current_lng"] = lng
                    steps.append(s_dict)

        elif algorithm == AlgorithmType.ASTAR:
            result: AStarResult = astar(
                self.graph, origin_node, dest_node,
                record_steps=record_steps,
            )
            result_data = {
                "path": result.path,
                "distance_m": result.distance,
                "nodes_visited": result.visited_count,
                "path_length": len(result.path),
            }
            if record_steps:
                steps = []
                for s in result.steps:
                    s_dict = s.to_dict()
                    lat, lng = get_node_coordinates(self.graph, s.current_node)
                    s_dict["current_lat"] = lat
                    s_dict["current_lng"] = lng
                    steps.append(s_dict)

        else:
            raise ValueError(f"Algorithm {algorithm} not supported for pathfinding")

        elapsed_ms = (time.perf_counter() - start_time) * 1000

        if result_data.get("path"):
            result_data["coordinates"] = [
                {"lat": lat, "lng": lng}
                for lat, lng in [
                    get_node_coordinates(self.graph, n)
                    for n in result_data["path"]
                ]
            ]

        return AlgorithmResult(
            algorithm=algorithm.value,
            result=result_data,
            execution_time_ms=elapsed_ms,
            steps=steps if record_steps else None,
            metrics={
                "efficiency": (
                    len(result_data.get("path", [])) / result_data.get("nodes_visited", 1)
                    if result_data.get("nodes_visited", 0) > 0 else 0
                ),
                "origin_node": origin_node,
                "destination_node": dest_node,
            },
        )

    def run_mst(
        self,
        algorithm: str = "prim",
        start_node: Optional[int] = None,
        max_nodes: int = 100,
        record_steps: bool = False,
    ) -> AlgorithmResult:
        """Run MST algorithm."""
        start_time = time.perf_counter()

        if algorithm == "kruskal":
            result: MSTResult = kruskal_mst(
                self.graph,
                record_steps=record_steps,
                max_nodes=max_nodes,
            )
        else:
            result: MSTResult = prim_mst(
                self.graph,
                start_node=start_node,
                record_steps=record_steps,
                max_nodes=max_nodes,
            )

        elapsed_ms = (time.perf_counter() - start_time) * 1000

        # Convert edges to coordinates
        edge_coords = []
        for u, v, w in result.edges:
            u_lat, u_lng = get_node_coordinates(self.graph, u)
            v_lat, v_lng = get_node_coordinates(self.graph, v)
            edge_coords.append({
                "from": {"lat": u_lat, "lng": u_lng, "node": u},
                "to": {"lat": v_lat, "lng": v_lng, "node": v},
                "weight": w,
            })

        return AlgorithmResult(
            algorithm=f"mst_{algorithm}",
            result={
                "edges": edge_coords,
                "total_weight": result.total_weight,
                "num_nodes": len(result.nodes),
                "num_edges": len(result.edges),
            },
            execution_time_ms=elapsed_ms,
            steps=[s.to_dict() for s in result.steps] if record_steps else None,
            metrics={"nodes_in_tree": len(result.nodes)},
        )

    def run_tsp(
        self,
        nodes: List[Coordinate],
        algorithm: str = "2opt",
        record_steps: bool = False,
    ) -> AlgorithmResult:
        """Run TSP algorithm on specified nodes."""
        start_time = time.perf_counter()

        # Convert coordinates to graph nodes
        graph_nodes = []
        for coord in nodes:
            node_id, _ = find_nearest_node(self.graph, coord.lat, coord.lng)
            if node_id not in graph_nodes:
                graph_nodes.append(node_id)

        if len(graph_nodes) < 2:
            return AlgorithmResult(
                algorithm="tsp",
                result={"error": "Need at least 2 distinct nodes"},
                execution_time_ms=0,
            )

        if algorithm == "nearest":
            result: TSPResult = tsp_nearest_neighbor(
                self.graph, graph_nodes,
                record_steps=record_steps,
            )
        elif algorithm == "branch_and_bound":
            result: TSPResult = tsp_branch_and_bound(
                self.graph, graph_nodes,
                record_steps=record_steps,
            )
        else:
            result: TSPResult = tsp_2opt(
                self.graph, graph_nodes,
                record_steps=record_steps,
            )

        elapsed_ms = (time.perf_counter() - start_time) * 1000

        # Convert path to coordinates
        path_coords = [
            {"lat": lat, "lng": lng, "node": node}
            for node in result.path
            for lat, lng in [get_node_coordinates(self.graph, node)]
        ]

        steps_data = None
        if record_steps and result.steps:
            steps_data = []
            for s in result.steps:
                s_dict = s.to_dict()
                if hasattr(s, 'current_node') and s.current_node is not None:
                    lat, lng = get_node_coordinates(self.graph, s.current_node)
                    s_dict["current_lat"] = lat
                    s_dict["current_lng"] = lng
                steps_data.append(s_dict)

        return AlgorithmResult(
            algorithm=f"tsp_{algorithm}",
            result={
                "path": result.path,
                "coordinates": path_coords,
                "total_distance": result.total_distance,
                "is_optimal": result.is_optimal,
            },
            execution_time_ms=elapsed_ms,
            steps=steps_data,
            metrics={"nodes_visited": result.nodes_visited},
        )

    def run_graph_coloring(
        self,
        max_nodes: int = 200,
        record_steps: bool = False,
    ) -> AlgorithmResult:
        """Run graph coloring algorithm."""
        start_time = time.perf_counter()

        result: ColoringResult = dsatur_coloring(
            self.graph,
            record_steps=record_steps,
            max_nodes=max_nodes,
        )

        elapsed_ms = (time.perf_counter() - start_time) * 1000

        # Convert to node coordinates with colors
        colored_nodes = []
        for node_id, color in result.coloring.items():
            lat, lng = get_node_coordinates(self.graph, node_id)
            colored_nodes.append({
                "node": node_id,
                "lat": lat,
                "lng": lng,
                "color": color,
            })

        return AlgorithmResult(
            algorithm="graph_coloring",
            result={
                "coloring": result.coloring,
                "colored_nodes": colored_nodes,
                "num_colors": result.num_colors,
                "is_valid": result.is_valid,
                "color_groups": result._get_color_groups(),
            },
            execution_time_ms=elapsed_ms,
            steps=[s.to_dict() for s in result.steps] if record_steps else None,
            metrics={
                "chromatic_number_upper": result.chromatic_number_upper,
                "nodes_colored": len(result.coloring),
            },
        )

    def run_knapsack(
        self,
        budget: float = 10000,
        max_edges: int = 50,
        algorithm: str = "dp",
        record_steps: bool = False,
    ) -> AlgorithmResult:
        """Run knapsack for road maintenance optimization."""
        start_time = time.perf_counter()

        result: KnapsackResult = optimize_road_maintenance(
            self.graph,
            budget=budget,
            algorithm=algorithm,
            max_edges=max_edges,
            record_steps=record_steps,
        )

        elapsed_ms = (time.perf_counter() - start_time) * 1000

        return AlgorithmResult(
            algorithm=f"knapsack_{algorithm}",
            result={
                "selected_items": [item.to_dict() for item in result.selected_items],
                "total_weight": result.total_weight,
                "total_value": result.total_value,
                "capacity_used": result.capacity_used,
                "num_selected": len(result.selected_items),
                "all_items": [item.to_dict() for item in result.all_items],
            },
            execution_time_ms=elapsed_ms,
            steps=[s.to_dict() for s in result.steps] if record_steps else None,
            metrics={
                "budget": budget,
                "efficiency": result.total_value / result.total_weight if result.total_weight > 0 else 0,
            },
        )

    def run_rl(
        self,
        origin: Coordinate,
        destination: Coordinate,
        episodes: int = 100,
        learning_rate: float = 0.1,
        record_steps: bool = False,
    ) -> AlgorithmResult:
        """Run Reinforcement Learning pathfinding."""
        start_time = time.perf_counter()

        origin_node, _ = find_nearest_node(self.graph, origin.lat, origin.lng)
        dest_node, _ = find_nearest_node(self.graph, destination.lat, destination.lng)

        result: RLResult = rl_pathfinding(
            self.graph,
            origin_node,
            dest_node,
            episodes=episodes,
            learning_rate=learning_rate,
            record_steps=record_steps,
        )

        elapsed_ms = (time.perf_counter() - start_time) * 1000

        # Convert path to coordinates
        path_coords = [
            {"lat": lat, "lng": lng, "node": node}
            for node in result.path
            for lat, lng in [get_node_coordinates(self.graph, node)]
        ]

        return AlgorithmResult(
            algorithm="rl_qlearning",
            result={
                "path": result.path,
                "coordinates": path_coords,
                "total_reward": result.total_reward,
                "episodes_trained": result.episodes_trained,
                "path_length": len(result.path),
            },
            execution_time_ms=elapsed_ms,
            steps=[s.to_dict() for s in result.steps] if record_steps else None,
            metrics={
                "final_epsilon": result.final_epsilon,
                "convergence": result.convergence_history[-10:] if result.convergence_history else [],
            },
        )

    def run_gnn(
        self,
        origin: Coordinate,
        destination: Coordinate,
        num_layers: int = 3,
        embedding_dim: int = 16,
        record_steps: bool = False,
    ) -> AlgorithmResult:
        """Run Graph Neural Network pathfinding."""
        start_time = time.perf_counter()

        origin_node, _ = find_nearest_node(self.graph, origin.lat, origin.lng)
        dest_node, _ = find_nearest_node(self.graph, destination.lat, destination.lng)

        result: GNNResult = gnn_pathfinding(
            self.graph,
            origin_node,
            dest_node,
            embedding_dim=embedding_dim,
            num_layers=num_layers,
            record_steps=record_steps,
        )

        elapsed_ms = (time.perf_counter() - start_time) * 1000

        # Convert path to coordinates
        path_coords = [
            {"lat": lat, "lng": lng, "node": node}
            for node in result.path
            for lat, lng in [get_node_coordinates(self.graph, node)]
        ]

        return AlgorithmResult(
            algorithm="gnn_pathfinding",
            result={
                "path": result.path,
                "coordinates": path_coords,
                "confidence": result.confidence,
                "path_length": len(result.path),
            },
            execution_time_ms=elapsed_ms,
            steps=[s.to_dict() for s in result.steps] if record_steps else None,
            metrics={
                "embeddings_computed": result.embeddings_computed,
                "layers_used": result.layers_used,
                "top_scores": dict(sorted(
                    result.node_scores.items(),
                    key=lambda x: x[1],
                    reverse=True
                )[:10]),
            },
        )

    def compare_pathfinding(
        self,
        origin: Coordinate,
        destination: Coordinate,
        algorithms: List[AlgorithmType],
    ) -> Dict[str, Any]:
        """Compare multiple algorithms on the same problem."""
        results = []

        for algo in algorithms:
            try:
                result = self.run_pathfinding(
                    algo, origin, destination,
                    record_steps=False,
                )
                results.append(result)
            except ValueError:
                continue

        if not results:
            return {"error": "No valid algorithms to compare"}

        fastest = min(results, key=lambda r: r.execution_time_ms)
        most_efficient = max(
            results,
            key=lambda r: r.metrics.get("efficiency", 0) if r.metrics else 0
        )

        return {
            "results": results,
            "winner_speed": fastest.algorithm,
            "winner_efficiency": most_efficient.algorithm,
            "comparison": {
                "algorithms_compared": len(results),
                "speed_difference_ms": (
                    max(r.execution_time_ms for r in results) -
                    min(r.execution_time_ms for r in results)
                ),
            },
        }

    def get_graph_metrics(self) -> Dict[str, Any]:
        """Get metrics about the graph for algorithm analysis."""
        return {
            "nodes": self.graph.number_of_nodes(),
            "edges": self.graph.number_of_edges(),
            "density": nx.density(self.graph),
            "is_strongly_connected": nx.is_strongly_connected(self.graph),
            "average_degree": (
                sum(dict(self.graph.degree()).values()) / self.graph.number_of_nodes()
            ),
        }

    async def run_with_streaming(
        self,
        algorithm: AlgorithmType,
        origin: Coordinate,
        destination: Coordinate,
        step_callback,
        delay_ms: int = 50,
    ):
        """Run algorithm with streaming steps via callback."""
        origin_node, _ = find_nearest_node(self.graph, origin.lat, origin.lng)
        dest_node, _ = find_nearest_node(self.graph, destination.lat, destination.lng)

        if algorithm == AlgorithmType.DIJKSTRA:
            result = dijkstra(
                self.graph, origin_node, dest_node,
                record_steps=True,
            )
            steps = result.steps
        elif algorithm == AlgorithmType.ASTAR:
            result = astar(
                self.graph, origin_node, dest_node,
                record_steps=True,
            )
            steps = result.steps
        else:
            return

        total_steps = len(steps)

        for i, step in enumerate(steps):
            step_data = step.to_dict()
            step_data["step_number"] = i + 1
            step_data["total_steps"] = total_steps
            step_data["progress"] = (i + 1) / total_steps

            lat, lng = get_node_coordinates(self.graph, step.current_node)
            step_data["current_lat"] = lat
            step_data["current_lng"] = lng

            await step_callback(step_data)
            
            # Emit physical trigger if evaluating Node 5
            if self.mqtt_service and current == 5:
                # Trigger physical Node 5 LEDs
                self.mqtt_service.client.publish("city/led/zone_a/led-1", json.dumps({"color": "blue"}))
                self.mqtt_service.client.publish("city/control/tft", json.dumps({"line1": f"Algo: {algorithm.value}", "line2": "Evaluating N-5"}))
                
            await asyncio.sleep(delay_ms / 1000)

        await step_callback({
            "type": "complete",
            "path": result.path if hasattr(result, 'path') else [],
            "distance": result.distance if hasattr(result, 'distance') else 0,
            "total_visited": result.visited_count if hasattr(result, 'visited_count') else 0,
        })
