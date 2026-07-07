/*
 * Example graph definitions for the Theory page.
 * Steps are generated dynamically by frontend solvers.
 */

export const theoryData = {
  bfs: {
    id: 'bfs',
    name: 'BFS — Breadth First Search',
    concept: 'BFS explores nodes level by level using a Queue. It visits all nearby nodes before going deeper, guaranteeing the shortest path in unweighted graphs.',
    useCase: 'Emergency road scanning — ambulance starts at one junction and BFS explores nearest roads first to find shortest unweighted path.',
    complexity: 'O(V + E)',
    exampleGraphs: {
      'Tree Graph': {
        nodes: [
          { id: 'A', x: 450, y: 50 },
          { id: 'B', x: 250, y: 150 },
          { id: 'C', x: 650, y: 150 },
          { id: 'D', x: 150, y: 270 },
          { id: 'E', x: 350, y: 270 },
          { id: 'F', x: 550, y: 270 },
          { id: 'G', x: 750, y: 270 },
        ],
        edges: [
          { source: 'A', target: 'B', weight: '' },
          { source: 'A', target: 'C', weight: '' },
          { source: 'B', target: 'D', weight: '' },
          { source: 'B', target: 'E', weight: '' },
          { source: 'C', target: 'F', weight: '' },
          { source: 'C', target: 'G', weight: '' },
        ],
        defaultSource: 'A',
      },
      'Cycle Graph': {
        nodes: [
          { id: '1', x: 450, y: 60 },
          { id: '2', x: 250, y: 160 },
          { id: '3', x: 650, y: 160 },
          { id: '4', x: 250, y: 320 },
          { id: '5', x: 650, y: 320 },
          { id: '6', x: 450, y: 420 },
        ],
        edges: [
          { source: '1', target: '2', weight: '' },
          { source: '1', target: '3', weight: '' },
          { source: '2', target: '4', weight: '' },
          { source: '3', target: '5', weight: '' },
          { source: '4', target: '6', weight: '' },
          { source: '5', target: '6', weight: '' },
          { source: '2', target: '3', weight: '' },
        ],
        defaultSource: '1',
      },
    },
  },

  dfs: {
    id: 'dfs',
    name: 'DFS — Depth First Search',
    concept: 'DFS explores deeply before backtracking using a Stack or recursion. It goes as far as possible along one branch before trying alternatives.',
    useCase: 'Road inspection system — vehicle explores one route to its dead end, then backtracks to check other branches.',
    complexity: 'O(V + E)',
    exampleGraphs: {
      'Tree Graph': {
        nodes: [
          { id: 'A', x: 450, y: 50 },
          { id: 'B', x: 250, y: 170 },
          { id: 'C', x: 650, y: 170 },
          { id: 'D', x: 150, y: 310 },
          { id: 'E', x: 350, y: 310 },
        ],
        edges: [
          { source: 'A', target: 'B', weight: '' },
          { source: 'A', target: 'C', weight: '' },
          { source: 'B', target: 'D', weight: '' },
          { source: 'B', target: 'E', weight: '' },
        ],
        defaultSource: 'A',
      },
      'Connected Graph': {
        nodes: [
          { id: '1', x: 200, y: 80 },
          { id: '2', x: 500, y: 80 },
          { id: '3', x: 700, y: 250 },
          { id: '4', x: 400, y: 400 },
          { id: '5', x: 100, y: 300 },
        ],
        edges: [
          { source: '1', target: '2', weight: '' },
          { source: '2', target: '3', weight: '' },
          { source: '3', target: '4', weight: '' },
          { source: '4', target: '5', weight: '' },
          { source: '5', target: '1', weight: '' },
          { source: '1', target: '3', weight: '' },
        ],
        defaultSource: '1',
      },
    },
  },

  dijkstra: {
    id: 'dijkstra',
    name: "Dijkstra's Algorithm",
    concept: 'Finds the shortest weighted path from a source to all other nodes using a Priority Queue (min-heap). Always expands the node with smallest known distance.',
    useCase: 'Ambulance routing — find fastest route from hospital to accident, accounting for road distances and traffic weights.',
    complexity: 'O((V + E) log V)',
    exampleGraphs: {
      'Small Weighted': {
        nodes: [
          { id: 'A', x: 100, y: 250 },
          { id: 'B', x: 300, y: 100 },
          { id: 'C', x: 300, y: 400 },
          { id: 'D', x: 550, y: 250 },
          { id: 'E', x: 780, y: 250 },
        ],
        edges: [
          { source: 'A', target: 'B', weight: '4' },
          { source: 'A', target: 'C', weight: '2' },
          { source: 'B', target: 'D', weight: '5' },
          { source: 'C', target: 'D', weight: '1' },
          { source: 'C', target: 'B', weight: '1' },
          { source: 'D', target: 'E', weight: '3' },
        ],
        defaultSource: 'A', defaultDest: 'E',
      },
      'City Grid': {
        nodes: [
          { id: '1', x: 100, y: 100 },
          { id: '2', x: 350, y: 100 },
          { id: '3', x: 600, y: 100 },
          { id: '4', x: 100, y: 350 },
          { id: '5', x: 350, y: 350 },
          { id: '6', x: 600, y: 350 },
        ],
        edges: [
          { source: '1', target: '2', weight: '2' },
          { source: '2', target: '3', weight: '3' },
          { source: '1', target: '4', weight: '6' },
          { source: '2', target: '5', weight: '1' },
          { source: '3', target: '6', weight: '4' },
          { source: '4', target: '5', weight: '2' },
          { source: '5', target: '6', weight: '5' },
        ],
        defaultSource: '1', defaultDest: '6',
      },
    },
  },

  astar: {
    id: 'astar',
    name: "A* Search Algorithm",
    concept: 'Improved Dijkstra using a heuristic function. f(n) = g(n) + h(n) where g(n) is the cost from start and h(n) is the estimated cost to goal (Euclidean distance). Explores fewer nodes by preferring nodes closer to the goal.',
    useCase: 'Smart navigation — GPS predicts direction toward destination and explores fewer roads than Dijkstra.',
    complexity: 'O(E) best case, O(V²) worst',
    exampleGraphs: {
      'Heuristic Demo': {
        nodes: [
          { id: 'S', x: 100, y: 250 },
          { id: 'A', x: 300, y: 100 },
          { id: 'B', x: 300, y: 400 },
          { id: 'C', x: 550, y: 100 },
          { id: 'D', x: 550, y: 400 },
          { id: 'G', x: 780, y: 250 },
        ],
        edges: [
          { source: 'S', target: 'A', weight: '1' },
          { source: 'S', target: 'B', weight: '1' },
          { source: 'A', target: 'C', weight: '2' },
          { source: 'B', target: 'D', weight: '5' },
          { source: 'C', target: 'G', weight: '1' },
          { source: 'D', target: 'G', weight: '1' },
        ],
        defaultSource: 'S', defaultDest: 'G',
      },
      'Maze-like': {
        nodes: [
          { id: 'S', x: 80, y: 250 },
          { id: '1', x: 250, y: 100 },
          { id: '2', x: 250, y: 400 },
          { id: '3', x: 450, y: 250 },
          { id: '4', x: 650, y: 100 },
          { id: '5', x: 650, y: 400 },
          { id: 'G', x: 820, y: 250 },
        ],
        edges: [
          { source: 'S', target: '1', weight: '2' },
          { source: 'S', target: '2', weight: '4' },
          { source: '1', target: '3', weight: '3' },
          { source: '2', target: '3', weight: '1' },
          { source: '3', target: '4', weight: '2' },
          { source: '3', target: '5', weight: '6' },
          { source: '4', target: 'G', weight: '1' },
          { source: '5', target: 'G', weight: '2' },
        ],
        defaultSource: 'S', defaultDest: 'G',
      },
    },
  },

  prim: {
    id: 'prim',
    name: "Prim's Minimum Spanning Tree",
    concept: 'Grows an MST from one node by always adding the cheapest edge connecting the tree to a new node. Greedy approach guaranteeing optimal total edge cost.',
    useCase: 'Emergency zone planning — connect all city zones with minimum total cable/road length.',
    complexity: 'O(E log V)',
    exampleGraphs: {
      'Standard MST': {
        nodes: [
          { id: '1', x: 200, y: 120 },
          { id: '2', x: 450, y: 80 },
          { id: '3', x: 700, y: 120 },
          { id: '4', x: 200, y: 360 },
          { id: '5', x: 450, y: 400 },
          { id: '6', x: 700, y: 360 },
        ],
        edges: [
          { source: '1', target: '2', weight: '2' },
          { source: '1', target: '4', weight: '1' },
          { source: '2', target: '3', weight: '3' },
          { source: '2', target: '5', weight: '10' },
          { source: '3', target: '6', weight: '5' },
          { source: '4', target: '5', weight: '4' },
          { source: '5', target: '6', weight: '6' },
          { source: '2', target: '4', weight: '3' },
        ],
        defaultSource: '1',
      },
    },
  },

  coloring: {
    id: 'coloring',
    name: "Graph Coloring (Welsh-Powell)",
    concept: 'Assign colors to nodes so that no two adjacent nodes share the same color. Welsh-Powell sorts nodes by degree (most connected first) then greedily assigns the smallest available color.',
    useCase: 'Traffic signal scheduling — conflicting intersection directions cannot have green simultaneously. Each color = one signal phase.',
    complexity: 'O(V²)',
    exampleGraphs: {
      'Intersection': {
        nodes: [
          { id: 'N', x: 450, y: 80 },
          { id: 'S', x: 450, y: 400 },
          { id: 'E', x: 700, y: 240 },
          { id: 'W', x: 200, y: 240 },
        ],
        edges: [
          { source: 'N', target: 'S', weight: 'conflict' },
          { source: 'E', target: 'W', weight: 'conflict' },
          { source: 'N', target: 'E', weight: 'conflict' },
          { source: 'S', target: 'W', weight: 'conflict' },
        ],
      },
      'Petersen': {
        nodes: [
          { id: '1', x: 450, y: 40 },
          { id: '2', x: 700, y: 180 },
          { id: '3', x: 600, y: 420 },
          { id: '4', x: 300, y: 420 },
          { id: '5', x: 200, y: 180 },
        ],
        edges: [
          { source: '1', target: '2', weight: 'conflict' },
          { source: '2', target: '3', weight: 'conflict' },
          { source: '3', target: '4', weight: 'conflict' },
          { source: '4', target: '5', weight: 'conflict' },
          { source: '5', target: '1', weight: 'conflict' },
          { source: '1', target: '3', weight: 'conflict' },
          { source: '1', target: '4', weight: 'conflict' },
        ],
      },
    },
  },

  tsp: {
    id: 'tsp',
    name: "Travelling Salesman Problem (TSP)",
    concept: 'Find the shortest tour visiting all nodes exactly once and returning to the start. NP-Hard — solved here with Nearest Neighbor heuristic + 2-Opt improvement.',
    useCase: 'Delivery routing — courier must visit all addresses in minimum total distance.',
    complexity: 'O(N!) Brute Force · O(N² 2ᴺ) Held-Karp · O(N²) Nearest Neighbor',
    exampleGraphs: {
      'Square + Center': {
        nodes: [
          { id: 'A', x: 200, y: 100 },
          { id: 'B', x: 700, y: 100 },
          { id: 'C', x: 700, y: 400 },
          { id: 'D', x: 200, y: 400 },
          { id: 'E', x: 450, y: 250 },
        ],
        edges: [
          { source: 'A', target: 'B', weight: '10' },
          { source: 'B', target: 'C', weight: '10' },
          { source: 'C', target: 'D', weight: '10' },
          { source: 'D', target: 'A', weight: '10' },
          { source: 'A', target: 'E', weight: '7' },
          { source: 'B', target: 'E', weight: '7' },
          { source: 'C', target: 'E', weight: '7' },
          { source: 'D', target: 'E', weight: '7' },
          { source: 'A', target: 'C', weight: '14' },
          { source: 'B', target: 'D', weight: '14' },
        ],
        defaultSource: 'A',
      },
      'Small Grid': {
        nodes: [
          { id: '1', x: 200, y: 120 },
          { id: '2', x: 450, y: 120 },
          { id: '3', x: 700, y: 120 },
          { id: '4', x: 200, y: 380 },
          { id: '5', x: 450, y: 380 },
          { id: '6', x: 700, y: 380 },
        ],
        edges: [
          { source: '1', target: '2', weight: '5' },
          { source: '2', target: '3', weight: '5' },
          { source: '1', target: '4', weight: '8' },
          { source: '2', target: '5', weight: '8' },
          { source: '3', target: '6', weight: '8' },
          { source: '4', target: '5', weight: '5' },
          { source: '5', target: '6', weight: '5' },
          { source: '1', target: '5', weight: '9' },
          { source: '2', target: '6', weight: '9' },
          { source: '2', target: '4', weight: '9' },
        ],
        defaultSource: '1',
      },
    },
  },

  knapsack: {
    id: 'knapsack',
    name: "0/1 Knapsack Problem",
    concept: 'Maximize total value of selected items without exceeding weight capacity. Uses Dynamic Programming to build an optimal solution bottom-up.',
    useCase: 'Emergency resource allocation — limited budget, choose which city roads to repair to maximize population coverage.',
    complexity: 'O(N × W)',
    exampleGraphs: {
      '3 Items, Cap 5': {
        nodes: [
          { id: 'R1', x: 200, y: 250, label: 'Cost:2, Val:3' },
          { id: 'R2', x: 450, y: 250, label: 'Cost:3, Val:4' },
          { id: 'R3', x: 700, y: 250, label: 'Cost:4, Val:5' },
        ],
        edges: [],
        capacity: 5,
      },
      '4 Items, Cap 7': {
        nodes: [
          { id: 'A', x: 150, y: 250, label: 'Cost:1, Val:1' },
          { id: 'B', x: 350, y: 250, label: 'Cost:3, Val:4' },
          { id: 'C', x: 550, y: 250, label: 'Cost:4, Val:5' },
          { id: 'D', x: 750, y: 250, label: 'Cost:5, Val:7' },
        ],
        edges: [],
        capacity: 7,
      },
    },
  },

  floydwarshall: {
    id: 'floydwarshall',
    name: "Floyd-Warshall Algorithm",
    concept: 'Finds shortest paths between ALL pairs of nodes using Dynamic Programming. Iterates through each node as a potential intermediate point.',
    useCase: 'Global traffic rerouting — when congestion occurs anywhere, the system instantly knows alternate routes between every pair of locations.',
    complexity: 'O(V³)',
    exampleGraphs: {
      'Small Directed': {
        nodes: [
          { id: '1', x: 250, y: 150 },
          { id: '2', x: 600, y: 150 },
          { id: '3', x: 250, y: 380 },
          { id: '4', x: 600, y: 380 },
        ],
        edges: [
          { source: '1', target: '2', weight: '3' },
          { source: '2', target: '4', weight: '1' },
          { source: '4', target: '3', weight: '2' },
          { source: '1', target: '3', weight: '8' },
        ],
      },
    },
  },

  skyline: {
    id: 'skyline',
    name: "Skyline (Pareto) Filtering",
    concept: 'Reduces decision space by filtering out "dominated" options. If the North road clears fewer cars AND has been waiting less time than the East road, then North is objectively worse and is pruned from consideration. We evaluate roads one by one (North, South, East, West) individually to filter out the bad options.',
    useCase: 'Traffic Signal Selection — quickly eliminate non-critical roads so the AI only evaluates the most urgent directions across the city.',
    complexity: 'O(N²)',
    exampleGraphs: {
      'Individual Roads': {
        nodes: [
          { id: 'North Road', x: 450, y: 100, label: 'Queue: 18, Wait: 25s', color: 'text-thonik-black' },
          { id: 'East Road', x: 700, y: 250, label: 'Queue: 2, Wait: 10s', color: 'text-thonik-black' },
          { id: 'South Road', x: 450, y: 400, label: 'Queue: 12, Wait: 45s', color: 'text-thonik-black' },
          { id: 'West Road', x: 200, y: 250, label: 'Queue: 8, Wait: 15s', color: 'text-thonik-black' },
        ],
        edges: [],
      },
    },
  },

  ucb: {
    id: 'ucb',
    name: "UCB (Upper Confidence Bound)",
    concept: 'A Multi-Armed Bandit algorithm that balances Exploitation (picking the historically best green light road) with Exploration (testing roads we haven\'t tried in a while). Score = Q(a) + c * sqrt(ln(t) / N(a)). We treat North, South, East, and West as completely separate options and evaluate them one by one to find the absolute best individual road.',
    useCase: 'Adaptive Traffic Lights — continuously learns which individual road clears the most cars, adapting instantly to rush hour changes.',
    complexity: 'O(1) per step',
    exampleGraphs: {
      'Traffic Lights': {
        nodes: [
          { id: 'North Road', x: 450, y: 100, label: 'Reward: 18.5, Visits: 10', color: 'text-thonik-black' },
          { id: 'East Road', x: 700, y: 250, label: 'Reward: 6.2, Visits: 3', color: 'text-thonik-black' },
          { id: 'South Road', x: 450, y: 400, label: 'Reward: 14.1, Visits: 8', color: 'text-thonik-black' },
          { id: 'West Road', x: 200, y: 250, label: 'Reward: 2.1, Visits: 1', color: 'text-thonik-black' },
        ],
        edges: [],
      },
    },
  },
}
