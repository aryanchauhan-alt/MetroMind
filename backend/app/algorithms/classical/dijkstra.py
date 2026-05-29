import heapq
from typing import List, Dict, Tuple, Optional
from dataclasses import dataclass, field
import networkx as nx


@dataclass
class DijkstraStep:
    """Represents a single step in Dijkstra's algorithm."""
    current_node: int
    current_distance: float
    visited: List[int]
    distances: Dict[int, float]
    previous: Dict[int, Optional[int]]
    frontier: List[int]

    def to_dict(self) -> dict:
        return {
            "current_node": self.current_node,
            "current_distance": self.current_distance,
            "visited": self.visited.copy(),
            "frontier": self.frontier.copy(),
            "visited_count": len(self.visited),
            "distances": {str(k): v for k, v in self.distances.items()},
            "previous": {str(k): v for k, v in self.previous.items() if v is not None},
        }


@dataclass
class DijkstraResult:
    """Result of Dijkstra's algorithm."""
    path: List[int]
    distance: float
    visited_count: int
    steps: List[DijkstraStep] = field(default_factory=list)

    def to_dict(self) -> dict:
        return {
            "path": self.path,
            "distance": self.distance,
            "visited_count": self.visited_count,
            "steps": [s.to_dict() for s in self.steps],
        }


def dijkstra(
    graph: nx.MultiDiGraph,
    source: int,
    target: int,
    weight: str = "length",
    record_steps: bool = True,
) -> DijkstraResult:
    """
    Dijkstra's shortest path algorithm with step recording.

    Args:
        graph: NetworkX graph
        source: Starting node ID
        target: Destination node ID
        weight: Edge attribute to use as weight
        record_steps: Whether to record steps for visualization

    Returns:
        DijkstraResult with path, distance, and steps
    """
    distances: Dict[int, float] = {source: 0}
    previous: Dict[int, Optional[int]] = {source: None}
    visited: List[int] = []
    steps: List[DijkstraStep] = []

    # Priority queue: (distance, node_id)
    pq: List[Tuple[float, int]] = [(0, source)]

    while pq:
        current_dist, current_node = heapq.heappop(pq)

        if current_node in visited:
            continue

        visited.append(current_node)

        # Record step
        if record_steps:
            frontier = [n for _, n in pq if n not in visited]
            steps.append(DijkstraStep(
                current_node=current_node,
                current_distance=current_dist,
                visited=visited.copy(),
                distances=distances.copy(),
                previous=previous.copy(),
                frontier=frontier,
            ))

        # Found target
        if current_node == target:
            break

        # Explore neighbors
        for neighbor in graph.neighbors(current_node):
            if neighbor in visited:
                continue

            edge_data = graph.get_edge_data(current_node, neighbor)
            if not edge_data:
                continue

            # Get first edge (for multigraph)
            first_edge = list(edge_data.values())[0]
            edge_weight = first_edge.get(weight, 1)

            new_dist = current_dist + edge_weight

            if neighbor not in distances or new_dist < distances[neighbor]:
                distances[neighbor] = new_dist
                previous[neighbor] = current_node
                heapq.heappush(pq, (new_dist, neighbor))

    # Reconstruct path
    path = _reconstruct_path(previous, source, target)
    final_distance = distances.get(target, float("inf"))

    return DijkstraResult(
        path=path,
        distance=final_distance,
        visited_count=len(visited),
        steps=steps if record_steps else [],
    )


def _reconstruct_path(
    previous: Dict[int, Optional[int]],
    source: int,
    target: int,
) -> List[int]:
    """Reconstruct path from previous pointers."""
    if target not in previous:
        return []

    path = []
    current = target

    while current is not None:
        path.append(current)
        current = previous.get(current)

    path.reverse()
    return path if path and path[0] == source else []


def dijkstra_all_pairs(
    graph: nx.MultiDiGraph,
    sources: List[int],
    weight: str = "length",
) -> Dict[int, Dict[int, float]]:
    """
    Compute shortest distances from multiple sources to all nodes.
    Useful for TSP and other multi-point algorithms.
    """
    result = {}

    for source in sources:
        distances = {}
        pq = [(0, source)]

        while pq:
            dist, node = heapq.heappop(pq)

            if node in distances:
                continue

            distances[node] = dist

            for neighbor in graph.neighbors(node):
                if neighbor in distances:
                    continue

                edge_data = graph.get_edge_data(node, neighbor)
                if edge_data:
                    first_edge = list(edge_data.values())[0]
                    edge_weight = first_edge.get(weight, 1)
                    heapq.heappush(pq, (dist + edge_weight, neighbor))

        result[source] = distances

    return result
