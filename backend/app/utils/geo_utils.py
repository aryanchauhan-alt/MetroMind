import math
from typing import Tuple, List
import networkx as nx


def haversine_distance(
    lat1: float, lon1: float,
    lat2: float, lon2: float,
) -> float:
    """
    Calculate the great-circle distance between two points in meters.
    Uses the Haversine formula.
    """
    R = 6371000  # Earth's radius in meters

    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)

    a = (
        math.sin(delta_phi / 2) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda / 2) ** 2
    )
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))

    return R * c


def find_nearest_node(
    G: nx.MultiDiGraph,
    lat: float,
    lng: float,
) -> Tuple[int, float]:
    """
    Find the nearest graph node to a given coordinate.
    Returns (node_id, distance_in_meters).
    """
    min_dist = float("inf")
    nearest_node = None

    for node, data in G.nodes(data=True):
        node_lat = data.get("y", 0)
        node_lng = data.get("x", 0)
        dist = haversine_distance(lat, lng, node_lat, node_lng)

        if dist < min_dist:
            min_dist = dist
            nearest_node = node

    return nearest_node, min_dist


def get_node_coordinates(G: nx.MultiDiGraph, node_id: int) -> Tuple[float, float]:
    """Get (lat, lng) for a node."""
    data = G.nodes[node_id]
    return data.get("y", 0), data.get("x", 0)


def path_to_coordinates(
    G: nx.MultiDiGraph,
    path: List[int],
) -> List[Tuple[float, float]]:
    """Convert a path of node IDs to a list of (lat, lng) coordinates."""
    return [get_node_coordinates(G, node) for node in path]


def calculate_path_length(
    G: nx.MultiDiGraph,
    path: List[int],
) -> float:
    """Calculate total path length in meters."""
    total = 0.0
    for i in range(len(path) - 1):
        edge_data = G.get_edge_data(path[i], path[i + 1])
        if edge_data:
            first_edge = list(edge_data.values())[0]
            total += first_edge.get("length", 0)
    return total


def calculate_path_travel_time(
    G: nx.MultiDiGraph,
    path: List[int],
) -> float:
    """Calculate total travel time in seconds."""
    total = 0.0
    for i in range(len(path) - 1):
        edge_data = G.get_edge_data(path[i], path[i + 1])
        if edge_data:
            first_edge = list(edge_data.values())[0]
            total += first_edge.get("travel_time", 0)
    return total


def get_bounding_box(
    G: nx.MultiDiGraph,
) -> dict:
    """Get the bounding box of the graph."""
    lats = [data["y"] for _, data in G.nodes(data=True)]
    lngs = [data["x"] for _, data in G.nodes(data=True)]

    return {
        "north": max(lats),
        "south": min(lats),
        "east": max(lngs),
        "west": min(lngs),
        "center_lat": sum(lats) / len(lats),
        "center_lng": sum(lngs) / len(lngs),
    }


def meters_to_degrees(meters: float, latitude: float) -> Tuple[float, float]:
    """
    Convert meters to approximate degrees at a given latitude.
    Returns (lat_degrees, lng_degrees).
    """
    lat_deg = meters / 111320
    lng_deg = meters / (111320 * math.cos(math.radians(latitude)))
    return lat_deg, lng_deg
