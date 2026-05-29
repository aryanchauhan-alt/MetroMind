"""
Traveling Salesman Problem algorithms.
Used for: Delivery route optimization, visiting multiple locations
"""

import itertools
from typing import List, Dict, Tuple, Optional
from dataclasses import dataclass, field
import networkx as nx
import heapq

from app.algorithms.classical.dijkstra import dijkstra_all_pairs


@dataclass
class TSPStep:
    """Represents a single step in TSP solving."""
    current_path: List[int]
    current_distance: float
    best_path: List[int]
    best_distance: float
    nodes_remaining: List[int]
    action: str  # "visit", "backtrack", "complete"

    def to_dict(self) -> dict:
        return {
            "current_path": self.current_path.copy(),
            "current_distance": self.current_distance,
            "best_path": self.best_path.copy(),
            "best_distance": self.best_distance,
            "nodes_remaining": self.nodes_remaining.copy(),
            "action": self.action,
            "path_length": len(self.current_path),
        }


@dataclass
class TSPResult:
    """Result of TSP algorithm."""
    path: List[int]
    total_distance: float
    is_optimal: bool
    nodes_visited: int
    steps: List[TSPStep] = field(default_factory=list)

    def to_dict(self) -> dict:
        return {
            "path": self.path,
            "total_distance": self.total_distance,
            "is_optimal": self.is_optimal,
            "nodes_visited": self.nodes_visited,
            "steps": [s.to_dict() for s in self.steps],
        }


def tsp_bruteforce(
    graph: nx.MultiDiGraph,
    nodes: List[int],
    weight: str = "length",
    record_steps: bool = True,
) -> TSPResult:
    """
    Brute force TSP solver for small number of nodes.
    Tries all permutations to find optimal solution.
    Max recommended: 10 nodes (10! = 3.6M permutations)
    """
    if len(nodes) > 10:
        return tsp_nearest_neighbor(graph, nodes, weight, record_steps)

    # Precompute shortest paths between all pairs
    dist_matrix = _compute_distance_matrix(graph, nodes, weight)

    best_path = None
    best_distance = float("inf")
    steps: List[TSPStep] = []
    nodes_checked = 0

    start = nodes[0]
    other_nodes = nodes[1:]

    for perm in itertools.permutations(other_nodes):
        path = [start] + list(perm) + [start]
        distance = _calculate_tour_distance(path, dist_matrix)
        nodes_checked += 1

        if distance < best_distance:
            best_distance = distance
            best_path = path

            if record_steps:
                steps.append(TSPStep(
                    current_path=path,
                    current_distance=distance,
                    best_path=best_path.copy(),
                    best_distance=best_distance,
                    nodes_remaining=[],
                    action="complete",
                ))

    return TSPResult(
        path=best_path or nodes,
        total_distance=best_distance,
        is_optimal=True,
        nodes_visited=nodes_checked,
        steps=steps if record_steps else [],
    )


def tsp_nearest_neighbor(
    graph: nx.MultiDiGraph,
    nodes: List[int],
    weight: str = "length",
    record_steps: bool = True,
) -> TSPResult:
    """
    Nearest neighbor heuristic for TSP.
    Greedy approach: always visit the closest unvisited node.
    Fast but not optimal (typically within 25% of optimal).
    """
    dist_matrix = _compute_distance_matrix(graph, nodes, weight)

    start = nodes[0]
    current = start
    path = [start]
    total_distance = 0.0
    unvisited = set(nodes[1:])
    steps: List[TSPStep] = []

    if record_steps:
        steps.append(TSPStep(
            current_path=[start],
            current_distance=0,
            best_path=[start],
            best_distance=0,
            nodes_remaining=list(unvisited),
            action="visit",
        ))

    while unvisited:
        nearest = None
        nearest_dist = float("inf")

        for node in unvisited:
            dist = dist_matrix.get((current, node), float("inf"))
            if dist < nearest_dist:
                nearest_dist = dist
                nearest = node

        if nearest is None:
            break

        path.append(nearest)
        total_distance += nearest_dist
        unvisited.remove(nearest)
        current = nearest

        if record_steps:
            steps.append(TSPStep(
                current_path=path.copy(),
                current_distance=total_distance,
                best_path=path.copy(),
                best_distance=total_distance,
                nodes_remaining=list(unvisited),
                action="visit",
            ))

    # Return to start
    return_dist = dist_matrix.get((current, start), 0)
    total_distance += return_dist
    path.append(start)

    if record_steps:
        steps.append(TSPStep(
            current_path=path.copy(),
            current_distance=total_distance,
            best_path=path.copy(),
            best_distance=total_distance,
            nodes_remaining=[],
            action="complete",
        ))

    return TSPResult(
        path=path,
        total_distance=total_distance,
        is_optimal=False,
        nodes_visited=len(nodes),
        steps=steps if record_steps else [],
    )


