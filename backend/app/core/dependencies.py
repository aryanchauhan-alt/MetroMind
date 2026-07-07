from fastapi import Request
import networkx as nx

def get_graph(request: Request) -> nx.MultiDiGraph:
    return request.app.state.graph
