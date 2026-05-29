from typing import List, Optional, Dict, Any
import time
import networkx as nx

from app.models.schemas import (
    RouteRequest,
    RouteResponse,
    RouteStep,
    Coordinate,
    AlgorithmType,
    AlgorithmResult,
)
from app.algorithms.classical.dijkstra import dijkstra, DijkstraResult
from app.algorithms.classical.astar import astar, bidirectional_astar, AStarResult
from app.utils.geo_utils import (
    find_nearest_node,
    get_node_coordinates,
    path_to_coordinates,
    calculate_path_length,
    calculate_path_travel_time,
)


class RoutingService:
    def __init__(self, graph: nx.MultiDiGraph):
        self.graph = graph

    def find_route(
        self,
        request: RouteRequest,
        record_steps: bool = False,
    ) -> RouteResponse:
        """Find a route using the specified algorithm."""
        start_time = time.perf_counter()

        # Snap coordinates to nearest graph nodes
        origin_node, _ = find_nearest_node(
            self.graph, request.origin.lat, request.origin.lng
        )
        dest_node, _ = find_nearest_node(
            self.graph, request.destination.lat, request.destination.lng
        )

        if origin_node == dest_node:
            return self._empty_response(request.algorithm.value, 0)

        # Apply edge overrides
        original_weights = {}
        if request.edge_overrides:
            for edge_key, override_data in request.edge_overrides.items():
                try:
                    u, v = map(int, edge_key.split('-'))
                    if self.graph.has_edge(u, v):
                        # Store original
                        original_weights[(u, v)] = self.graph[u][v][0].get('length', 10)
                        # Apply new
                        self.graph[u][v][0]['length'] = override_data.get('weight', 999999)
                except Exception as e:
                    print(f"Failed to apply override {edge_key}: {e}")

        try:
            # Run the selected algorithm
            if request.algorithm == AlgorithmType.DIJKSTRA:
                result = self._run_dijkstra(origin_node, dest_node, record_steps)
            elif request.algorithm == AlgorithmType.ASTAR:
                result = self._run_astar(origin_node, dest_node, record_steps)
            elif request.algorithm == AlgorithmType.BFS or request.algorithm == AlgorithmType.DFS:
                # Fallback to dijkstra for visualization purposes on map
                result = self._run_dijkstra(origin_node, dest_node, record_steps)
            else:
                result = self._run_dijkstra(origin_node, dest_node, record_steps)
        finally:
            # Revert overrides
            for (u, v), original_weight in original_weights.items():
                self.graph[u][v][0]['length'] = original_weight

        elapsed_ms = (time.perf_counter() - start_time) * 1000

        if not result["path"]:
            return self._empty_response(request.algorithm.value, elapsed_ms)

        # Convert path to coordinates
        coordinates = [
            Coordinate(lat=lat, lng=lng)
            for lat, lng in path_to_coordinates(self.graph, result["path"])
        ]

        # Build route steps for visualization — pass through raw algorithm step dicts
        steps = None
        if record_steps and result.get("steps"):
            steps = self._build_route_steps(result["steps"])

        return RouteResponse(
            path=result["path"],
            coordinates=coordinates,
            distance=result["distance"],
            duration_ms=elapsed_ms,
            algorithm=request.algorithm.value,
            steps=steps,
            algorithm_steps=result.get("steps") if record_steps else None,
        )

    def _run_dijkstra(
        self,
        origin: int,
        destination: int,
        record_steps: bool,
    ) -> Dict[str, Any]:
        """Execute Dijkstra's algorithm."""
        result: DijkstraResult = dijkstra(
            self.graph,
            origin,
            destination,
            weight="length",
            record_steps=record_steps,
        )

        return {
            "path": result.path,
            "distance": result.distance,
            "visited_count": result.visited_count,
            "steps": [s.to_dict() for s in result.steps] if record_steps else [],
        }

    def _run_astar(
        self,
        origin: int,
        destination: int,
        record_steps: bool,
    ) -> Dict[str, Any]:
        """Execute A* algorithm."""
        result: AStarResult = astar(
            self.graph,
            origin,
            destination,
            weight="length",
            record_steps=record_steps,
        )

        return {
            "path": result.path,
            "distance": result.distance,
            "visited_count": result.visited_count,
            "steps": [s.to_dict() for s in result.steps] if record_steps else [],
        }

    def _build_route_steps(
        self,
        algorithm_steps: List[Dict[str, Any]],
    ) -> List[RouteStep]:
        """Convert algorithm steps to RouteSteps with coordinates."""
        route_steps = []

        for step in algorithm_steps:
            node_id = step["current_node"]
            lat, lng = get_node_coordinates(self.graph, node_id)

            route_steps.append(RouteStep(
                node_id=node_id,
                lat=lat,
                lng=lng,
                visited=step["visited"],
                current_distance=step.get("current_distance", step.get("g_score", 0)),
            ))

        return route_steps

    def _empty_response(self, algorithm: str, duration_ms: float) -> RouteResponse:
        """Return an empty route response."""
        return RouteResponse(
            path=[],
            coordinates=[],
            distance=0,
            duration_ms=duration_ms,
            algorithm=algorithm,
            steps=None,
        )

    def compare_algorithms(
        self,
        origin_lat: float,
        origin_lng: float,
        dest_lat: float,
        dest_lng: float,
        algorithms: List[AlgorithmType],
    ) -> Dict[str, Any]:
        """Compare multiple routing algorithms."""
        origin_node, _ = find_nearest_node(self.graph, origin_lat, origin_lng)
        dest_node, _ = find_nearest_node(self.graph, dest_lat, dest_lng)

        results = []

        for algo in algorithms:
            start_time = time.perf_counter()

            if algo == AlgorithmType.DIJKSTRA:
                result = dijkstra(
                    self.graph, origin_node, dest_node,
                    record_steps=False,
                )
                visited = result.visited_count
                distance = result.distance
                path = result.path

            elif algo == AlgorithmType.ASTAR:
                result = astar(
                    self.graph, origin_node, dest_node,
                    record_steps=False,
                )
                visited = result.visited_count
                distance = result.distance
                path = result.path

            else:
                continue

            elapsed_ms = (time.perf_counter() - start_time) * 1000

            results.append(AlgorithmResult(
                algorithm=algo.value,
                result={
                    "path_length": len(path),
                    "distance_m": distance,
                    "nodes_visited": visited,
                },
                execution_time_ms=elapsed_ms,
                metrics={
                    "efficiency": len(path) / visited if visited > 0 else 0,
                },
            ))

        # Determine winner (fastest execution)
        winner = min(results, key=lambda r: r.execution_time_ms).algorithm

        return {
            "results": results,
            "winner": winner,
            "comparison_metrics": {
                "origin_node": origin_node,
                "destination_node": dest_node,
            },
        }

    def get_route_details(self, path: List[int]) -> Dict[str, Any]:
        """Get detailed information about a route."""
        if not path:
            return {"error": "Empty path"}

        total_length = calculate_path_length(self.graph, path)
        total_time = calculate_path_travel_time(self.graph, path)

        street_names = []
        for i in range(len(path) - 1):
            edge_data = self.graph.get_edge_data(path[i], path[i + 1])
            if edge_data:
                first_edge = list(edge_data.values())[0]
                name = first_edge.get("name", "Unnamed Road")
                if name and (not street_names or street_names[-1] != name):
                    street_names.append(name)

        return {
            "total_length_m": total_length,
            "total_time_s": total_time,
            "num_nodes": len(path),
            "street_names": street_names,
        }
