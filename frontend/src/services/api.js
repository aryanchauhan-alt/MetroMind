import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    console.error('API Error:', error.response?.data || error.message)
    return Promise.reject(error)
  }
)

export const graphApi = {
  getInfo: () => api.get('/graph/info'),
  getStats: () => api.get('/graph/stats'),
  getData: (limit = 500) => api.get(`/graph/data?limit=${limit}`),
  getBounds: () => api.get('/graph/bounds'),
  getNearestNode: (lat, lng) => api.get(`/graph/nearest?lat=${lat}&lng=${lng}`),
  getSubgraph: (lat, lng, radius = 50) =>
    api.get(`/graph/subgraph?lat=${lat}&lng=${lng}&radius=${radius}`),
}

export const routingApi = {
  findRoute: (origin, destination, algorithm = 'astar', includeSteps = false) =>
    api.post(`/routing/find?include_steps=${includeSteps}`, {
      origin,
      destination,
      algorithm,
    }),

  quickRoute: (originLat, originLng, destLat, destLng, algorithm = 'astar') =>
    api.get('/routing/quick', {
      params: {
        origin_lat: originLat,
        origin_lng: originLng,
        dest_lat: destLat,
        dest_lng: destLng,
        algorithm,
      },
    }),

  validatePoints: (origin, destination) =>
    api.post('/routing/validate-points', null, {
      params: { origin, destination },
    }),

  compare: (origin, destination, algorithms) =>
    api.post('/routing/compare', {
      origin,
      destination,
      algorithms,
    }),
}

export const algorithmsApi = {
  list: () => api.get('/algorithms/list'),
  getInfo: (algorithmId) => api.get(`/algorithms/info/${algorithmId}`),

  run: (algorithmType, origin, destination, includeSteps = false) =>
    api.post(`/algorithms/run/${algorithmType}?include_steps=${includeSteps}`, {
      origin,
      destination,
    }),

  runQuick: (algorithm, originLat, originLng, destLat, destLng) =>
    api.post('/algorithms/run/quick', null, {
      params: {
        algorithm,
        origin_lat: originLat,
        origin_lng: originLng,
        dest_lat: destLat,
        dest_lng: destLng,
      },
    }),

  runMST: (algorithm = 'prim', maxNodes = 100, includeSteps = false) =>
    api.post(`/algorithms/mst?algorithm=${algorithm}&max_nodes=${maxNodes}&include_steps=${includeSteps}`),

  runTSP: (nodes, algorithm = '2opt', includeSteps = false) =>
    api.post(`/algorithms/tsp?algorithm=${algorithm}&include_steps=${includeSteps}`, nodes),

  getTSPSampleNodes: (count = 5) =>
    api.get(`/algorithms/tsp/sample?count=${count}`),

  runColoring: (maxNodes = 200, includeSteps = false) =>
    api.post(`/algorithms/coloring?max_nodes=${maxNodes}&include_steps=${includeSteps}`),

  runKnapsack: (budget = 10000, maxEdges = 50, algorithm = 'dp', includeSteps = false) =>
    api.post(`/algorithms/knapsack?budget=${budget}&max_edges=${maxEdges}&algorithm=${algorithm}&include_steps=${includeSteps}`),

  runRL: (origin, destination, episodes = 100, learningRate = 0.1, includeSteps = false) =>
    api.post(`/algorithms/rl?episodes=${episodes}&learning_rate=${learningRate}&include_steps=${includeSteps}`, {
      origin,
      destination,
    }),

  runGNN: (origin, destination, numLayers = 3, embeddingDim = 16, includeSteps = false) =>
    api.post(`/algorithms/gnn?num_layers=${numLayers}&embedding_dim=${embeddingDim}&include_steps=${includeSteps}`, {
      origin,
      destination,
    }),

  compareAI: (origin, destination) =>
    api.post('/algorithms/ai/compare', { origin, destination }),

  compare: (origin, destination, algorithms) =>
    api.post('/algorithms/compare', {
      origin,
      destination,
      algorithms,
    }),

  benchmark: (originLat, originLng, destLat, destLng, iterations = 5) =>
    api.get('/algorithms/benchmark', {
      params: {
        origin_lat: originLat,
        origin_lng: originLng,
        dest_lat: destLat,
        dest_lng: destLng,
        iterations,
      },
    }),

  getGraphMetrics: () => api.get('/algorithms/graph-metrics'),
}

export const healthApi = {
  check: () => api.get('/health'),
  getApiInfo: () => api.get('/api'),
}

export default api
