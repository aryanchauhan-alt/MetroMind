from fastapi import APIRouter, Depends, Query, Request
import networkx as nx

from app.core.dependencies import get_graph
from app.core.graph_loader import clear_cache, get_graph_stats
from app.services.graph_service import GraphService
from app.models.schemas import GraphData, Node, Coordinate

router = APIRouter()


def get_graph_service(graph: nx.MultiDiGraph = Depends(get_graph)) -> GraphService:
    return GraphService(graph)


@router.get("/info")
async def get_graph_info(service: GraphService = Depends(get_graph_service)):
    return service.get_info()


@router.get("/stats")
async def get_statistics(graph: nx.MultiDiGraph = Depends(get_graph)):
    return get_graph_stats(graph)


@router.get("/data", response_model=GraphData)
async def get_graph_data(
    limit: int = Query(500, ge=10, le=2000),
    service: GraphService = Depends(get_graph_service),
):
    return service.get_graph_data(limit=limit)

@router.get("/micro", response_model=GraphData)
async def get_micro_graph_data(
    request: Request
):
    micro_graph = request.app.state.micro_graph
    service = GraphService(micro_graph)
    return service.get_graph_data(limit=100)

@router.get("/bounds")
async def get_graph_bounds(service: GraphService = Depends(get_graph_service)):
    return service.get_bounds()


@router.get("/nearest")
async def find_nearest_node(
    lat: float = Query(..., ge=-90, le=90),
    lng: float = Query(..., ge=-180, le=180),
    service: GraphService = Depends(get_graph_service),
):
    node_id, distance, coord = service.find_nearest(lat, lng)
    return {
        "node_id": node_id,
        "distance_m": round(distance, 2),
        "coordinates": coord,
    }


@router.get("/node/{node_id}", response_model=Node)
async def get_node(
    node_id: int,
    service: GraphService = Depends(get_graph_service),
):
    node = service.get_node(node_id)
    if not node:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Node not found")
    return node


@router.get("/node/{node_id}/neighbors")
async def get_node_neighbors(
    node_id: int,
    service: GraphService = Depends(get_graph_service),
):
    neighbors = service.get_neighbors(node_id)
    return {"node_id": node_id, "neighbors": neighbors}


@router.get("/subgraph", response_model=GraphData)
async def get_subgraph(
    lat: float = Query(..., ge=-90, le=90),
    lng: float = Query(..., ge=-180, le=180),
    radius: int = Query(50, ge=10, le=200),
    service: GraphService = Depends(get_graph_service),
):
    return service.get_subgraph(lat, lng, radius)


@router.post("/cache/clear")
async def clear_graph_cache():
    cleared = clear_cache()
    return {
        "cleared": cleared,
        "message": "Cache cleared" if cleared else "No cache to clear",
    }
