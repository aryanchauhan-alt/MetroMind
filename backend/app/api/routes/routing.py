from fastapi import APIRouter, Depends, HTTPException, Query
from typing import List
import networkx as nx

from app.core.dependencies import get_graph
from app.services.routing_service import RoutingService
from app.services.graph_service import GraphService
from app.models.schemas import (
    RouteRequest,
    RouteResponse,
    Coordinate,
    AlgorithmType,
    ComparisonRequest,
    ComparisonResponse,
)

router = APIRouter()


def get_routing_service(graph: nx.MultiDiGraph = Depends(get_graph)) -> RoutingService:
    return RoutingService(graph)


def get_graph_service(graph: nx.MultiDiGraph = Depends(get_graph)) -> GraphService:
    return GraphService(graph)


@router.post("/find", response_model=RouteResponse)
async def find_route(
    request: RouteRequest,
    include_steps: bool = Query(False, description="Include algorithm steps for visualization"),
    service: RoutingService = Depends(get_routing_service),
):
    """
    Find the shortest route between two points.

    - **origin**: Starting coordinates (lat, lng)
    - **destination**: Ending coordinates (lat, lng)
    - **algorithm**: Algorithm to use (dijkstra or astar)
    - **include_steps**: Whether to include step-by-step execution data
    """
    try:
        result = service.find_route(request, record_steps=include_steps)

        if not result.path:
            raise HTTPException(
                status_code=404,
                detail="No route found between the specified points",
            )

        return result

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/quick")
async def quick_route(
    origin_lat: float = Query(..., ge=-90, le=90),
    origin_lng: float = Query(..., ge=-180, le=180),
    dest_lat: float = Query(..., ge=-90, le=90),
    dest_lng: float = Query(..., ge=-180, le=180),
    algorithm: AlgorithmType = Query(AlgorithmType.ASTAR),
    service: RoutingService = Depends(get_routing_service),
):
    """Quick route finding via GET request."""
    request = RouteRequest(
        origin=Coordinate(lat=origin_lat, lng=origin_lng),
        destination=Coordinate(lat=dest_lat, lng=dest_lng),
        algorithm=algorithm,
    )

    result = service.find_route(request, record_steps=False)

    if not result.path:
        raise HTTPException(status_code=404, detail="No route found")

    return {
        "distance_m": result.distance,
        "duration_ms": result.duration_ms,
        "num_nodes": len(result.path),
        "coordinates": result.coordinates,
    }


@router.get("/nearest-node")
async def find_nearest_node(
    lat: float = Query(..., ge=-90, le=90),
    lng: float = Query(..., ge=-180, le=180),
    service: GraphService = Depends(get_graph_service),
):
    """Find the nearest graph node to a coordinate."""
    node_id, distance, coord = service.find_nearest(lat, lng)
    return {
        "node_id": node_id,
        "distance_m": round(distance, 2),
        "coordinates": coord,
    }


@router.post("/api/demo/toggle")
async def toggle_demo_mode():
    """Toggles hardware-free demo mode in the MQTT service."""
    from app.main import mqtt_service
    if mqtt_service:
        mqtt_service.demo_mode = not mqtt_service.demo_mode
        return {"status": "success", "demo_mode": mqtt_service.demo_mode}
    return {"status": "error", "message": "MQTT service not running"}


@router.post("/validate-points")
async def validate_route_points(
    origin: Coordinate,
    destination: Coordinate,
    service: GraphService = Depends(get_graph_service),
):
    """Validate that origin and destination can be mapped to graph nodes."""
    origin_node, origin_dist, origin_coord = service.find_nearest(
        origin.lat, origin.lng
    )
    dest_node, dest_dist, dest_coord = service.find_nearest(
        destination.lat, destination.lng
    )

    return {
        "origin": {
            "node_id": origin_node,
            "snapped_to": origin_coord,
            "distance_m": round(origin_dist, 2),
        },
        "destination": {
            "node_id": dest_node,
            "snapped_to": dest_coord,
            "distance_m": round(dest_dist, 2),
        },
        "valid": origin_node != dest_node,
    }


@router.post("/compare", response_model=ComparisonResponse)
async def compare_routing_algorithms(
    request: ComparisonRequest,
    service: RoutingService = Depends(get_routing_service),
):
    """
    Compare multiple routing algorithms on the same origin/destination.

    Returns execution time, nodes visited, and path length for each algorithm.
    """
    if not request.algorithms:
        request.algorithms = [AlgorithmType.DIJKSTRA, AlgorithmType.ASTAR]

    comparison = service.compare_algorithms(
        request.origin.lat,
        request.origin.lng,
        request.destination.lat,
        request.destination.lng,
        request.algorithms,
    )

    return ComparisonResponse(
        results=comparison["results"],
        winner=comparison["winner"],
        comparison_metrics=comparison["comparison_metrics"],
    )


@router.post("/route-details")
async def get_route_details(
    path: List[int],
    service: RoutingService = Depends(get_routing_service),
):
    """Get detailed information about a route (street names, times, etc.)."""
    details = service.get_route_details(path)

    if "error" in details:
        raise HTTPException(status_code=400, detail=details["error"])

    return details
