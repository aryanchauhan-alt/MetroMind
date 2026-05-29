import heapq
import math
from typing import List, Dict, Tuple, Optional, Callable
from dataclasses import dataclass, field
import networkx as nx


@dataclass
class AStarStep:
    """Represents a single step in A* algorithm."""
    current_node: int
    g_score: float  # Actual cost from start
    f_score: float  # g + heuristic
    visited: List[int]
    frontier: List[int]
    g_scores: Dict[int, float] = field(default_factory=dict)
    f_scores: Dict[int, float] = field(default_factory=dict)

    def to_dict(self) -> dict:
        # Compute heuristic per node: h = f - g
        h_scores = {}
        for nid in self.g_scores:
            g = self.g_scores.get(nid, 0)
            f = self.f_scores.get(nid, g)
            h_scores[str(nid)] = round(f - g, 2)
        return {
            "current_node": self.current_node,
            "g_score": self.g_score,
            "f_score": self.f_score,
            "h_score": round(self.f_score - self.g_score, 2),
            "visited": self.visited.copy(),
            "frontier": self.frontier.copy(),
            "visited_count": len(self.visited),
            "distances": {str(k): v for k, v in self.g_scores.items()},
            "h_scores": h_scores,
        }


@dataclass
class AStarResult:
    """Result of A* algorithm."""
    path: List[int]
    distance: float
    visited_count: int
    steps: List[AStarStep] = field(default_factory=list)

    def to_dict(self) -> dict:
        return {
            "path": self.path,
            "distance": self.distance,
            "visited_count": self.visited_count,
            "steps": [s.to_dict() for s in self.steps],
        }


def haversine_heuristic(
    graph: nx.MultiDiGraph,
    node: int,
    target: int,
) -> float:
    """
    Haversine distance heuristic for A*.
    Returns straight-line distance in meters.
    """
    node_data = graph.nodes[node]
    target_data = graph.nodes[target]

    lat1, lon1 = math.radians(node_data["y"]), math.radians(node_data["x"])
    lat2, lon2 = math.radians(target_data["y"]), math.radians(target_data["x"])

    dlat = lat2 - lat1
    dlon = lon2 - lon1

    a = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2) ** 2
    c = 2 * math.asin(math.sqrt(a))

    # Earth's radius in meters
    return 6371000 * c


def euclidean_heuristic(
    graph: nx.MultiDiGraph,
    node: int,
    target: int,
) -> float:
    """
    Euclidean distance heuristic scaled for micro-graph (x,y in 0-1 range, weights ~10-25).
    """
    node_data = graph.nodes[node]
    target_data = graph.nodes[target]
    dx = node_data.get("x", 0) - target_data.get("x", 0)
    dy = node_data.get("y", 0) - target_data.get("y", 0)
    # Scale: distance between adjacent nodes (0.3 apart) should be ~10 (min edge weight)
    return math.sqrt(dx * dx + dy * dy) * 33.0


def _detect_micro_graph(graph: nx.MultiDiGraph) -> bool:
    """Detect if this is a micro grid graph (small IDs, x/y coords in 0-1 range)."""
    if graph.number_of_nodes() <= 20:
        sample_node = list(graph.nodes(data=True))[0][1]
        x = sample_node.get("x", 999)
        return 0 <= x <= 1
    return False


