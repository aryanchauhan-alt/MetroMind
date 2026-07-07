/*
 * MetroMind — Frontend Algorithm Solvers
 * Pure JS implementations producing step-by-step traces.
 * Each solver: (nodes, edges, config) => Step[]
 */

// ── Helpers ─────────────────────────────────────────────
function buildAdj(nodes, edges, directed = false) {
  const adj = {}
  nodes.forEach(n => { adj[n.id] = [] })
  edges.forEach(e => {
    const w = parseFloat(e.weight) || 1
    adj[e.source]?.push({ to: e.target, w })
    if (!directed) adj[e.target]?.push({ to: e.source, w })
  })
  return adj
}

function euclidean(a, b) {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2)
}

function nodeById(nodes, id) {
  return nodes.find(n => n.id === id)
}

// ── BFS ─────────────────────────────────────────────────
export function solveBFS(nodes, edges, config = {}) {
  const adj = buildAdj(nodes, edges)
  const source = config.source || nodes[0]?.id
  const steps = []
  const visited = new Set()
  const queue = [source]
  visited.add(source)

  steps.push({
    text: `INIT: Start BFS from node ${source}. Queue: [${source}]`,
    current: null, visited: [], queue: [source],
    highlightEdges: [],
  })

  while (queue.length > 0) {
    const curr = queue.shift()
    const neighbors = (adj[curr] || []).filter(n => !visited.has(n.to))
    const newVisited = [...visited]

    neighbors.forEach(n => {
      visited.add(n.to)
      queue.push(n.to)
    })

    steps.push({
      text: `EXPLORE ${curr}: Dequeue ${curr}. ${neighbors.length > 0 ? `Enqueue neighbors: ${neighbors.map(n=>n.to).join(', ')}.` : 'No unvisited neighbors.'} Queue: [${queue.join(', ')}]`,
      current: curr, visited: [...visited], queue: [...queue],
      highlightEdges: neighbors.map(n => `${curr}-${n.to}`),
    })
  }

  steps.push({
    text: `BFS COMPLETE. Visited ${visited.size} nodes in total.`,
    current: null, visited: [...visited], queue: [],
    highlightEdges: [],
  })
  return steps
}

// ── DFS ─────────────────────────────────────────────────
export function solveDFS(nodes, edges, config = {}) {
  const adj = buildAdj(nodes, edges)
  const source = config.source || nodes[0]?.id
  const steps = []
  const visited = new Set()
  const stack = [source]

  steps.push({
    text: `INIT: Start DFS from node ${source}. Stack: [${source}]`,
    current: null, visited: [], stack: [source],
    highlightEdges: [],
  })

  while (stack.length > 0) {
    const curr = stack.pop()
    if (visited.has(curr)) continue
    visited.add(curr)

    const neighbors = (adj[curr] || []).filter(n => !visited.has(n.to))
    neighbors.reverse().forEach(n => stack.push(n.to))

    steps.push({
      text: `EXPLORE ${curr}: Pop ${curr}. ${neighbors.length > 0 ? `Push neighbors: ${neighbors.map(n=>n.to).join(', ')}.` : 'Dead end — backtrack.'} Stack: [${stack.join(', ')}]`,
      current: curr, visited: [...visited], stack: [...stack],
      highlightEdges: neighbors.map(n => `${curr}-${n.to}`),
    })
  }

  steps.push({
    text: `DFS COMPLETE. Visited ${visited.size} nodes.`,
    current: null, visited: [...visited], stack: [],
    highlightEdges: [],
  })
  return steps
}

// ── Dijkstra ────────────────────────────────────────────
export function solveDijkstra(nodes, edges, config = {}) {
  const adj = buildAdj(nodes, edges)
  const source = config.source || nodes[0]?.id
  const dest = config.dest || nodes[nodes.length - 1]?.id
  const steps = []

  const dist = {}, prev = {}, visited = new Set()
  nodes.forEach(n => { dist[n.id] = Infinity; prev[n.id] = null })
  dist[source] = 0

  // Priority queue (simple array)
  const pq = [{ id: source, d: 0 }]

  steps.push({
    text: `INIT: d[${source}] = 0. All others = ∞. PQ: [${source}:0]`,
    current: null, visited: [], distances: { ...dist }, frontier: [source],
    highlightEdges: [], prev: { ...prev },
  })

  while (pq.length > 0) {
    pq.sort((a, b) => a.d - b.d)
    const { id: curr } = pq.shift()
    if (visited.has(curr)) continue
    visited.add(curr)

    const updates = []
    for (const { to, w } of (adj[curr] || [])) {
      if (visited.has(to)) continue
      const newDist = dist[curr] + w
      if (newDist < dist[to]) {
        const old = dist[to]
        dist[to] = newDist
        prev[to] = curr
        pq.push({ id: to, d: newDist })
        updates.push(`d[${to}] = ${dist[curr]}+${w} = ${newDist}${old < Infinity ? ` < ${old}, update` : ''}`)
      }
    }

    const frontier = pq.filter(p => !visited.has(p.id)).map(p => p.id)
    steps.push({
      text: `EXPLORE ${curr} (d=${dist[curr]}): ${updates.length > 0 ? updates.join('. ') + '.' : 'No updates.'} PQ: [${frontier.map(f => `${f}:${dist[f]}`).join(', ')}]`,
      current: curr, visited: [...visited], distances: { ...dist },
      frontier, highlightEdges: updates.length > 0 ? (adj[curr]||[]).map(n=>`${curr}-${n.to}`) : [],
      prev: { ...prev },
    })

    if (curr === dest) break
  }

  // Reconstruct path
  const path = []
  let c = dest
  while (c) { path.unshift(c); c = prev[c] }
  if (path[0] !== source) path.length = 0

  steps.push({
    text: path.length > 0
      ? `DONE: Shortest path ${source}→${dest}: ${path.join(' → ')}. Distance: ${dist[dest]}`
      : `DONE: No path from ${source} to ${dest}.`,
    current: null, visited: [...visited], distances: { ...dist },
    frontier: [], highlightEdges: [], prev: { ...prev },
    path,
  })
  return steps
}

