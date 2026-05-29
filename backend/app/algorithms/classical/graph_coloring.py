"""
Graph Coloring algorithms.
Used for: Scheduling, resource allocation, traffic signal timing
"""

from typing import List, Dict, Set, Optional
from dataclasses import dataclass, field
import networkx as nx


@dataclass
class ColoringStep:
    """Represents a single step in graph coloring."""
    current_node: int
    assigned_color: int
    coloring: Dict[int, int]
    available_colors: List[int]
    conflicts: List[int]

    def to_dict(self) -> dict:
        return {
            "current_node": self.current_node,
            "assigned_color": self.assigned_color,
            "coloring": self.coloring.copy(),
            "available_colors": self.available_colors.copy(),
            "conflicts": self.conflicts.copy(),
            "nodes_colored": len(self.coloring),
        }


@dataclass
class ColoringResult:
    """Result of graph coloring algorithm."""
    coloring: Dict[int, int]
    num_colors: int
    is_valid: bool
    chromatic_number_upper: int
    steps: List[ColoringStep] = field(default_factory=list)

    def to_dict(self) -> dict:
        return {
            "coloring": self.coloring,
            "num_colors": self.num_colors,
            "is_valid": self.is_valid,
            "chromatic_number_upper": self.chromatic_number_upper,
            "color_groups": self._get_color_groups(),
            "steps": [s.to_dict() for s in self.steps],
        }

    def _get_color_groups(self) -> Dict[int, List[int]]:
        groups: Dict[int, List[int]] = {}
        for node, color in self.coloring.items():
            if color not in groups:
                groups[color] = []
            groups[color].append(node)
        return groups


def greedy_coloring(
    graph: nx.MultiDiGraph,
    strategy: str = "largest_first",
    record_steps: bool = True,
    max_nodes: int = 200,
) -> ColoringResult:
    """
    Greedy graph coloring algorithm.

    Strategies:
    - "largest_first": Order by degree (most constrained first)
    - "smallest_last": Recursively remove smallest degree node
    - "random": Random ordering
    - "saturation": DSATUR - order by saturation degree
    """
    undirected = graph.to_undirected()
    nodes = list(undirected.nodes())[:max_nodes]
    subgraph = undirected.subgraph(nodes)

    # Order nodes based on strategy
    if strategy == "largest_first":
        ordered_nodes = sorted(nodes, key=lambda n: subgraph.degree(n), reverse=True)
    elif strategy == "smallest_last":
        ordered_nodes = _smallest_last_ordering(subgraph, nodes)
    elif strategy == "saturation":
        return dsatur_coloring(graph, record_steps, max_nodes)
    else:
        ordered_nodes = nodes

    coloring: Dict[int, int] = {}
    steps: List[ColoringStep] = []

    for node in ordered_nodes:
        # Find colors used by neighbors
        neighbor_colors: Set[int] = set()
        conflicts: List[int] = []

        for neighbor in subgraph.neighbors(node):
            if neighbor in coloring:
                neighbor_colors.add(coloring[neighbor])
                conflicts.append(neighbor)

        # Find smallest available color
        color = 0
        while color in neighbor_colors:
            color += 1

        coloring[node] = color

        if record_steps:
            available = [c for c in range(color + 2) if c not in neighbor_colors]
            steps.append(ColoringStep(
                current_node=node,
                assigned_color=color,
                coloring=coloring.copy(),
                available_colors=available,
                conflicts=conflicts,
            ))

    num_colors = max(coloring.values()) + 1 if coloring else 0
    is_valid = _verify_coloring(subgraph, coloring)

    return ColoringResult(
        coloring=coloring,
        num_colors=num_colors,
        is_valid=is_valid,
        chromatic_number_upper=num_colors,
        steps=steps if record_steps else [],
    )