def tsp_2opt(
    graph: nx.MultiDiGraph,
    nodes: List[int],
    weight: str = "length",
    record_steps: bool = True,
    max_iterations: int = 100,
) -> TSPResult:
    """
    2-opt improvement heuristic for TSP.
    Starts with nearest neighbor solution and improves by swapping edges.
    """
    # Start with nearest neighbor solution
    initial = tsp_nearest_neighbor(graph, nodes, weight, record_steps=False)
    path = initial.path[:-1]  # Remove return to start
    dist_matrix = _compute_distance_matrix(graph, nodes, weight)

    steps: List[TSPStep] = []
    improved = True
    iterations = 0

    while improved and iterations < max_iterations:
        improved = False
        iterations += 1

        for i in range(1, len(path) - 1):
            for j in range(i + 1, len(path)):
                # Calculate current distance
                d1 = dist_matrix.get((path[i - 1], path[i]), 0)
                d2 = dist_matrix.get((path[j], path[(j + 1) % len(path)]), 0)

                # Calculate new distance after swap
                d3 = dist_matrix.get((path[i - 1], path[j]), 0)
                d4 = dist_matrix.get((path[i], path[(j + 1) % len(path)]), 0)

                if d3 + d4 < d1 + d2:
                    # Reverse segment between i and j
                    path[i:j + 1] = reversed(path[i:j + 1])
                    improved = True

                    if record_steps:
                        tour = path + [path[0]]
                        tour_dist = _calculate_tour_distance(tour, dist_matrix)
                        steps.append(TSPStep(
                            current_path=tour,
                            current_distance=tour_dist,
                            best_path=tour,
                            best_distance=tour_dist,
                            nodes_remaining=[],
                            action="visit",
                        ))

    # Complete the tour
    path.append(path[0])
    total_distance = _calculate_tour_distance(path, dist_matrix)

    if record_steps:
        steps.append(TSPStep(
            current_path=path,
            current_distance=total_distance,
            best_path=path,
            best_distance=total_distance,
            nodes_remaining=[],
            action="complete",
        ))

    return TSPResult(
        path=path,
        total_distance=total_distance,
        is_optimal=False,
        nodes_visited=iterations,
        steps=steps if record_steps else [],
    )