// ── A* ──────────────────────────────────────────────────
export function solveAStar(nodes, edges, config = {}) {
  const adj = buildAdj(nodes, edges)
  const source = config.source || nodes[0]?.id
  const dest = config.dest || nodes[nodes.length - 1]?.id
  const steps = []
  const goalNode = nodeById(nodes, dest)

  // Heuristic: Euclidean distance scaled to edge weights
  const maxEdgeW = Math.max(...edges.map(e => parseFloat(e.weight) || 1), 1)
  const maxDist = Math.max(...nodes.map(a => nodes.map(b => euclidean(a, b))).flat(), 1)
  const heuristic = (id) => {
    const n = nodeById(nodes, id)
    if (!n || !goalNode) return 0
    return Math.round((euclidean(n, goalNode) / maxDist) * maxEdgeW * 3 * 10) / 10
  }

  const g = {}, f = {}, prev = {}, visited = new Set()
  nodes.forEach(n => { g[n.id] = Infinity; f[n.id] = Infinity; prev[n.id] = null })
  g[source] = 0
  f[source] = heuristic(source)

  const open = [{ id: source, f: f[source] }]
  const hScores = {}
  nodes.forEach(n => { hScores[n.id] = heuristic(n.id) })

  steps.push({
    text: `INIT: g[${source}]=0, h[${source}]=${hScores[source]}, f[${source}]=${f[source]}. Open: [${source}]`,
    current: null, visited: [], g_scores: { ...g }, h_scores: { ...hScores },
    f_scores: { ...f }, frontier: [source], highlightEdges: [], prev: { ...prev },
  })

  while (open.length > 0) {
    open.sort((a, b) => a.f - b.f)
    const { id: curr } = open.shift()
    if (visited.has(curr)) continue
    visited.add(curr)

    const updates = []
    for (const { to, w } of (adj[curr] || [])) {
      if (visited.has(to)) continue
      const newG = g[curr] + w
      if (newG < g[to]) {
        g[to] = newG
        f[to] = newG + hScores[to]
        prev[to] = curr
        open.push({ id: to, f: f[to] })
        updates.push(`g[${to}]=${newG}, h[${to}]=${hScores[to]}, f[${to}]=${f[to]}`)
      }
    }

    const frontier = [...new Set(open.filter(p => !visited.has(p.id)).map(p => p.id))]
    steps.push({
      text: `EXPLORE ${curr}: g=${g[curr]}, h=${hScores[curr]}, f=${f[curr]}. ${updates.length > 0 ? updates.join('. ') + '.' : 'No improvements.'} Open: [${frontier.map(id => `${id}:f=${f[id]}`).join(', ')}]`,
      current: curr, visited: [...visited], g_scores: { ...g }, h_scores: { ...hScores },
      f_scores: { ...f }, frontier, highlightEdges: (adj[curr]||[]).map(n=>`${curr}-${n.to}`),
      prev: { ...prev },
    })

    if (curr === dest) break
  }

  const path = []
  let c = dest
  while (c) { path.unshift(c); c = prev[c] }
  if (path[0] !== source) path.length = 0

  steps.push({
    text: path.length > 0
      ? `DONE: A* found path ${path.join(' → ')}. Cost: ${g[dest]}. Explored ${visited.size} nodes.`
      : `DONE: No path from ${source} to ${dest}.`,
    current: null, visited: [...visited], g_scores: { ...g }, h_scores: { ...hScores },
    f_scores: { ...f }, frontier: [], highlightEdges: [], prev: { ...prev }, path,
  })
  return steps
}

