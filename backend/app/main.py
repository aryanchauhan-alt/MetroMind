from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.config import get_settings
from app.api.routes import graph, routing, algorithms, websocket, analytics

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Load SSOT graph
    from app.core.graph_loader import create_city_graph
    from app.services.mqtt_service import MQTTService
    
    app.state.graph = create_city_graph()
    print(f"SSOT City Graph loaded: {app.state.graph.number_of_nodes()} nodes, {app.state.graph.number_of_edges()} edges")
    
    # Startup: MQTT Service
    app.state.mqtt_service = MQTTService(app.state.graph)
    app.state.mqtt_service.start()
    
    yield
    # Shutdown: Cleanup
    app.state.mqtt_service.stop()
    print("Shutting down MetroMind...")


app = FastAPI(
    title="MetroMind API",
    description="Urban Intelligence Platform for Bengaluru",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(graph.router, prefix="/api/graph", tags=["Graph"])
app.include_router(routing.router, prefix="/api/routing", tags=["Routing"])
app.include_router(algorithms.router, prefix="/api/algorithms", tags=["Algorithms"])
app.include_router(websocket.router, prefix="/ws", tags=["WebSocket"])
app.include_router(analytics.router, prefix="/api/analytics", tags=["Analytics"])


@app.get("/", tags=["Health"])
async def root():
    graph = app.state.graph
    return {
        "service": "MetroMind",
        "status": "running",
        "version": "1.0.0",
        "location": "Koramangala, Bengaluru",
        "graph": {
            "nodes": graph.number_of_nodes(),
            "edges": graph.number_of_edges(),
        },
    }



@app.get("/health", tags=["Health"])
async def health_check():
    graph = app.state.graph
    return {
        "status": "healthy",
        "graph_loaded": graph is not None,
        "nodes": graph.number_of_nodes() if graph else 0,
        "edges": graph.number_of_edges() if graph else 0,
    }


@app.get("/api", tags=["Health"])
async def api_info():
    return {
        "name": "MetroMind API",
        "version": "1.0.0",
        "endpoints": {
            "graph": "/api/graph",
            "routing": "/api/routing",
            "algorithms": "/api/algorithms",
            "websocket": "/ws",
        },
        "docs": "/docs",
        "openapi": "/openapi.json",
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.reload,
    )
