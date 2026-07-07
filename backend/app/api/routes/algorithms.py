from fastapi import APIRouter, Depends, HTTPException, Query, Body
from typing import List, Optional
import networkx as nx
import time
from app.core.dependencies import get_graph
from app.services.algorithm_service import AlgorithmService
from app.models.schemas import (
    AlgorithmType,
    AlgorithmResult,
    Coordinate,
    ComparisonRequest,
    ComparisonResponse,
)

router = APIRouter()


def get_algorithm_service(
    graph: nx.MultiDiGraph = Depends(get_graph),
) -> AlgorithmService:
    return AlgorithmService(graph)


@router.get("/list")
async def list_algorithms(
    service: AlgorithmService = Depends(get_algorithm_service),
):
    """List all available algorithms with descriptions and complexity."""
    return service.get_algorithm_info()


@router.get("/info/{algorithm_id}")
async def get_algorithm_info(
    algorithm_id: str,
    service: AlgorithmService = Depends(get_algorithm_service),
):
    """Get detailed information about a specific algorithm."""
    all_info = service.get_algorithm_info()

    for category in ["classical", "ai"]:
        for algo in all_info.get(category, []):
            if algo["id"] == algorithm_id:
                return algo

    raise HTTPException(status_code=404, detail=f"Algorithm '{algorithm_id}' not found")