// ── Prim's MST ──────────────────────────────────────────
export function solvePrim(nodes, edges, config = {}) {
  const steps = []
  const inMST = new Set()
  const mstEdges = []
  const source = config.source || nodes[0]?.id
  inMST.add(source)

  steps.push({
    text: `INIT: Start Prim from node ${source}. MST = {${source}}.`,
    current: source, visited: [source], mstEdges: [],
    highlightEdges: [],
  })

  while (inMST.size < nodes.length) {
    let best = null
    for (const e of edges) {
      const w = parseFloat(e.weight) || 1
      const sIn = inMST.has(e.source), tIn = inMST.has(e.target)
      if ((sIn && !tIn) || (!sIn && tIn)) {
        if (!best || w < best.w) {
          best = { s: e.source, t: e.target, w, newNode: sIn ? e.target : e.source }
        }
      }
    }
    if (!best) break

    inMST.add(best.newNode)
    mstEdges.push(`${best.s}-${best.t}`)

    steps.push({
      text: `ADD EDGE (${best.s}–${best.t}), weight ${best.w}. Add node ${best.newNode} to MST. MST = {${[...inMST].join(', ')}}.`,
      current: best.newNode, visited: [...inMST], mstEdges: [...mstEdges],
      highlightEdges: [`${best.s}-${best.t}`],
    })
  }

  const totalW = mstEdges.reduce((sum, eid) => {
    const parts = eid.split('-')
    const e = edges.find(e => (e.source===parts[0]&&e.target===parts[1]) || (e.source===parts[1]&&e.target===parts[0]))
    return sum + (parseFloat(e?.weight) || 0)
  }, 0)

  steps.push({
    text: `MST COMPLETE. Total weight: ${totalW}. Edges: ${mstEdges.length}.`,
    current: null, visited: [...inMST], mstEdges: [...mstEdges],
    highlightEdges: mstEdges,
  })
  return steps
}

// ── Graph Coloring (Welsh-Powell / Greedy) ──────────────
export function solveColoring(nodes, edges, config = {}) {
  const adj = buildAdj(nodes, edges)
  const steps = []

  // Sort by degree descending (Welsh-Powell)
  const sorted = [...nodes].sort((a, b) => (adj[b.id]?.length || 0) - (adj[a.id]?.length || 0))
  const coloring = {}

  steps.push({
    text: `INIT: Welsh-Powell — sort nodes by degree: ${sorted.map(n => `${n.id}(deg ${adj[n.id]?.length || 0})`).join(', ')}.`,
    current: null, visited: [], coloring: {},
    highlightEdges: [],
  })

  for (const node of sorted) {
    const neighborColors = new Set()
    const conflicts = []
    for (const nb of (adj[node.id] || [])) {
      if (coloring[nb.to] !== undefined) {
        neighborColors.add(coloring[nb.to])
        conflicts.push(nb.to)
      }
    }

    let color = 0
    while (neighborColors.has(color)) color++
    coloring[node.id] = color

    const available = []
    for (let c = 0; c <= color + 1; c++) {
      if (!neighborColors.has(c)) available.push(c)
    }

    steps.push({
      text: `COLOR ${node.id}: Neighbors already colored: {${conflicts.map(c => `${c}=C${coloring[c]}`).join(', ')}}. Blocked colors: {${[...neighborColors].map(c=>'C'+c).join(', ')}}. Assign → C${color}.`,
      current: node.id, visited: Object.keys(coloring),
      coloring: { ...coloring }, conflicts, available_colors: available,
      assigned_color: color, highlightEdges: conflicts.map(c => `${node.id}-${c}`),
    })
  }

  const numColors = Math.max(...Object.values(coloring)) + 1
  steps.push({
    text: `COLORING COMPLETE. Chromatic number ≤ ${numColors}. All ${nodes.length} nodes colored with no conflicts.`,
    current: null, visited: Object.keys(coloring), coloring: { ...coloring },
    highlightEdges: [],
  })
  return steps
}

// ── TSP (Nearest Neighbor + 2-Opt) ──────────────────────
export function solveTSP(nodes, edges, config = {}) {
  const steps = []
  if (nodes.length < 2) return [{ text: 'Need at least 2 nodes.', current: null, visited: [], tour: [], highlightEdges: [] }]

  // Build complete distance matrix from edges (or Euclidean)
  const dist = {}
  nodes.forEach(a => {
    dist[a.id] = {}
    nodes.forEach(b => {
      if (a.id === b.id) { dist[a.id][b.id] = 0; return }
      const e = edges.find(e =>
        (e.source === a.id && e.target === b.id) || (e.source === b.id && e.target === a.id)
      )
      dist[a.id][b.id] = e ? (parseFloat(e.weight) || 1) : Math.round(euclidean(a, b))
    })
  })

  // Nearest Neighbor
  const start = config.source || nodes[0]?.id
  const tour = [start]
  const unvisited = new Set(nodes.map(n => n.id))
  unvisited.delete(start)

  steps.push({
    text: `INIT (Nearest Neighbor): Start from ${start}. Unvisited: {${[...unvisited].join(', ')}}.`,
    current: start, visited: [start], tour: [start], tourDist: 0,
    highlightEdges: [],
  })

  let totalDist = 0
  while (unvisited.size > 0) {
    const curr = tour[tour.length - 1]
    let nearest = null, nearestD = Infinity
    for (const id of unvisited) {
      if (dist[curr][id] < nearestD) { nearestD = dist[curr][id]; nearest = id }
    }
    tour.push(nearest)
    unvisited.delete(nearest)
    totalDist += nearestD

    steps.push({
      text: `VISIT ${nearest}: Nearest to ${curr} is ${nearest} (dist ${nearestD}). Tour: ${tour.join(' → ')}. Total: ${totalDist}.`,
      current: nearest, visited: [...tour], tour: [...tour], tourDist: totalDist,
      highlightEdges: [`${curr}-${nearest}`],
    })
  }

  // Return to start
  totalDist += dist[tour[tour.length - 1]][start]
  tour.push(start)

  steps.push({
    text: `RETURN to ${start}: Tour: ${tour.join(' → ')}. Total distance: ${totalDist}.`,
    current: start, visited: nodes.map(n => n.id), tour: [...tour], tourDist: totalDist,
    highlightEdges: [`${tour[tour.length - 2]}-${start}`],
  })

  // 2-Opt improvement
  let improved = true
  let iter = 0
  while (improved && iter < 50) {
    improved = false
    iter++
    for (let i = 1; i < tour.length - 2; i++) {
      for (let j = i + 1; j < tour.length - 1; j++) {
        const a = tour[i - 1], b = tour[i], c = tour[j], d = tour[j + 1] || tour[0]
        const before = (dist[a]?.[b] || 0) + (dist[c]?.[d] || 0)
        const after = (dist[a]?.[c] || 0) + (dist[b]?.[d] || 0)
        if (after < before) {
          const segment = tour.slice(i, j + 1).reverse()
          tour.splice(i, j - i + 1, ...segment)
          totalDist -= (before - after)
          improved = true

          steps.push({
            text: `2-OPT: Swap edges (${a}–${b}) and (${c}–${d}). Save ${(before - after).toFixed(1)}. New dist: ${totalDist.toFixed(1)}.`,
            current: null, visited: nodes.map(n => n.id), tour: [...tour], tourDist: totalDist,
            highlightEdges: [`${a}-${c}`, `${b}-${d}`],
          })
        }
      }
    }
  }

  steps.push({
    text: `TSP COMPLETE. Optimal tour: ${tour.join(' → ')}. Distance: ${Math.round(totalDist)}.`,
    current: null, visited: nodes.map(n => n.id), tour: [...tour], tourDist: totalDist,
    highlightEdges: tour.slice(0, -1).map((n, i) => `${n}-${tour[i + 1]}`),
  })
  return steps
}