def tsp_branch_and_bound(
    graph: nx.MultiDiGraph,
    nodes: List[int],
    weight: str = "length",
    record_steps: bool = True,
) -> TSPResult:
    """
    Branch and Bound algorithm for TSP using reduced cost matrix.
    Optimal for small/medium graphs.
    """
    if len(nodes) > 12:
        return tsp_nearest_neighbor(graph, nodes, weight, record_steps)

    dist_matrix_raw = _compute_distance_matrix(graph, nodes, weight)
    n = len(nodes)
    
    # Initialize matrix with infinity
    dist = [[float('inf')] * n for _ in range(n)]
    for i in range(n):
        for j in range(n):
            if i != j:
                dist[i][j] = dist_matrix_raw.get((nodes[i], nodes[j]), float('inf'))

    def reduce_matrix(mat):
        cost = 0
        reduced = [row[:] for row in mat]
        
        # Row reduction
        for i in range(n):
            min_val = min(reduced[i])
            if min_val != float('inf') and min_val > 0:
                cost += min_val
                for j in range(n):
                    if reduced[i][j] != float('inf'):
                        reduced[i][j] -= min_val
                        
        # Col reduction
        for j in range(n):
            min_val = min(reduced[i][j] for i in range(n))
            if min_val != float('inf') and min_val > 0:
                cost += min_val
                for i in range(n):
                    if reduced[i][j] != float('inf'):
                        reduced[i][j] -= min_val
                        
        return reduced, cost

    steps: List[TSPStep] = []
    
    initial_mat, initial_bound = reduce_matrix(dist)
    
    # Priority Queue: (bound, level, path, current_matrix)
    pq = []
    heapq.heappush(pq, (initial_bound, 0, [0], initial_mat))
    
    best_cost = float('inf')
    best_path = None
    nodes_checked = 0

    if record_steps:
        steps.append(TSPStep(
            current_path=[nodes[0]],
            current_distance=0,
            best_path=[nodes[0]],
            best_distance=float('inf'),
            nodes_remaining=[nodes[i] for i in range(1, n)],
            action="visit",
        ))

    while pq:
        bound, level, path, mat = heapq.heappop(pq)
        nodes_checked += 1
        
        if bound >= best_cost:
            continue
            
        u = path[-1]
        
        if level == n - 1:
            path.append(0)
            if bound < best_cost:
                best_cost = bound
                best_path = path[:]
                if record_steps:
                    mapped_path = [nodes[i] for i in path]
                    steps.append(TSPStep(
                        current_path=mapped_path,
                        current_distance=bound,
                        best_path=mapped_path,
                        best_distance=best_cost,
                        nodes_remaining=[],
                        action="complete",
                    ))
            continue
            
        for v in range(n):
            if v not in path:
                new_path = path + [v]
                new_mat = [row[:] for row in mat]
                
                # Set row u and col v to inf
                for k in range(n):
                    new_mat[u][k] = float('inf')
                    new_mat[k][v] = float('inf')
                
                # Prevent premature cycle
                new_mat[v][0] = float('inf')
                
                reduced_mat, reduction_cost = reduce_matrix(new_mat)
                child_bound = bound + mat[u][v] + reduction_cost
                
                if child_bound < best_cost:
                    heapq.heappush(pq, (child_bound, level + 1, new_path, reduced_mat))
                    
                    if record_steps and nodes_checked < 50: # Limit step recording for perf
                        mapped_path = [nodes[i] for i in new_path]
                        rem = [nodes[i] for i in range(n) if i not in new_path]
                        steps.append(TSPStep(
                            current_path=mapped_path,
                            current_distance=child_bound,
                            best_path=[nodes[i] for i in best_path] if best_path else mapped_path,
                            best_distance=best_cost,
                            nodes_remaining=rem,
                            action="visit",
                        ))

    mapped_best = [nodes[i] for i in best_path] if best_path else nodes
    
    return TSPResult(
        path=mapped_best,
        total_distance=best_cost,
        is_optimal=True,
        nodes_visited=nodes_checked,
        steps=steps if record_steps else [],
    )


def _compute_distance_matrix(
    graph: nx.MultiDiGraph,
    nodes: List[int],
    weight: str = "length",
) -> Dict[Tuple[int, int], float]:
    """Compute shortest path distances between all pairs of nodes."""
    dist_matrix = {}
    all_distances = dijkstra_all_pairs(graph, nodes, weight)

    for i, source in enumerate(nodes):
        for j, target in enumerate(nodes):
            if i != j:
                dist = all_distances.get(source, {}).get(target, float("inf"))
                dist_matrix[(source, target)] = dist

    return dist_matrix


def _calculate_tour_distance(
    path: List[int],
    dist_matrix: Dict[Tuple[int, int], float],
) -> float:
    """Calculate total distance of a tour."""
    total = 0.0
    for i in range(len(path) - 1):
        total += dist_matrix.get((path[i], path[i + 1]), float("inf"))
    return total
