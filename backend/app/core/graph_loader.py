import os
import pickle
from pathlib import Path
import networkx as nx
import osmnx as ox

from app.config import get_settings

settings = get_settings()

CACHE_DIR = Path(__file__).parent.parent.parent / "data" / "cache"
GRAPH_CACHE_FILE = CACHE_DIR / "koramangala_graph.pkl"


def load_graph() -> nx.MultiDiGraph:
    """
    Load the Koramangala road network from OpenStreetMap.
    Uses caching to avoid repeated API calls.
    """
    if settings.graph_cache_enabled and GRAPH_CACHE_FILE.exists():
        return _load_from_cache()

    return _fetch_and_cache_graph()


def create_micro_graph() -> nx.MultiDiGraph:
    """
    Generate a perfect 3x3 (9 node) synthetic grid graph strictly for DAA micro-simulations.
    """
    G = nx.MultiDiGraph()
    
    # 9 Intersections forming a perfect 3x3 grid
    nodes = {
        1: {"x": 0.2, "y": 0.8, "name": "NW Int"},
        2: {"x": 0.5, "y": 0.8, "name": "N Int"},
        3: {"x": 0.8, "y": 0.8, "name": "NE Int"},
        4: {"x": 0.2, "y": 0.5, "name": "W Int"},
        5: {"x": 0.5, "y": 0.5, "name": "Center Int"},
        6: {"x": 0.8, "y": 0.5, "name": "E Int"},
        7: {"x": 0.2, "y": 0.2, "name": "SW Int"},
        8: {"x": 0.5, "y": 0.2, "name": "S Int"},
        9: {"x": 0.8, "y": 0.2, "name": "SE Int"},
    }
    
    for node_id, data in nodes.items():
        G.add_node(node_id, **data)
        
    # Edges (Grid connections)
    # Varying weights to force algorithms to make interesting routing choices
    edges = [
        # Horizontal
        (1, 2, 10), (2, 1, 10),
        (2, 3, 15), (3, 2, 15),
        (4, 5, 25), (5, 4, 25), # High congestion center road
        (5, 6, 10), (6, 5, 10),
        (7, 8, 12), (8, 7, 12),
        (8, 9, 12), (9, 8, 12),
        
        # Vertical
        (1, 4, 10), (4, 1, 10),
        (4, 7, 15), (7, 4, 15),
        (2, 5, 10), (5, 2, 10),
        (5, 8, 20), (8, 5, 20), # Heavy traffic south of center
        (3, 6, 10), (6, 3, 10),
        (6, 9, 10), (9, 6, 10),
    ]
    
    for u, v, w in edges:
        G.add_edge(u, v, length=w, name=f"Road {u}-{v}", travel_time=w/10.0)
        
    return G


def _load_from_cache() -> nx.MultiDiGraph:
    """Load graph from pickle cache."""
    print(f"Loading graph from cache: {GRAPH_CACHE_FILE}")
    with open(GRAPH_CACHE_FILE, "rb") as f:
        return pickle.load(f)


def _fetch_and_cache_graph() -> nx.MultiDiGraph:
    """Fetch graph from OSM and cache it."""
    print(f"Fetching graph from OpenStreetMap: {settings.graph_location}")

    ox.settings.use_cache = True
    ox.settings.log_console = True

    # Koramangala bounding box (more reliable than place name geocoding)
    KORAMANGALA_BBOX = {
        "north": 12.945,
        "south": 12.925,
        "east": 77.635,
        "west": 77.610,
    }

    try:
        # Try place-based query first
        G = ox.graph_from_place(
            settings.graph_location,
            network_type=settings.graph_network_type,
            simplify=True,
        )
    except Exception as e:
        print(f"Place geocoding failed: {e}")
        print("Falling back to bounding box method...")
        # Fallback to bounding box
        G = ox.graph_from_bbox(
            bbox=(
                KORAMANGALA_BBOX["north"],
                KORAMANGALA_BBOX["south"],
                KORAMANGALA_BBOX["east"],
                KORAMANGALA_BBOX["west"],
            ),
            network_type=settings.graph_network_type,
            simplify=True,
        )

    # CRITICAL FIX: Get the largest strongly connected component
    # This removes floating/disconnected road segments (like closed gated communities)
    # and guarantees that every point on the map is reachable from any other point.
    G = ox.utils_graph.get_largest_component(G, strongly=True)

    G = ox.add_edge_speeds(G)
    G = ox.add_edge_travel_times(G)

    G = _enrich_graph(G)

    if settings.graph_cache_enabled:
        _save_to_cache(G)

    return G


def _enrich_graph(G: nx.MultiDiGraph) -> nx.MultiDiGraph:
    """Add additional computed attributes to the graph."""
    for u, v, data in G.edges(data=True):
        if "length" not in data:
            data["length"] = 100

        if "name" not in data or data["name"] is None:
            data["name"] = "Unnamed Road"
        elif isinstance(data["name"], list):
            data["name"] = data["name"][0]

        if "travel_time" not in data:
            speed_mps = data.get("speed_kph", 30) / 3.6
            data["travel_time"] = data["length"] / speed_mps if speed_mps > 0 else 0

    return G


def _save_to_cache(G: nx.MultiDiGraph) -> None:
    """Save graph to pickle cache."""
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    print(f"Caching graph to: {GRAPH_CACHE_FILE}")
    with open(GRAPH_CACHE_FILE, "wb") as f:
        pickle.dump(G, f)


def clear_cache() -> bool:
    """Clear the graph cache."""
    if GRAPH_CACHE_FILE.exists():
        os.remove(GRAPH_CACHE_FILE)
        return True
    return False


def get_graph_stats(G: nx.MultiDiGraph) -> dict:
    """Get statistics about the graph."""
    lengths = [data.get("length", 0) for _, _, data in G.edges(data=True)]

    return {
        "nodes": G.number_of_nodes(),
        "edges": G.number_of_edges(),
        "total_length_km": sum(lengths) / 1000,
        "avg_edge_length_m": sum(lengths) / len(lengths) if lengths else 0,
        "is_strongly_connected": nx.is_strongly_connected(G),
    }