def astar(
    graph: nx.MultiDiGraph,
    source: int,
    target: int,
    weight: str = "length",
    heuristic: Optional[Callable] = None,
    record_steps: bool = True,
) -> AStarResult:
    """
    A* shortest path algorithm with step recording.

    Args:
        graph: NetworkX graph
        source: Starting node ID
        target: Destination node ID
        weight: Edge attribute to use as weight
        heuristic: Heuristic function (default: auto-detect)
        record_steps: Whether to record steps for visualization

    Returns:
        AStarResult with path, distance, and steps
    """
    if heuristic is None:
        if _detect_micro_graph(graph):
            heuristic = lambda n: euclidean_heuristic(graph, n, target)
        else:
            heuristic = lambda n: haversine_heuristic(graph, n, target)

    # g_score: actual cost from start to node
    g_score: Dict[int, float] = {source: 0}

    # f_score: g_score + heuristic
    f_score: Dict[int, float] = {source: heuristic(source)}

    previous: Dict[int, Optional[int]] = {source: None}
    visited: List[int] = []
    steps: List[AStarStep] = []

    # Priority queue: (f_score, counter, node_id)
    # Counter breaks ties consistently
    counter = 0
    open_set: List[Tuple[float, int, int]] = [(f_score[source], counter, source)]
    open_set_nodes = {source}

    while open_set:
        current_f, _, current_node = heapq.heappop(open_set)

        if current_node in visited:
            continue

        open_set_nodes.discard(current_node)
        visited.append(current_node)

        # Record step
        if record_steps:
            frontier = list(open_set_nodes)
            steps.append(AStarStep(
                current_node=current_node,
                g_score=g_score[current_node],
                f_score=current_f,
                visited=visited.copy(),
                frontier=frontier,
                g_scores=g_score.copy(),
                f_scores=f_score.copy(),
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

            first_edge = list(edge_data.values())[0]
            edge_weight = first_edge.get(weight, 1)

            tentative_g = g_score[current_node] + edge_weight

            if neighbor not in g_score or tentative_g < g_score[neighbor]:
                previous[neighbor] = current_node
                g_score[neighbor] = tentative_g
                f = tentative_g + heuristic(neighbor)
                f_score[neighbor] = f

                if neighbor not in open_set_nodes:
                    counter += 1
                    heapq.heappush(open_set, (f, counter, neighbor))
                    open_set_nodes.add(neighbor)

    # Reconstruct path
    path = _reconstruct_path(previous, source, target)
    final_distance = g_score.get(target, float("inf"))

    return AStarResult(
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


def bidirectional_astar(
    graph: nx.MultiDiGraph,
    source: int,
    target: int,
    weight: str = "length",
) -> AStarResult:
    """
    Bidirectional A* for potentially faster pathfinding.
    Searches from both ends and meets in the middle.
    """
    # Forward search
    g_forward: Dict[int, float] = {source: 0}
    prev_forward: Dict[int, Optional[int]] = {source: None}
    visited_forward: set = set()

    # Backward search (on reversed graph)
    g_backward: Dict[int, float] = {target: 0}
    prev_backward: Dict[int, Optional[int]] = {target: None}
    visited_backward: set = set()

    def h_forward(n):
        return haversine_heuristic(graph, n, target)

    def h_backward(n):
        return haversine_heuristic(graph, n, source)

    counter = 0
    pq_forward = [(h_forward(source), counter, source)]
    pq_backward = [(h_backward(target), counter + 1, target)]
    counter += 2

    best_path_length = float("inf")
    meeting_node = None

    while pq_forward and pq_backward:
        # Expand forward
        if pq_forward:
            _, _, node_f = heapq.heappop(pq_forward)

            if node_f not in visited_forward:
                visited_forward.add(node_f)

                if node_f in visited_backward:
                    path_len = g_forward[node_f] + g_backward[node_f]
                    if path_len < best_path_length:
                        best_path_length = path_len
                        meeting_node = node_f

                for neighbor in graph.neighbors(node_f):
                    if neighbor not in visited_forward:
                        edge_data = graph.get_edge_data(node_f, neighbor)
                        if edge_data:
                            first_edge = list(edge_data.values())[0]
                            w = first_edge.get(weight, 1)
                            new_g = g_forward[node_f] + w

                            if neighbor not in g_forward or new_g < g_forward[neighbor]:
                                g_forward[neighbor] = new_g
                                prev_forward[neighbor] = node_f
                                f = new_g + h_forward(neighbor)
                                counter += 1
                                heapq.heappush(pq_forward, (f, counter, neighbor))

        # Expand backward
        if pq_backward:
            _, _, node_b = heapq.heappop(pq_backward)

            if node_b not in visited_backward:
                visited_backward.add(node_b)

                if node_b in visited_forward:
                    path_len = g_forward[node_b] + g_backward[node_b]
                    if path_len < best_path_length:
                        best_path_length = path_len
                        meeting_node = node_b

                for neighbor in graph.predecessors(node_b):
                    if neighbor not in visited_backward:
                        edge_data = graph.get_edge_data(neighbor, node_b)
                        if edge_data:
                            first_edge = list(edge_data.values())[0]
                            w = first_edge.get(weight, 1)
                            new_g = g_backward[node_b] + w

                            if neighbor not in g_backward or new_g < g_backward[neighbor]:
                                g_backward[neighbor] = new_g
                                prev_backward[neighbor] = node_b
                                f = new_g + h_backward(neighbor)
                                counter += 1
                                heapq.heappush(pq_backward, (f, counter, neighbor))

        # Early termination check
        if meeting_node and pq_forward and pq_backward:
            min_f = min(pq_forward[0][0], pq_backward[0][0])
            if min_f >= best_path_length:
                break

    if meeting_node is None:
        return AStarResult(path=[], distance=float("inf"), visited_count=0)

    # Reconstruct path
    path_forward = []
    node = meeting_node
    while node is not None:
        path_forward.append(node)
        node = prev_forward.get(node)
    path_forward.reverse()

    path_backward = []
    node = prev_backward.get(meeting_node)
    while node is not None:
        path_backward.append(node)
        node = prev_backward.get(node)

    full_path = path_forward + path_backward

    return AStarResult(
        path=full_path,
        distance=best_path_length,
        visited_count=len(visited_forward) + len(visited_backward),
        steps=[],
    )