// ── Knapsack (0/1 DP) ───────────────────────────────────
export function solveKnapsack(nodes, edges, config = {}) {
  const capacity = config.capacity || 10
  const steps = []

  // Each "node" is an item with label "Cost:X, Val:Y"
  const items = nodes.map(n => {
    const m = n.label?.match(/Cost:\s*(\d+).*Val:\s*(\d+)/i)
    return { id: n.id, weight: m ? parseInt(m[1]) : 1, value: m ? parseInt(m[2]) : 1 }
  })

  steps.push({
    text: `INIT: Capacity=${capacity}. Items: ${items.map(i => `${i.id}(w=${i.weight},v=${i.value})`).join(', ')}.`,
    current: null, items, capacity, dpRow: new Array(capacity + 1).fill(0),
    selected: [], highlightEdges: [],
  })

  const n = items.length
  const dp = Array.from({ length: n + 1 }, () => new Array(capacity + 1).fill(0))

  for (let i = 1; i <= n; i++) {
    const item = items[i - 1]
    for (let w = 0; w <= capacity; w++) {
      if (item.weight <= w) {
        dp[i][w] = Math.max(dp[i - 1][w], dp[i - 1][w - item.weight] + item.value)
      } else {
        dp[i][w] = dp[i - 1][w]
      }
    }

    const included = dp[i][capacity] > dp[i - 1][capacity]
    steps.push({
      text: `EVALUATE ${item.id} (w=${item.weight}, v=${item.value}): ${included
        ? `Include! dp[${capacity}] = ${dp[i - 1][capacity - item.weight]}+${item.value} = ${dp[i][capacity]}`
        : `Skip. dp[${capacity}] stays ${dp[i][capacity]}`}.`,
      current: item.id, items,
      dpRow: [...dp[i]], capacity,
      selected: included ? [...(steps[steps.length - 1]?.selected || []), item.id] : [...(steps[steps.length - 1]?.selected || [])],
      highlightEdges: [],
    })
  }

  // Backtrack to find selected items
  const selected = []
  let w = capacity
  for (let i = n; i > 0; i--) {
    if (dp[i][w] !== dp[i - 1][w]) {
      selected.push(items[i - 1].id)
      w -= items[i - 1].weight
    }
  }

  steps.push({
    text: `OPTIMAL: Select {${selected.join(', ')}}. Total value: ${dp[n][capacity]}. Total weight: ${capacity - w}/${capacity}.`,
    current: null, items, dpRow: [...dp[n]], capacity,
    selected, highlightEdges: [],
  })
  return steps
}

