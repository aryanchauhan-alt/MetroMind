from app.core.dependencies import get_graph
from app.utils.geo_utils import find_nearest_node
import networkx as nx

graph = get_graph()
origin_lat, origin_lng = 12.9352, 77.6245
dest_lat, dest_lng = 12.9420, 77.6280

onode, _ = find_nearest_node(graph, origin_lat, origin_lng)
dnode, _ = find_nearest_node(graph, dest_lat, dest_lng)

print(f"Origin Node: {onode}")
print(f"Dest Node: {dnode}")

try:
    path = nx.shortest_path(graph, onode, dnode)
    print(f"Path found! Length: {len(path)}")
except nx.NetworkXNoPath:
    print("NO PATH FOUND!")
