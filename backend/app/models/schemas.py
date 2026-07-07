from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from enum import Enum


class AlgorithmType(str, Enum):
    DIJKSTRA = "dijkstra"
    ASTAR = "astar"
    BFS = "bfs"
    DFS = "dfs"
    MST = "mst"
    TSP = "tsp"
    GRAPH_COLORING = "graph_coloring"
    KNAPSACK = "knapsack"
    RL = "rl"
    GNN = "gnn"


class Coordinate(BaseModel):
    lat: float = Field(..., ge=-90, le=90)
    lng: float = Field(..., ge=-180, le=180)


class Node(BaseModel):
    id: int
    lat: float
    lng: float
    label: Optional[str] = None


class Edge(BaseModel):
    source: int
    target: int
    weight: float
    length: Optional[float] = None
    name: Optional[str] = None
    status: Optional[str] = None
    queue_length: Optional[float] = None
    car_count: Optional[float] = None
    congestion_level: Optional[str] = None
    has_presence: Optional[bool] = None
    is_physical_incoming: Optional[bool] = None


class GraphData(BaseModel):
    nodes: List[Node]
    edges: List[Edge]
    total_nodes: int
    total_edges: int


class RouteRequest(BaseModel):
    origin: Coordinate
    destination: Coordinate
    algorithm: AlgorithmType = AlgorithmType.DIJKSTRA
    edge_overrides: Optional[Dict[str, Any]] = None


class RouteStep(BaseModel):
    node_id: int
    lat: float
    lng: float
    visited: List[int] = []
    current_distance: float = 0


class RouteResponse(BaseModel):
    path: List[int]
    coordinates: List[Coordinate]
    distance: float
    duration_ms: float
    algorithm: str
    steps: Optional[List[RouteStep]] = None
    algorithm_steps: Optional[List[Dict[str, Any]]] = None


class AlgorithmResult(BaseModel):
    algorithm: str
    result: Any
    execution_time_ms: float
    steps: Optional[List[Dict[str, Any]]] = None
    metrics: Optional[Dict[str, Any]] = None


class ComparisonRequest(BaseModel):
    origin: Coordinate
    destination: Coordinate
    algorithms: List[AlgorithmType]


class ComparisonResponse(BaseModel):
    results: List[AlgorithmResult]
    winner: str
    comparison_metrics: Dict[str, Any]


class BenchmarkResult(BaseModel):
    algorithm: str
    iterations: int
    avg_ms: float
    min_ms: float
    max_ms: float
    path_length: int
    distance_m: float


class WebSocketMessage(BaseModel):
    action: str
    algorithm: Optional[AlgorithmType] = None
    origin: Optional[Coordinate] = None
    destination: Optional[Coordinate] = None
    delay_ms: int = 50


class AlgorithmStep(BaseModel):
    step_number: int
    total_steps: int
    current_node: int
    current_lat: float
    current_lng: float
    visited_count: int
    progress: float
    current_distance: Optional[float] = None


class HealthResponse(BaseModel):
    status: str
    version: str
    graph_loaded: bool
    nodes: Optional[int] = None
    edges: Optional[int] = None