// ── Floyd-Warshall ──────────────────────────────────────
export function solveFloydWarshall(nodes, edges, config = {}) {
  const steps = []
  const ids = nodes.map(n => n.id)
  const n = ids.length
  const idx = {}
  ids.forEach((id, i) => { idx[id] = i })

  // Init distance matrix
  const dist = Array.from({ length: n }, () => new Array(n).fill(Infinity))
  ids.forEach((_, i) => { dist[i][i] = 0 })
  edges.forEach(e => {
    const u = idx[e.source], v = idx[e.target]
    const w = parseFloat(e.weight) || 1
    if (u !== undefined && v !== undefined) {
      dist[u][v] = w
      dist[v][u] = w // undirected
    }
  })

  const matStr = () => ids.map((r, i) =>
    `${r}: [${ids.map((_, j) => dist[i][j] === Infinity ? '∞' : dist[i][j]).join(', ')}]`
  ).join('\n')

  steps.push({
    text: `INIT: Distance matrix:\n${matStr()}`,
    current: null, visited: [], matrix: dist.map(r => [...r]),
    highlightEdges: [], k: null,
  })

  for (let k = 0; k < n; k++) {
    const updates = []
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (dist[i][k] + dist[k][j] < dist[i][j]) {
          const old = dist[i][j]
          dist[i][j] = dist[i][k] + dist[k][j]
          updates.push(`d[${ids[i]}][${ids[j]}] = ${dist[i][k]}+${dist[k][j]} = ${dist[i][j]} (was ${old === Infinity ? '∞' : old})`)
        }
      }
    }

    steps.push({
      text: `k=${ids[k]}: Route through ${ids[k]}. ${updates.length > 0 ? updates.join('. ') + '.' : 'No improvements.'}`,
      current: ids[k], visited: ids.slice(0, k + 1),
      matrix: dist.map(r => [...r]), highlightEdges: [],
      k: ids[k], updates,
    })
  }

  steps.push({
    text: `FLOYD-WARSHALL COMPLETE. All-pairs shortest paths computed.`,
    current: null, visited: ids, matrix: dist.map(r => [...r]),
    highlightEdges: [], k: null,
  })
  return steps
}

// ── TSP Brute Force (Permutations) ──────────────────────
export function solveTSPBruteForce(nodes, edges, config = {}) {
  const steps = []
  if (nodes.length < 2) return [{ text: 'Need at least 2 nodes.', current: null, visited: [], tour: [], highlightEdges: [] }]
  if (nodes.length > 8) return [{ text: 'Brute Force limited to ≤8 nodes (too many permutations).', current: null, visited: [], tour: [], highlightEdges: [] }]

  const dist = {}
  nodes.forEach(a => {
    dist[a.id] = {}
    nodes.forEach(b => {
      if (a.id === b.id) { dist[a.id][b.id] = 0; return }
      const e = edges.find(e => (e.source === a.id && e.target === b.id) || (e.source === b.id && e.target === a.id))
      dist[a.id][b.id] = e ? (parseFloat(e.weight) || 1) : Math.round(euclidean(a, b))
    })
  })

  const start = config.source || nodes[0]?.id
  const others = nodes.map(n => n.id).filter(id => id !== start)

  // Generate permutations
  const permute = (arr) => {
    if (arr.length <= 1) return [arr]
    const result = []
    for (let i = 0; i < arr.length; i++) {
      const rest = [...arr.slice(0, i), ...arr.slice(i + 1)]
      for (const perm of permute(rest)) result.push([arr[i], ...perm])
    }
    return result
  }

  const perms = permute(others)
  let bestTour = null, bestDist = Infinity, count = 0

  steps.push({
    text: `INIT (Brute Force): Start=${start}. Evaluating all ${perms.length} permutations of ${others.length} cities.`,
    current: start, visited: [start], tour: [start], tourDist: 0, highlightEdges: [],
  })

  for (const perm of perms) {
    const tour = [start, ...perm, start]
    let d = 0
    for (let i = 0; i < tour.length - 1; i++) d += dist[tour[i]][tour[i + 1]] || 0
    count++

    const isBest = d < bestDist
    if (isBest) { bestDist = d; bestTour = [...tour] }

    steps.push({
      text: `TOUR #${count}/${perms.length}: ${tour.join(' → ')} = ${d}. ${isBest ? `★ NEW BEST (was ${bestDist === d ? '∞' : bestDist + d - d})` : `Not better (best=${bestDist})`}`,
      current: null, visited: nodes.map(n => n.id),
      tour: [...tour], tourDist: d,
      highlightEdges: isBest ? tour.slice(0, -1).map((n, i) => `${n}-${tour[i + 1]}`) : [],
    })
  }

  steps.push({
    text: `BRUTE FORCE COMPLETE. Best tour: ${bestTour.join(' → ')}. Distance: ${bestDist}. Evaluated ${count} permutations.`,
    current: null, visited: nodes.map(n => n.id),
    tour: bestTour, tourDist: bestDist,
    highlightEdges: bestTour.slice(0, -1).map((n, i) => `${n}-${bestTour[i + 1]}`),
  })
  return steps
}

