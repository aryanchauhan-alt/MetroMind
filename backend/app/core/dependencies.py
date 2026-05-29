from fastapi import Request, Query
import networkx as nx

def get_graph(
    request: Request, 
    use_micro_graph: bool = Query(False, description="Use tiny 7-node graph for DAA simulation")
) -> nx.MultiDiGraph:
    if use_micro_graph:
        return request.app.state.micro_graph
    return request.app.state.graph
