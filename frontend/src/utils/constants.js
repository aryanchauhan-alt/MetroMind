export const MAP_CONFIG = {
  center: [12.9352, 77.6245], // Koramangala center
  zoom: 15,
  minZoom: 13,
  maxZoom: 18,
  tileUrl: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: '&copy; OpenStreetMap contributors',
}

export const KORAMANGALA_BOUNDS = {
  north: 12.9450,
  south: 12.9250,
  east: 77.6350,
  west: 77.6100,
}

export const ALGORITHM_COLORS = {
  dijkstra: '#0ea5e9', // primary blue
  astar: '#22c55e',    // green
  mst: '#f97316',      // orange
  tsp: '#a855f7',      // purple
  graph_coloring: '#ec4899', // pink
  knapsack: '#eab308', // yellow
  rl: '#e94560',       // metro highlight
  gnn: '#06b6d4',      // cyan
}

export const ALGORITHM_NAMES = {
  dijkstra: "Dijkstra's Algorithm",
  astar: 'A* Search',
  mst: 'Minimum Spanning Tree',
  tsp: 'Traveling Salesman',
  graph_coloring: 'Graph Coloring',
  knapsack: 'Knapsack Problem',
  rl: 'Reinforcement Learning',
  gnn: 'Graph Neural Network',
}

export const NODE_STYLES = {
  default: {
    radius: 4,
    fillColor: '#64748b',
    fillOpacity: 0.6,
    color: '#94a3b8',
    weight: 1,
  },
  visited: {
    radius: 5,
    fillColor: '#0ea5e9',
    fillOpacity: 0.8,
    color: '#38bdf8',
    weight: 2,
  },
  current: {
    radius: 8,
    fillColor: '#e94560',
    fillOpacity: 1,
    color: '#fff',
    weight: 2,
  },
  path: {
    radius: 6,
    fillColor: '#22c55e',
    fillOpacity: 0.9,
    color: '#4ade80',
    weight: 2,
  },
  origin: {
    radius: 10,
    fillColor: '#22c55e',
    fillOpacity: 1,
    color: '#fff',
    weight: 3,
  },
  destination: {
    radius: 10,
    fillColor: '#ef4444',
    fillOpacity: 1,
    color: '#fff',
    weight: 3,
  },
}

export const PATH_STYLES = {
  default: {
    color: '#64748b',
    weight: 2,
    opacity: 0.5,
  },
  route: {
    color: '#0ea5e9',
    weight: 4,
    opacity: 0.9,
  },
  visited: {
    color: '#38bdf8',
    weight: 2,
    opacity: 0.4,
    dashArray: '5, 5',
  },
}

export const ANIMATION_DELAYS = {
  fast: 20,
  normal: 50,
  slow: 100,
  verySlow: 200,
}