// ── TSP Dynamic Programming (Held-Karp) ─────────────────
export function solveTSPDP(nodes, edges, config = {}) {
  const steps = []
  if (nodes.length < 2) return [{ text: 'Need at least 2 nodes.', current: null, visited: [], tour: [], highlightEdges: [] }]
  if (nodes.length > 15) return [{ text: 'DP limited to ≤15 nodes (2^N states).', current: null, visited: [], tour: [], highlightEdges: [] }]

  const ids = nodes.map(n => n.id)
  const n = ids.length
  const idx = {}; ids.forEach((id, i) => { idx[id] = i })

  const dist = Array.from({ length: n }, () => new Array(n).fill(Infinity))
  for (let i = 0; i < n; i++) dist[i][i] = 0
  edges.forEach(e => {
    const u = idx[e.source], v = idx[e.target]
    const w = parseFloat(e.weight) || 1
    if (u !== undefined && v !== undefined) { dist[u][v] = w; dist[v][u] = w }
  })
  // Fill missing with Euclidean
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    if (i !== j && dist[i][j] === Infinity) dist[i][j] = Math.round(euclidean(nodes[i], nodes[j]))
  }

  const start = idx[config.source] || 0
  const ALL = (1 << n) - 1

  // dp[mask][i] = min cost to visit nodes in mask, ending at i
  const dp = Array.from({ length: 1 << n }, () => new Array(n).fill(Infinity))
  const parent = Array.from({ length: 1 << n }, () => new Array(n).fill(-1))
  dp[1 << start][start] = 0

  steps.push({
    text: `INIT (Held-Karp DP): ${n} cities, ${(1 << n)} bitmask states. Start at ${ids[start]}. dp[{${ids[start]}}][${ids[start]}] = 0.`,
    current: ids[start], visited: [ids[start]], tour: [ids[start]], tourDist: 0, highlightEdges: [],
  })

  let stepCount = 0
  for (let mask = 1; mask <= ALL; mask++) {
    if (!(mask & (1 << start))) continue
    for (let u = 0; u < n; u++) {
      if (!(mask & (1 << u)) || dp[mask][u] === Infinity) continue
      for (let v = 0; v < n; v++) {
        if (mask & (1 << v)) continue
        const newMask = mask | (1 << v)
        const newCost = dp[mask][u] + dist[u][v]
        if (newCost < dp[newMask][v]) {
          dp[newMask][v] = newCost
          parent[newMask][v] = u
          stepCount++

          // Only log some steps to avoid overwhelming
          if (stepCount <= 30 || (stepCount % 10 === 0)) {
            const visitedNodes = ids.filter((_, i) => newMask & (1 << i))
            steps.push({
              text: `DP[${stepCount}]: Visit ${ids[v]} from ${ids[u]}. Cost: ${dp[mask][u]}+${dist[u][v]}=${newCost}. Visited: {${visitedNodes.join(',')}}.`,
              current: ids[v], visited: visitedNodes,
              tour: visitedNodes, tourDist: newCost,
              highlightEdges: [`${ids[u]}-${ids[v]}`],
            })
          }
        }
      }
    }
  }

  // Find optimal last node
  let best = Infinity, last = -1
  for (let u = 0; u < n; u++) {
    if (u === start) continue
    const cost = dp[ALL][u] + dist[u][start]
    if (cost < best) { best = cost; last = u }
  }

  // Reconstruct tour
  const tour = [ids[start]]
  let mask = ALL, cur = last
  const tourNodes = []
  while (cur !== start && cur !== -1) {
    tourNodes.push(cur)
    const prev = parent[mask][cur]
    mask = mask ^ (1 << cur)
    cur = prev
  }
  tourNodes.reverse()
  tourNodes.forEach(i => tour.push(ids[i]))
  tour.push(ids[start])

  steps.push({
    text: `HELD-KARP COMPLETE. Optimal tour: ${tour.join(' → ')}. Distance: ${best}. States evaluated: ${stepCount}.`,
    current: null, visited: ids, tour,
    tourDist: best,
    highlightEdges: tour.slice(0, -1).map((n, i) => `${n}-${tour[i + 1]}`),
  })
  return steps
}