@router.post("/run/{algorithm_type}", response_model=AlgorithmResult)
async def run_algorithm(
    algorithm_type: AlgorithmType,
    origin: Coordinate,
    destination: Coordinate,
    include_steps: bool = Query(False),
    service: AlgorithmService = Depends(get_algorithm_service),
):
    """Run a pathfinding algorithm between two points."""
    available = [AlgorithmType.DIJKSTRA, AlgorithmType.ASTAR]

    if algorithm_type not in available:
        raise HTTPException(
            status_code=501,
            detail=f"Use specific endpoints for {algorithm_type.value}",
        )

    try:
        result = service.run_pathfinding(
            algorithm_type,
            origin,
            destination,
            record_steps=include_steps,
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/run/quick")
async def run_algorithm_quick(
    algorithm: AlgorithmType = Query(AlgorithmType.ASTAR),
    origin_lat: float = Query(..., ge=-90, le=90),
    origin_lng: float = Query(..., ge=-180, le=180),
    dest_lat: float = Query(..., ge=-90, le=90),
    dest_lng: float = Query(..., ge=-180, le=180),
    service: AlgorithmService = Depends(get_algorithm_service),
):
    """Quick algorithm execution via query parameters."""
    origin = Coordinate(lat=origin_lat, lng=origin_lng)
    destination = Coordinate(lat=dest_lat, lng=dest_lng)

    result = service.run_pathfinding(
        algorithm, origin, destination,
        record_steps=False,
    )

    return {
        "algorithm": result.algorithm,
        "distance_m": result.result.get("distance_m"),
        "path_length": result.result.get("path_length"),
        "nodes_visited": result.result.get("nodes_visited"),
        "execution_time_ms": result.execution_time_ms,
    }


# ============ MST Endpoints ============

@router.post("/mst", response_model=AlgorithmResult)
async def run_mst(
    algorithm: str = Query("prim", enum=["prim", "kruskal"]),
    max_nodes: int = Query(100, ge=10, le=500),
    include_steps: bool = Query(False),
    service: AlgorithmService = Depends(get_algorithm_service),
):
    """
    Run Minimum Spanning Tree algorithm.

    - **algorithm**: prim or kruskal
    - **max_nodes**: Maximum nodes to include
    """
    try:
        return service.run_mst(
            algorithm=algorithm,
            max_nodes=max_nodes,
            record_steps=include_steps,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ============ TSP Endpoints ============

@router.post("/tsp", response_model=AlgorithmResult)
async def run_tsp(
    nodes: List[Coordinate] = Body(..., min_length=2, max_length=15),
    algorithm: str = Query("2opt", enum=["nearest", "2opt", "branch_and_bound"]),
    include_steps: bool = Query(False),
    service: AlgorithmService = Depends(get_algorithm_service),
):
    """
    Run Traveling Salesman Problem algorithm.

    - **nodes**: List of coordinates to visit (2-15 nodes)
    - **algorithm**: nearest (greedy), 2opt (improved), or branch_and_bound (optimal)
    """
    try:
        return service.run_tsp(
            nodes=nodes,
            algorithm=algorithm,
            record_steps=include_steps,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/tsp/sample")
async def get_tsp_sample_nodes(
    count: int = Query(5, ge=3, le=10),
    service: AlgorithmService = Depends(get_algorithm_service),
):
    """Get sample nodes for TSP demonstration."""
    import random
    nodes = list(service.graph.nodes(data=True))
    sample = random.sample(nodes, min(count, len(nodes)))

    return {
        "nodes": [
            {"lat": data.get("y"), "lng": data.get("x"), "node_id": node_id}
            for node_id, data in sample
        ]
    }


# ============ Graph Coloring Endpoints ============

@router.post("/coloring", response_model=AlgorithmResult)
async def run_graph_coloring(
    max_nodes: int = Query(200, ge=10, le=500),
    include_steps: bool = Query(False),
    service: AlgorithmService = Depends(get_algorithm_service),
):
    """
    Run Graph Coloring algorithm (DSATUR).

    Assigns colors to nodes so no adjacent nodes share colors.
    Useful for scheduling and resource allocation.
    """
    try:
        return service.run_graph_coloring(
            max_nodes=max_nodes,
            record_steps=include_steps,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ============ Knapsack Endpoints ============

@router.post("/knapsack", response_model=AlgorithmResult)
async def run_knapsack(
    budget: float = Query(10000, ge=10),
    max_edges: int = Query(50, ge=10, le=200),
    algorithm: str = Query("dp", enum=["dp", "greedy"]),
    include_steps: bool = Query(False),
    service: AlgorithmService = Depends(get_algorithm_service),
):
    """
    Run Knapsack algorithm for road maintenance optimization.

    - **budget**: Total budget for road maintenance
    - **max_edges**: Maximum roads to consider
    - **algorithm**: dp (optimal) or greedy (fast approximation)
    """
    try:
        return service.run_knapsack(
            budget=budget,
            max_edges=max_edges,
            algorithm=algorithm,
            record_steps=include_steps,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ============ AI Algorithm Endpoints ============

@router.post("/traffic_control", response_model=AlgorithmResult)
async def run_traffic_control(
    include_steps: bool = Query(False),
    service: AlgorithmService = Depends(get_algorithm_service),
):
    """
    Run a simulation of UCB + Skyline traffic control across the grid.
    """
    import random
    import math

    start_time = time.perf_counter()
    steps = []
    
    # Initialize 3x3 grid state
    nodes = list(service.graph.nodes())
    grid_queues = {n: {"N":0, "S":0, "E":0, "W":0} for n in nodes}
    grid_phases = {n: "Phase A" for n in nodes}
    
    # UCB State for each node
    ucb_states = {
        n: {
            "Q": {"Phase A": 0.0, "Phase B": 0.0},
            "N": {"Phase A": 0, "Phase B": 0},
            "t": 0,
            "last_green": {"Phase A": 0, "Phase B": 0}
        } for n in nodes
    }
    
    # Simulate 50 ticks
    for tick in range(50):
        step_data = {
            "step": tick,
            "description": f"Tick {tick}: Simulating Traffic",
            "nodes": {},
            "edges": []
        }
        
        # 1. Inject random traffic
        for n in nodes:
            if random.random() < 0.4:
                grid_queues[n]["N"] += random.randint(0, 5)
            if random.random() < 0.4:
                grid_queues[n]["S"] += random.randint(0, 5)
            if random.random() < 0.4:
                grid_queues[n]["E"] += random.randint(0, 5)
            if random.random() < 0.4:
                grid_queues[n]["W"] += random.randint(0, 5)
        
        # 2. Process UCB for each node
        for n in nodes:
            qA = max(grid_queues[n]["N"], grid_queues[n]["S"])
            qB = max(grid_queues[n]["E"], grid_queues[n]["W"])
            
            # Simple skyline: if one is completely empty, don't pick it
            candidates = ["Phase A", "Phase B"]
            
            best_phase = None
            best_score = -1
            for phase in candidates:
                na = ucb_states[n]["N"][phase]
                qa = ucb_states[n]["Q"][phase]
                if na == 0:
                    best_phase = phase
                    break
                explore = 2.0 * math.sqrt(math.log(ucb_states[n]["t"] + 1) / na)
                score = qa + explore
                if score > best_score:
                    best_score = score
                    best_phase = phase
                    
            if not best_phase: best_phase = grid_phases[n]
            
            # Execute Phase
            grid_phases[n] = best_phase
            
            # Clear cars
            cleared = 0
            if grid_phases[n] == "Phase A":
                cleared = min(5, grid_queues[n]["N"]) + min(5, grid_queues[n]["S"])
                grid_queues[n]["N"] -= min(5, grid_queues[n]["N"])
                grid_queues[n]["S"] -= min(5, grid_queues[n]["S"])
            else:
                cleared = min(5, grid_queues[n]["E"]) + min(5, grid_queues[n]["W"])
                grid_queues[n]["E"] -= min(5, grid_queues[n]["E"])
                grid_queues[n]["W"] -= min(5, grid_queues[n]["W"])

            # Update UCB
            prev = grid_phases[n]
            na_prev = ucb_states[n]["N"][prev]
            qa_prev = ucb_states[n]["Q"][prev]
            ucb_states[n]["N"][prev] += 1
            ucb_states[n]["Q"][prev] = qa_prev + (1.0 / (na_prev + 1)) * (cleared - qa_prev)
            ucb_states[n]["t"] += 1
                
            step_data["nodes"][n] = {
                "phase": grid_phases[n],
                "queues": grid_queues[n].copy()
            }
            
        steps.append(step_data)

    elapsed_ms = (time.perf_counter() - start_time) * 1000

    return AlgorithmResult(
        algorithm="traffic_control",
        result={
            "simulation_ticks": 50,
            "path_length": 50,
        },
        execution_time_ms=elapsed_ms,
        steps=steps if include_steps else None,
        metrics={},
    )


@router.post("/rl", response_model=AlgorithmResult)
async def run_reinforcement_learning(
    origin: Coordinate,
    destination: Coordinate,
    episodes: int = Query(100, ge=10, le=500),
    learning_rate: float = Query(0.1, ge=0.01, le=1.0),
    include_steps: bool = Query(False),
    service: AlgorithmService = Depends(get_algorithm_service),
):
    """
    Run Reinforcement Learning (Q-Learning) pathfinding.

    The agent learns to navigate by exploring the graph over multiple episodes.

    - **episodes**: Number of training episodes (more = better but slower)
    - **learning_rate**: Q-learning alpha parameter
    """
    try:
        return service.run_rl(
            origin=origin,
            destination=destination,
            episodes=episodes,
            learning_rate=learning_rate,
            record_steps=include_steps,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/gnn", response_model=AlgorithmResult)
async def run_graph_neural_network(
    origin: Coordinate,
    destination: Coordinate,
    num_layers: int = Query(3, ge=1, le=5),
    embedding_dim: int = Query(16, ge=8, le=64),
    include_steps: bool = Query(False),
    service: AlgorithmService = Depends(get_algorithm_service),
):
    """
    Run Graph Neural Network pathfinding.

    Uses message passing to compute node embeddings and predict paths.

    - **num_layers**: Number of GNN layers (more = larger receptive field)
    - **embedding_dim**: Dimension of node embeddings
    """
    try:
        return service.run_gnn(
            origin=origin,
            destination=destination,
            num_layers=num_layers,
            embedding_dim=embedding_dim,
            record_steps=include_steps,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/ai/compare")
async def compare_ai_algorithms(
    origin: Coordinate,
    destination: Coordinate,
    service: AlgorithmService = Depends(get_algorithm_service),
):
    """Compare AI algorithms (RL and GNN) with classical algorithms."""
    results = []

    # Classical
    for algo in [AlgorithmType.DIJKSTRA, AlgorithmType.ASTAR]:
        try:
            result = service.run_pathfinding(algo, origin, destination)
            results.append(result)
        except Exception:
            pass

    # RL
    try:
        rl_result = service.run_rl(origin, destination, episodes=50)
        results.append(rl_result)
    except Exception:
        pass

    # GNN
    try:
        gnn_result = service.run_gnn(origin, destination)
        results.append(gnn_result)
    except Exception:
        pass

    if not results:
        raise HTTPException(status_code=500, detail="All algorithms failed")

    return {
        "results": [
            {
                "algorithm": r.algorithm,
                "path_length": r.result.get("path_length") or len(r.result.get("path", [])),
                "execution_time_ms": r.execution_time_ms,
            }
            for r in results
        ],
        "fastest": min(results, key=lambda r: r.execution_time_ms).algorithm,
    }


# ============ Comparison & Benchmarking ============

@router.post("/compare", response_model=ComparisonResponse)
async def compare_algorithms(
    request: ComparisonRequest,
    service: AlgorithmService = Depends(get_algorithm_service),
):
    """Compare multiple pathfinding algorithms."""
    if not request.algorithms:
        request.algorithms = [AlgorithmType.DIJKSTRA, AlgorithmType.ASTAR]

    comparison = service.compare_pathfinding(
        request.origin,
        request.destination,
        request.algorithms,
    )

    if "error" in comparison:
        raise HTTPException(status_code=400, detail=comparison["error"])

    return ComparisonResponse(
        results=comparison["results"],
        winner=comparison["winner_speed"],
        comparison_metrics=comparison["comparison"],
    )


@router.get("/graph-metrics")
async def get_graph_metrics(
    service: AlgorithmService = Depends(get_algorithm_service),
):
    """Get graph metrics useful for algorithm analysis."""
    return service.get_graph_metrics()


@router.get("/benchmark")
async def benchmark_algorithms(
    origin_lat: float = Query(..., ge=-90, le=90),
    origin_lng: float = Query(..., ge=-180, le=180),
    dest_lat: float = Query(..., ge=-90, le=90),
    dest_lng: float = Query(..., ge=-180, le=180),
    iterations: int = Query(5, ge=1, le=20),
    service: AlgorithmService = Depends(get_algorithm_service),
):
    """Benchmark pathfinding algorithms with multiple iterations."""
    origin = Coordinate(lat=origin_lat, lng=origin_lng)
    destination = Coordinate(lat=dest_lat, lng=dest_lng)

    algorithms = [AlgorithmType.DIJKSTRA, AlgorithmType.ASTAR]
    benchmark_results = {}

    for algo in algorithms:
        times = []
        for _ in range(iterations):
            result = service.run_pathfinding(
                algo, origin, destination,
                record_steps=False,
            )
            times.append(result.execution_time_ms)

        benchmark_results[algo.value] = {
            "iterations": iterations,
            "times_ms": times,
            "avg_ms": sum(times) / len(times),
            "min_ms": min(times),
            "max_ms": max(times),
            "path_length": result.result.get("path_length"),
            "distance_m": result.result.get("distance_m"),
        }

    avg_times = {k: v["avg_ms"] for k, v in benchmark_results.items()}
    winner = min(avg_times, key=avg_times.get)

    return {
        "benchmark": benchmark_results,
        "winner": winner,
        "speedup": (
            max(avg_times.values()) / min(avg_times.values())
            if min(avg_times.values()) > 0 else 1
        ),
    }