def dsatur_coloring(
    graph: nx.MultiDiGraph,
    record_steps: bool = True,
    max_nodes: int = 200,
) -> ColoringResult:
    """
    DSATUR (Degree of Saturation) algorithm.
    At each step, color the vertex with highest saturation degree.
    Saturation = number of different colors among neighbors.
    Generally produces better results than simple greedy.
    """
    undirected = graph.to_undirected()
    nodes = list(undirected.nodes())[:max_nodes]
    subgraph = undirected.subgraph(nodes)

    coloring: Dict[int, int] = {}
    saturation: Dict[int, Set[int]] = {n: set() for n in nodes}
    steps: List[ColoringStep] = []

    uncolored = set(nodes)

    while uncolored:
        # Select node with highest saturation, break ties by degree
        node = max(
            uncolored,
            key=lambda n: (len(saturation[n]), subgraph.degree(n))
        )

        # Find smallest available color
        neighbor_colors = saturation[node]
        color = 0
        while color in neighbor_colors:
            color += 1

        coloring[node] = color
        uncolored.remove(node)

        # Update saturation of uncolored neighbors
        conflicts = []
        for neighbor in subgraph.neighbors(node):
            if neighbor in uncolored:
                saturation[neighbor].add(color)
            elif neighbor in coloring:
                conflicts.append(neighbor)

        if record_steps:
            available = [c for c in range(color + 2) if c not in neighbor_colors]
            steps.append(ColoringStep(
                current_node=node,
                assigned_color=color,
                coloring=coloring.copy(),
                available_colors=available,
                conflicts=conflicts,
            ))

    num_colors = max(coloring.values()) + 1 if coloring else 0
    is_valid = _verify_coloring(subgraph, coloring)

    return ColoringResult(
        coloring=coloring,
        num_colors=num_colors,
        is_valid=is_valid,
        chromatic_number_upper=num_colors,
        steps=steps if record_steps else [],
    )


def welsh_powell_coloring(
    graph: nx.MultiDiGraph,
    record_steps: bool = True,
    max_nodes: int = 200,
) -> ColoringResult:
    """
    Welsh-Powell algorithm.
    Orders vertices by decreasing degree, then colors in that order.
    """
    return greedy_coloring(graph, "largest_first", record_steps, max_nodes)


def _smallest_last_ordering(graph: nx.Graph, nodes: List[int]) -> List[int]:
    """Generate smallest-last ordering of nodes."""
    remaining = set(nodes)
    ordering = []
    degrees = {n: graph.degree(n) for n in nodes}

    while remaining:
        # Find node with minimum degree among remaining
        min_node = min(remaining, key=lambda n: degrees[n])
        ordering.append(min_node)
        remaining.remove(min_node)

        # Update degrees (simulate removal)
        for neighbor in graph.neighbors(min_node):
            if neighbor in remaining:
                degrees[neighbor] -= 1

    # Reverse to get smallest-last order
    return list(reversed(ordering))


def _verify_coloring(graph: nx.Graph, coloring: Dict[int, int]) -> bool:
    """Verify that a coloring is valid (no adjacent nodes share colors)."""
    for u, v in graph.edges():
        if u in coloring and v in coloring:
            if coloring[u] == coloring[v]:
                return False
    return True


def get_chromatic_number_bounds(graph: nx.MultiDiGraph, max_nodes: int = 200) -> Dict:
    """
    Get bounds on the chromatic number.
    Lower bound: max clique size
    Upper bound: greedy coloring result
    """
    undirected = graph.to_undirected()
    nodes = list(undirected.nodes())[:max_nodes]
    subgraph = undirected.subgraph(nodes)

    # Upper bound from greedy
    result = greedy_coloring(graph, "saturation", record_steps=False, max_nodes=max_nodes)
    upper = result.num_colors

    # Lower bound: simple approximation using max degree
    max_degree = max(subgraph.degree(n) for n in nodes) if nodes else 0
    lower = 1  # At least 1 color needed

    return {
        "lower_bound": lower,
        "upper_bound": upper,
        "max_degree": max_degree,
        "brooks_bound": max_degree + 1,
    }