// ── TSP Branch and Bound ────────────────────────────────
export function solveTSPBnB(nodes, edges, config = {}) {
  const steps = []
  if (nodes.length < 2) return [{ text: 'Need at least 2 nodes.', current: null, visited: [], tour: [], highlightEdges: [] }]
  if (nodes.length > 12) return [{ text: 'Branch & Bound limited to ≤12 nodes.', current: null, visited: [], tour: [], highlightEdges: [] }]

  const ids = nodes.map(n => n.id)
  const n = ids.length
  const idx = {}; ids.forEach((id, i) => { idx[id] = i })

  const dist = Array.from({ length: n }, () => new Array(n).fill(Infinity))
  edges.forEach(e => {
    const u = idx[e.source], v = idx[e.target]
    const w = parseFloat(e.weight) || 1
    if (u !== undefined && v !== undefined) { dist[u][v] = w; dist[v][u] = w }
  })
  // Fill missing with Euclidean
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i !== j && dist[i][j] === Infinity) dist[i][j] = Math.round(euclidean(nodes[i], nodes[j]))
    }
  }

  const reduceMatrix = (mat) => {
    let cost = 0
    const m = mat.map(row => [...row])
    
    // Row reduction
    for (let i = 0; i < n; i++) {
      let minVal = Infinity
      for (let j = 0; j < n; j++) if (m[i][j] < minVal) minVal = m[i][j]
      if (minVal !== Infinity && minVal > 0) {
        cost += minVal
        for (let j = 0; j < n; j++) if (m[i][j] !== Infinity) m[i][j] -= minVal
      }
    }
    // Col reduction
    for (let j = 0; j < n; j++) {
      let minVal = Infinity
      for (let i = 0; i < n; i++) if (m[i][j] < minVal) minVal = m[i][j]
      if (minVal !== Infinity && minVal > 0) {
        cost += minVal
        for (let i = 0; i < n; i++) if (m[i][j] !== Infinity) m[i][j] -= minVal
      }
    }
    return [m, cost]
  }

  const startIdx = idx[config.source] || 0
  
  // Create root node
  const [initialMat, initialBound] = reduceMatrix(dist)
  
  let nodeIdCounter = 0
  const treeNodes = [{
    id: nodeIdCounter++,
    parentId: null,
    path: [startIdx],
    bound: initialBound,
    matrix: initialMat,
    status: 'active',
    label: ids[startIdx]
  }]

  const pq = [treeNodes[0]] // active nodes
  let bestTour = null
  let bestCost = Infinity
  let stepCount = 0

  steps.push({
    text: `INIT (Branch & Bound): Start at ${ids[startIdx]}. Initial matrix reduced by ${initialBound}. Lower bound = ${initialBound}.`,
    current: ids[startIdx], visited: [ids[startIdx]], tour: [ids[startIdx]], tourDist: 0, highlightEdges: [],
    bnbMatrix: { matrix: initialMat, bound: initialBound, ids },
    bnbTree: JSON.parse(JSON.stringify(treeNodes))
  })

  while (pq.length > 0) {
    // Sort to pick lowest bound
    pq.sort((a, b) => a.bound - b.bound)
    const curr = pq.shift()
    
    // If bound is already worse than best known, prune it
    if (curr.bound >= bestCost) {
      curr.status = 'pruned'
      continue
    }

    const u = curr.path[curr.path.length - 1]
    curr.status = 'explored'
    
    // Have we visited all nodes?
    if (curr.path.length === n) {
      // Need to return to start
      curr.path.push(startIdx)
      bestCost = curr.bound
      bestTour = [...curr.path]
      curr.status = 'solution'
      
      steps.push({
        text: `SOLUTION FOUND: Tour ${curr.path.map(i => ids[i]).join(' → ')} with cost ${curr.bound}. Updating best cost to ${bestCost}.`,
        current: ids[startIdx], visited: ids, tour: curr.path.map(i => ids[i]), tourDist: bestCost,
        highlightEdges: curr.path.slice(0, -1).map((idIdx, i) => `${ids[idIdx]}-${ids[curr.path[i + 1]]}`),
        bnbMatrix: { matrix: curr.matrix, bound: curr.bound, ids },
        bnbTree: JSON.parse(JSON.stringify(treeNodes))
      })
      continue
    }

    // Branch to all unvisited nodes
    const childrenToLog = []
    for (let v = 0; v < n; v++) {
      if (curr.path.includes(v)) continue
      
      const newPath = [...curr.path, v]
      const newMat = curr.matrix.map(row => [...row])
      
      // Set row u and col v to Infinity
      for (let k = 0; k < n; k++) {
        newMat[u][k] = Infinity
        newMat[k][v] = Infinity
      }
      
      // Set reverse path to Infinity to prevent premature cycles
      newMat[v][startIdx] = Infinity
      
      const [reducedMat, reductionCost] = reduceMatrix(newMat)
      const childBound = curr.bound + curr.matrix[u][v] + reductionCost
      
      const childNode = {
        id: nodeIdCounter++,
        parentId: curr.id,
        path: newPath,
        bound: childBound,
        matrix: reducedMat,
        status: childBound >= bestCost ? 'pruned' : 'active',
        label: ids[v]
      }
      
      treeNodes.push(childNode)
      if (childNode.status === 'active') {
        pq.push(childNode)
      }
      childrenToLog.push(childNode)
    }
    
    stepCount++
    if (stepCount <= 30 || (stepCount % 5 === 0)) {
       steps.push({
         text: `BRANCH from ${ids[u]}: Generated ${childrenToLog.length} children. Best so far = ${bestCost === Infinity ? '∞' : bestCost}.`,
         current: ids[u], visited: curr.path.map(i => ids[i]), tour: curr.path.map(i => ids[i]), tourDist: curr.bound,
         highlightEdges: curr.path.slice(0, -1).map((idIdx, i) => `${ids[idIdx]}-${ids[curr.path[i + 1]]}`),
         bnbMatrix: { matrix: curr.matrix, bound: curr.bound, ids },
         bnbTree: JSON.parse(JSON.stringify(treeNodes))
       })
    }
  }

  // Prune any remaining active nodes that are worse than best
  treeNodes.forEach(tn => {
    if (tn.status === 'active') tn.status = 'pruned'
  })

  steps.push({
    text: `BRANCH & BOUND COMPLETE. Optimal tour: ${bestTour.map(i => ids[i]).join(' → ')}. Cost: ${bestCost}. Explored ${stepCount} states.`,
    current: null, visited: ids, tour: bestTour.map(i => ids[i]), tourDist: bestCost,
    highlightEdges: bestTour.slice(0, -1).map((idIdx, i) => `${ids[idIdx]}-${ids[bestTour[i + 1]]}`),
    bnbTree: JSON.parse(JSON.stringify(treeNodes))
  })
  
  return steps
}

