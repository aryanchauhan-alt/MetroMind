import networkx as nx

def create_city_graph() -> nx.MultiDiGraph:
    """
    Generate the frozen SSOT v1.0 3x3 city graph.
    Node 5 is the physical hardware intersection.
    """
    G = nx.MultiDiGraph()
    
    # 9 Intersections forming a perfect 3x3 grid
    nodes = {
        1: {"type": "delivery", "x": 77.6145, "y": 12.9452, "name": "NW Node", "is_physical": False},
        2: {"type": "intersection", "x": 77.6245, "y": 12.9452, "name": "N Int", "is_physical": False},
        3: {"type": "delivery", "x": 77.6345, "y": 12.9452, "name": "NE Node", "is_physical": False},
        4: {"type": "intersection", "x": 77.6145, "y": 12.9352, "name": "W Int", "is_physical": False},
        5: {
            "type": "intersection", 
            "x": 77.6245, 
            "y": 12.9352, 
            "name": "Center Physical Int", 
            "is_physical": True,
            "hardware_ownership": {"zone_a": ["led-1", "led-5", "servo-1"], "zone_b": ["led-2", "led-6", "servo-2"], "zone_c": ["tft", "buttons"]},
            "traffic_light_id": "LED-1"
        },
        6: {"type": "intersection", "x": 77.6345, "y": 12.9352, "name": "E Int", "is_physical": False},
        7: {"type": "delivery", "x": 77.6145, "y": 12.9252, "name": "SW Node", "is_physical": False},
        8: {"type": "intersection", "x": 77.6245, "y": 12.9252, "name": "S Int", "is_physical": False},
        9: {"type": "hospital", "x": 77.6345, "y": 12.9252, "name": "SE Hospital", "is_physical": False},
    }
    
    for node_id, data in nodes.items():
        data["is_active_in_algorithm"] = False
        G.add_node(node_id, **data)
        
    # Directed Edges
    # Structure: (u, v, is_physical_incoming, sensor_ownership, base_weight)
    edges_def = [
        # Physical incoming to Node 5 (Center)
        (2, 5, True, {"ir": "ir1", "us": "us1"}, 12.0),
        (4, 5, True, {"ir": "ir2", "us": "us2"}, 15.0),
        (8, 5, True, {"ir": "ir3", "us": "us3"}, 10.0),
        (6, 5, True, {"ir": "ir4", "us": "us4"}, 18.0),
        
        # Physical outgoing from Node 5
        (5, 2, False, None, 12.0),
        (5, 4, False, None, 15.0),
        (5, 8, False, None, 10.0),
        (5, 6, False, None, 18.0),
        
        # Digital only edges - Varied to force interesting algorithm routing
        (1, 2, False, None, 5.0),  (2, 1, False, None, 5.0),
        (2, 3, False, None, 25.0), (3, 2, False, None, 25.0), # Very heavy!
        (1, 4, False, None, 8.0),  (4, 1, False, None, 8.0),
        (4, 7, False, None, 14.0), (7, 4, False, None, 14.0),
        (7, 8, False, None, 6.0),  (8, 7, False, None, 6.0),
        (8, 9, False, None, 12.0), (9, 8, False, None, 12.0),
        (3, 6, False, None, 7.0),  (6, 3, False, None, 7.0),
        (6, 9, False, None, 20.0), (9, 6, False, None, 20.0), # Heavy
    ]
    
    for u, v, is_phys_inc, sensor_own, base_weight in edges_def:
        G.add_edge(
            u, v, 
            id=f"{u}-{v}",
            is_physical_incoming=is_phys_inc,
            sensor_ownership=sensor_own,
            length=base_weight,
            weight=base_weight,
            queue_length=0,
            congestion_level="low",
            has_presence=False,
            name=f"Road {u}-{v}"
        )
        
    return G

def get_graph_stats(G: nx.MultiDiGraph) -> dict:
    return {
        "nodes": G.number_of_nodes(),
        "edges": G.number_of_edges(),
        "is_strongly_connected": nx.is_strongly_connected(G),
    }
