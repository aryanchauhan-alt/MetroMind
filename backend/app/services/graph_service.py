from typing import List, Tuple, Optional
import networkx as nx

from app.models.schemas import Node, Edge, GraphData, Coordinate
from app.utils.geo_utils import (
    find_nearest_node,
    get_node_coordinates,
    get_bounding_box,
)


class GraphService:
    def __init__(self, graph: nx.MultiDiGraph):
        self.graph = graph

    def get_info(self) -> dict:
        """Get basic graph information."""
        return {
            "nodes": self.graph.number_of_nodes(),
            "edges": self.graph.number_of_edges(),
            "location": "Koramangala, Bengaluru",
            "network_type": "drive",
        }

    def get_bounds(self) -> dict:
        """Get geographic bounds of the graph."""
        return get_bounding_box(self.graph)

    def get_graph_data(self, limit: int = 500) -> GraphData:
        """Get nodes and edges for visualization."""
        nodes = []
        node_list = list(self.graph.nodes(data=True))[:limit]

        for node_id, data in node_list:
            nodes.append(Node(
                id=node_id,
                lat=data.get("y", 0),
                lng=data.get("x", 0),
            ))

        node_ids = {n.id for n in nodes}
        edges = []

        for u, v, data in self.graph.edges(data=True):
            if u in node_ids and v in node_ids:
                edges.append(Edge(
                    source=u,
                    target=v,
                    weight=data.get("length", 1),
                    length=data.get("length"),
                    name=data.get("name"),
                    status=data.get("status"),
                    queue_length=data.get("queue_length"),
                    car_count=data.get("car_count"),
                    congestion_level=data.get("congestion_level"),
                    has_presence=data.get("has_presence"),
                    is_physical_incoming=data.get("is_physical_incoming"),
                ))
                if len(edges) >= limit * 2:
                    break

        return GraphData(
            nodes=nodes,
            edges=edges,
            total_nodes=self.graph.number_of_nodes(),
            total_edges=self.graph.number_of_edges(),
        )

    def find_nearest(self, lat: float, lng: float) -> Tuple[int, float, Coordinate]:
        """Find nearest node to a coordinate."""
        node_id, distance = find_nearest_node(self.graph, lat, lng)
        node_lat, node_lng = get_node_coordinates(self.graph, node_id)

        return node_id, distance, Coordinate(lat=node_lat, lng=node_lng)

    def get_node(self, node_id: int) -> Optional[Node]:
        """Get a specific node by ID."""
        if node_id not in self.graph.nodes:
            return None

        data = self.graph.nodes[node_id]
        return Node(
            id=node_id,
            lat=data.get("y", 0),
            lng=data.get("x", 0),
        )

    def get_neighbors(self, node_id: int) -> List[Node]:
        """Get neighboring nodes."""
        if node_id not in self.graph.nodes:
            return []

        neighbors = []
        for neighbor_id in self.graph.neighbors(node_id):
            data = self.graph.nodes[neighbor_id]
            neighbors.append(Node(
                id=neighbor_id,
                lat=data.get("y", 0),
                lng=data.get("x", 0),
            ))

        return neighbors

    def get_edge_between(
        self,
        source: int,
        target: int,
    ) -> Optional[Edge]:
        """Get edge data between two nodes."""
        edge_data = self.graph.get_edge_data(source, target)
        if not edge_data:
            return None

        first_edge = list(edge_data.values())[0]
        return Edge(
            source=source,
            target=target,
            weight=first_edge.get("length", 1),
            length=first_edge.get("length"),
            name=first_edge.get("name"),
        )

    def get_subgraph(
        self,
        center_lat: float,
        center_lng: float,
        radius_nodes: int = 50,
    ) -> GraphData:
        """Get a subgraph around a center point."""
        center_node, _ = find_nearest_node(self.graph, center_lat, center_lng)

        try:
            lengths = nx.single_source_dijkstra_path_length(
                self.graph,
                center_node,
                weight="length",
            )
            sorted_nodes = sorted(lengths.items(), key=lambda x: x[1])
            nearby_nodes = [n[0] for n in sorted_nodes[:radius_nodes]]
        except nx.NetworkXError:
            nearby_nodes = [center_node]

        subgraph = self.graph.subgraph(nearby_nodes)

        nodes = [
            Node(id=n, lat=d.get("y", 0), lng=d.get("x", 0))
            for n, d in subgraph.nodes(data=True)
        ]

        edges = [
            Edge(
                source=u,
                target=v,
                weight=d.get("length", 1),
                length=d.get("length"),
                name=d.get("name"),
            )
            for u, v, d in subgraph.edges(data=True)
        ]

        return GraphData(
            nodes=nodes,
            edges=edges,
            total_nodes=len(nodes),
            total_edges=len(edges),
        )