// ── Skyline Filtering (Pareto) ───────────────────────────
export function solveSkyline(nodes, edges, config = {}) {
  const steps = []
  
  // Extract data from node labels: Queue: X, Wait: Y
  const items = nodes.map(n => {
    const qMatch = n.label?.match(/Queue:\s*(\d+)/i)
    const wMatch = n.label?.match(/Wait:\s*(\d+)s/i)
    return {
      id: n.id,
      q: qMatch ? parseInt(qMatch[1]) : Math.floor(Math.random() * 20),
      wait: wMatch ? parseInt(wMatch[1]) : Math.floor(Math.random() * 60)
    }
  })

  steps.push({
    text: `INIT: Skyline Filtering on ${items.length} roads. Goal: Maximize Queue AND Wait.`,
    current: null, visited: [], items, highlightEdges: []
  })

  const skyline = []
  const dominated = []

  for (let i = 0; i < items.length; i++) {
    const A = items[i]
    let isDominated = false
    let dominatedBy = null

    for (let j = 0; j < items.length; j++) {
      if (i === j) continue
      const B = items[j]
      
      // B dominates A if B is better/equal in all, and strictly better in at least one
      if (B.q >= A.q && B.wait >= A.wait && (B.q > A.q || B.wait > A.wait)) {
        isDominated = true
        dominatedBy = B.id
        break
      }
    }

    if (isDominated) {
      dominated.push(A.id)
      steps.push({
        text: `EVALUATE ${A.id} (Q=${A.q}, W=${A.wait}): Dominated by ${dominatedBy}. PRUNED.`,
        current: A.id, visited: [...skyline, ...dominated], items, highlightEdges: []
      })
    } else {
      skyline.push(A.id)
      steps.push({
        text: `EVALUATE ${A.id} (Q=${A.q}, W=${A.wait}): Not dominated by any road. Added to Skyline.`,
        current: A.id, visited: [...skyline, ...dominated], items, highlightEdges: []
      })
    }
  }

  steps.push({
    text: `SKYLINE COMPLETE. Candidates kept: {${skyline.join(', ')}}. Pruned: {${dominated.join(', ')}}.`,
    current: null, visited: [], items, highlightEdges: []
  })

  return steps
}

// ── UCB (Upper Confidence Bound) ─────────────────────────
export function solveUCB(nodes, edges, config = {}) {
  const steps = []
  
  const arms = nodes.map(n => {
    const rMatch = n.label?.match(/Reward:\s*([\d.]+)/i)
    const vMatch = n.label?.match(/Visits:\s*(\d+)/i)
    return {
      id: n.id,
      Q: rMatch ? parseFloat(rMatch[1]) : 0,
      N: vMatch ? parseInt(vMatch[1]) : 0
    }
  })

  const t = arms.reduce((sum, a) => sum + a.N, 0)
  const c = 2.0

  steps.push({
    text: `INIT: UCB Multi-Armed Bandit. Total visits t = ${t}. Exploration factor c = ${c}.`,
    current: null, visited: [], arms, highlightEdges: []
  })

  let bestArm = null
  let bestScore = -Infinity

  arms.forEach(arm => {
    let score = 0
    let exploreTerm = 0
    let isExplore = false
    
    if (arm.N === 0) {
      score = Infinity
      isExplore = true
      steps.push({
        text: `EVALUATE ${arm.id}: Has 0 visits. Score = ∞. Must Explore!`,
        current: arm.id, visited: [], arms, highlightEdges: []
      })
    } else {
      exploreTerm = c * Math.sqrt(Math.log(t) / arm.N)
      score = arm.Q + exploreTerm
      isExplore = exploreTerm > arm.Q
      steps.push({
        text: `EVALUATE ${arm.id}: Q=${arm.Q.toFixed(1)}, N=${arm.N}. Explore Term = ${c} * sqrt(ln(${t})/${arm.N}) = ${exploreTerm.toFixed(2)}. Score = ${(arm.Q + exploreTerm).toFixed(2)}.`,
        current: arm.id, visited: [], arms, highlightEdges: []
      })
    }

    if (score > bestScore) {
      bestScore = score
      bestArm = arm.id
    }
  })

  steps.push({
    text: `UCB DECISION: Selected ${bestArm} with highest score ${bestScore === Infinity ? '∞' : bestScore.toFixed(2)}.`,
    current: bestArm, visited: [], arms, highlightEdges: []
  })

  return steps
}

// ── Solver Registry ─────────────────────────────────────
export const SOLVERS = {
  bfs: { fn: solveBFS, needsSource: true, needsDest: false },
  dfs: { fn: solveDFS, needsSource: true, needsDest: false },
  dijkstra: { fn: solveDijkstra, needsSource: true, needsDest: true },
  astar: { fn: solveAStar, needsSource: true, needsDest: true },
  prim: { fn: solvePrim, needsSource: true, needsDest: false },
  coloring: { fn: solveColoring, needsSource: false, needsDest: false },
  tsp: {
    fn: solveTSP, needsSource: true, needsDest: false,
    approaches: {
      'Nearest Neighbor + 2-Opt': { fn: solveTSP, complexity: 'O(N²)' },
      'Brute Force': { fn: solveTSPBruteForce, complexity: 'O(N!)' },
      'Dynamic Programming (Held-Karp)': { fn: solveTSPDP, complexity: 'O(N² · 2ᴺ)' },
      'Branch & Bound': { fn: solveTSPBnB, complexity: 'O(N!) worst, better avg' },
    },
  },
  knapsack: { fn: solveKnapsack, needsSource: false, needsDest: false, needsCapacity: true },
  floydwarshall: { fn: solveFloydWarshall, needsSource: false, needsDest: false },
  skyline: { fn: solveSkyline, needsSource: false, needsDest: false },
  ucb: { fn: solveUCB, needsSource: false, needsDest: false },
}

