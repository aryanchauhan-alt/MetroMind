# MetroMind - Urban Intelligence Platform

A production-grade urban intelligence platform for visualizing and comparing graph algorithms on real Bengaluru (Koramangala) road network data.

## Features

### Classical Algorithms
- **Dijkstra's Algorithm** - Shortest path with step-by-step visualization
- **A* Search** - Heuristic-guided pathfinding with performance metrics
- **Minimum Spanning Tree** - Prim's and Kruskal's algorithms
- **Traveling Salesman Problem** - Nearest neighbor and 2-opt heuristics
- **Graph Coloring** - DSATUR algorithm for node coloring
- **Knapsack Problem** - Road maintenance optimization

### AI Algorithms
- **Reinforcement Learning** - Q-Learning agent for pathfinding
- **Graph Neural Network** - Message-passing GNN for path prediction

### Visualization
- Interactive map with Leaflet
- Step-by-step algorithm execution
- Real-time WebSocket updates
- Performance comparison charts

## Project Structure

```
MetroMind/
├── backend/
│   ├── app/
│   │   ├── algorithms/
│   │   │   ├── classical/   # Dijkstra, A*, MST, TSP, etc.
│   │   │   └── ai/          # RL Router, GNN Predictor
│   │   ├── api/routes/      # REST & WebSocket endpoints
│   │   ├── services/        # Algorithm & graph services
│   │   ├── models/          # Pydantic schemas
│   │   └── core/            # Graph loading, dependencies
│   ├── tests/
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── pages/           # Dashboard, Routing, Algorithms, Comparison
│   │   ├── hooks/           # useWebSocket, useAlgorithm, useGraph
│   │   └── services/        # API client
│   └── package.json
└── README.md
```

## Getting Started

### Prerequisites
- Python 3.10+
- Node.js 18+

### Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start the server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Note: On first run, the backend will download Koramangala road network data from OpenStreetMap (this may take a minute).

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

The app will be available at `http://localhost:5173` (frontend) with API at `http://localhost:8000`.

## API Endpoints

### REST Endpoints
- `GET /api/algorithms/list` - List all available algorithms
- `POST /api/routing/find` - Find route between two points
- `POST /api/algorithms/mst` - Run MST algorithm
- `POST /api/algorithms/tsp` - Run TSP algorithm
- `POST /api/algorithms/coloring` - Run graph coloring
- `POST /api/algorithms/rl` - Run RL pathfinding
- `POST /api/algorithms/gnn` - Run GNN pathfinding
- `POST /api/algorithms/ai/compare` - Compare AI vs classical algorithms

### WebSocket
- `ws://localhost:8000/ws/algorithm/{client_id}` - Real-time algorithm streaming

## Usage

1. **Dashboard** - Overview of graph metrics and available algorithms
2. **Routing** - Find routes using Dijkstra or A* with map visualization
3. **Algorithms** - Run and visualize any algorithm step-by-step
4. **Comparison** - Benchmark algorithms against each other

## Technologies

### Backend
- FastAPI with WebSocket support
- NetworkX for graph operations
- OSMnx for real OpenStreetMap data
- NumPy for AI algorithm computations

### Frontend
- React 18 with Vite
- Tailwind CSS
- Framer Motion for animations
- Leaflet for maps
- Recharts for visualizations

## License

MIT
