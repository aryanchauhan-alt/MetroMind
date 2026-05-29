"""
Minimum Spanning Tree algorithms: Prim's and Kruskal's
Used for: Network design, clustering, finding backbone routes
"""

import heapq
from typing import List, Dict, Set, Tuple, Optional
from dataclasses import dataclass, field
import networkx as nx


@dataclass
class MSTStep:
    """Represents a single step in MST construction."""
    current_node: Optional[int]
    edge_added: Optional[Tuple[int, int]]
    edge_weight: float
    mst_edges: List[Tuple[int, int, float]]
    total_weight: float
    nodes_in_tree: List[int]
    frontier_edges: List[Tuple[int, int]] = field(default_factory=list)

    def to_dict(self) -> dict:
        return {
            "current_node": self.current_node,
            "edge_added": self.edge_added,
            "edge_weight": self.edge_weight,
            "mst_edges": [(u, v, w) for u, v, w in self.mst_edges],
            "total_weight": self.total_weight,
            "nodes_in_tree": self.nodes_in_tree.copy(),
            "tree_size": len(self.nodes_in_tree),
            "frontier_edges": self.frontier_edges.copy(),
        }


@dataclass
class MSTResult:
    """Result of MST algorithm."""
    edges: List[Tuple[int, int, float]]
    total_weight: float
    nodes: List[int]
    steps: List[MSTStep] = field(default_factory=list)

    def to_dict(self) -> dict:
        return {
            "edges": [(u, v, w) for u, v, w in self.edges],
            "total_weight": self.total_weight,
            "nodes": self.nodes,
            "num_edges": len(self.edges),
            "steps": [s.to_dict() for s in self.steps],
        }


def prim_mst(
    graph: nx.MultiDiGraph,
    start_node: Optional[int] = None,
    weight: str = "length",
    record_steps: bool = True,
    max_nodes: int = 100,
) -> MSTResult:
    """
    Prim's algorithm for Minimum Spanning Tree.
    Grows tree from a starting node by always adding cheapest edge.
    """
    undirected = graph.to_undirected()
    nodes = list(undirected.nodes())[:max_nodes]
    subgraph = undirected.subgraph(nodes)

    if start_node is None or start_node not in nodes:
        start_node = nodes[0]

    in_tree: Set[int] = {start_node}
    mst_edges: List[Tuple[int, int, float]] = []
    total_weight = 0.0
    steps: List[MSTStep] = []

    # Priority queue: (weight, from_node, to_node)
    pq: List[Tuple[float, int, int]] = []

    # Add edges from start node
    for neighbor in subgraph.neighbors(start_node):
        edge_data = subgraph.get_edge_data(start_node, neighbor)
        if edge_data:
            w = edge_data.get(weight, 1)
            heapq.heappush(pq, (w, start_node, neighbor))

    if record_steps:
        steps.append(MSTStep(
            current_node=start_node,
            edge_added=None,
            edge_weight=0,
            mst_edges=[],
            total_weight=0,
            nodes_in_tree=[start_node],
            frontier_edges=[(u, v) for _, u, v in pq],
        ))

    while pq and len(in_tree) < len(nodes):
        edge_weight, from_node, to_node = heapq.heappop(pq)

        if to_node in in_tree:
            continue

        # Add edge to MST
        in_tree.add(to_node)
        mst_edges.append((from_node, to_node, edge_weight))
        total_weight += edge_weight

        if record_steps:
            steps.append(MSTStep(
                current_node=to_node,
                edge_added=(from_node, to_node),
                edge_weight=edge_weight,
                mst_edges=mst_edges.copy(),
                total_weight=total_weight,
                nodes_in_tree=list(in_tree),
                frontier_edges=[(u, v) for _, u, v in pq],
            ))

        # Add new edges from the added node
        for neighbor in subgraph.neighbors(to_node):
            if neighbor not in in_tree:
                edge_data = subgraph.get_edge_data(to_node, neighbor)
                if edge_data:
                    w = edge_data.get(weight, 1)
                    heapq.heappush(pq, (w, to_node, neighbor))

    return MSTResult(
        edges=mst_edges,
        total_weight=total_weight,
        nodes=list(in_tree),
        steps=steps if record_steps else [],
    )


class UnionFind:
    """Union-Find data structure for Kruskal's algorithm."""

    def __init__(self, n: int):
        self.parent = list(range(n))
        self.rank = [0] * n

    def find(self, x: int) -> int:
        if self.parent[x] != x:
            self.parent[x] = self.find(self.parent[x])
        return self.parent[x]

    def union(self, x: int, y: int) -> bool:
        px, py = self.find(x), self.find(y)
        if px == py:
            return False
        if self.rank[px] < self.rank[py]:
            px, py = py, px
        self.parent[py] = px
        if self.rank[px] == self.rank[py]:
            self.rank[px] += 1
        return True


def kruskal_mst(
    graph: nx.MultiDiGraph,
    weight: str = "length",
    record_steps: bool = True,
    max_nodes: int = 100,
) -> MSTResult:
    """
    Kruskal's algorithm for Minimum Spanning Tree.
    Sorts all edges and adds them if they don't create a cycle.
    """
    undirected = graph.to_undirected()
    nodes = list(undirected.nodes())[:max_nodes]
    subgraph = undirected.subgraph(nodes)

    node_to_idx = {node: i for i, node in enumerate(nodes)}
    idx_to_node = {i: node for i, node in enumerate(nodes)}

    # Get all edges sorted by weight
    edges = []
    for u, v, data in subgraph.edges(data=True):
        w = data.get(weight, 1)
        edges.append((w, u, v))
    edges.sort()

    uf = UnionFind(len(nodes))
    mst_edges: List[Tuple[int, int, float]] = []
    total_weight = 0.0
    steps: List[MSTStep] = []
    nodes_in_tree: Set[int] = set()

    for edge_weight, u, v in edges:
        u_idx, v_idx = node_to_idx[u], node_to_idx[v]

        if uf.union(u_idx, v_idx):
            mst_edges.append((u, v, edge_weight))
            total_weight += edge_weight
            nodes_in_tree.add(u)
            nodes_in_tree.add(v)

            if record_steps:
                steps.append(MSTStep(
                    current_node=v,
                    edge_added=(u, v),
                    edge_weight=edge_weight,
                    mst_edges=mst_edges.copy(),
                    total_weight=total_weight,
                    nodes_in_tree=list(nodes_in_tree),
                ))

            if len(mst_edges) == len(nodes) - 1:
                break

    return MSTResult(
        edges=mst_edges,
        total_weight=total_weight,
        nodes=list(nodes_in_tree),
        steps=steps if record_steps else [],
    )
