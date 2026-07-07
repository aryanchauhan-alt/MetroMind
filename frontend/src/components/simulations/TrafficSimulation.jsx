import { useEffect, useState, useMemo, useRef, useCallback } from 'react'

/*
 * MetroMind — City Traffic Simulation Engine
 * Dark-themed SVG city with algorithm-specific visualizations
 */

const SVG_W = 1200, SVG_H = 900, PAD = 130
const ROAD_W = 40
const COLORS = {
  bg: '#0d1117', road: '#3a3a4a', roadInner: '#2d2d3d',
  sidewalk: '#4a4a5a', dash: 'rgba(255,255,255,0.35)',
  green: '#22c55e', red: '#ef4444', blue: '#3b82f6', yellow: '#eab308',
  cyan: '#06b6d4', purple: '#a855f7', orange: '#f97316',
}
const GRAPH_COLORS = ['#ef4444','#3b82f6','#22c55e','#eab308','#a855f7','#f97316','#06b6d4','#ec4899']


// ─── Animated vehicle ────────────────────────────────────────
function SmartVehicle({ pathPoints, type = 'car', color = '#22c55e' }) {
  const [pos, setPos] = useState(pathPoints?.[0])
  const [angle, setAngle] = useState(0)
  const raf = useRef(), prog = useRef(0)
  useEffect(() => { prog.current = 0 }, [pathPoints])
  useEffect(() => {
    if (!pathPoints || pathPoints.length < 2) return
    const tick = () => {
      prog.current += 0.008
      let p = prog.current
      if (p >= pathPoints.length - 1) p = pathPoints.length - 1.001
      const i = Math.floor(p), j = Math.min(i+1, pathPoints.length-1), t = p-i
      const a = pathPoints[i], b = pathPoints[j]
      if (a && b) {
        setPos({ x: a.x+(b.x-a.x)*t, y: a.y+(b.y-a.y)*t })
        setAngle(Math.atan2(b.y-a.y, b.x-a.x)*180/Math.PI)
      }
      raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [pathPoints])
  if (!pos) return null
  return (
    <g transform={`translate(${pos.x},${pos.y}) rotate(${angle})`} style={{filter:`drop-shadow(0 0 10px ${color})`}}>
      {type === 'car' && (
        <>
          <rect x="-14" y="-8" width="28" height="16" rx="4" fill={color} />
          <rect x="4" y="-5" width="7" height="10" rx="1" fill="rgba(255,255,255,0.85)" />
          <circle cx="14" cy="-4" r="2" fill="#fff"/><circle cx="14" cy="4" r="2" fill="#fff"/>
        </>
      )}
      {type === 'truck' && (
        <>
          <rect x="-20" y="-10" width="28" height="20" rx="2" fill={color} />
          <rect x="10" y="-9" width="12" height="18" rx="3" fill="#cbd5e1" />
          <rect x="16" y="-7" width="4" height="14" fill="#94a3b8" />
          <circle cx="22" cy="-6" r="2" fill="#fff"/><circle cx="22" cy="6" r="2" fill="#fff"/>
        </>
      )}
      {type === 'ambulance' && (
        <>
          <rect x="-18" y="-9" width="30" height="18" rx="3" fill="#f8fafc" />
          <rect x="14" y="-8" width="10" height="16" rx="2" fill="#f8fafc" />
          <rect x="-6" y="-3" width="12" height="6" fill="#ef4444" />
          <rect x="-3" y="-6" width="6" height="12" fill="#ef4444" />
          <circle cx="2" cy="-6" r="2" fill="#3b82f6"><animate attributeName="opacity" values="1;0;1" dur="0.5s" repeatCount="indefinite"/></circle>
          <circle cx="2" cy="6" r="2" fill="#ef4444"><animate attributeName="opacity" values="0;1;0" dur="0.5s" repeatCount="indefinite"/></circle>
        </>
      )}
    </g>
  )
}

// ─── Procedural buildings ────────────────────────────────────
function Buildings({ nodes }) {
  return useMemo(() => {
    if (!nodes || nodes.length < 9) return null
    const sorted = [...nodes].sort((a,b) => a.y-b.y || a.x-b.x)
    const blocks = []
    for (let r=0;r<2;r++) for (let c=0;c<2;c++) {
      const tl=sorted[r*3+c], br=sorted[(r+1)*3+c+1]
      if (!tl||!br) continue
      const cx=(tl.x+br.x)/2, cy=(tl.y+br.y)/2
      const bw=(br.x-tl.x)*0.32, bh=(br.y-tl.y)*0.32
      blocks.push(
        <g key={`b-${r}-${c}`}>
          <rect x={cx-bw} y={cy-bh} width={bw*2} height={bh*2} rx="4" fill={['#1a1a2e','#1e1e35','#222240','#1c1c30'][r*2+c]} stroke="#151525" strokeWidth="2"/>
          <rect x={cx-bw+6} y={cy-bh+6} width={bw*2-12} height={bh*2-12} rx="2" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="1"/>
          {Array.from({length:3}).map((_,wy)=>Array.from({length:4}).map((_,wx)=>{
            const wx2=cx-bw+12+wx*((bw*2-24)/3), wy2=cy-bh+12+wy*((bh*2-24)/2)
            return <rect key={`w${r}${c}${wy}${wx}`} x={wx2} y={wy2} width="7" height="5" fill={Math.random()>0.4?'rgba(255,220,100,0.3)':'rgba(100,150,255,0.12)'}/>
          }))}
        </g>
      )
    }
    return <g>{blocks}</g>
  }, [nodes])
}

// ═══════════════════════════════════════════════════════════════
export default function TrafficSimulation({
  steps=[], currentStep=0, path=[], algorithm='',
  onMapClick, origin, destination, deliveryPoints=[],
  edgeOverrides={}, onEdgeClick, knapsackBudget=500, knapsackItems=[]
}) {
  const [graphData, setGraphData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/graph/data?limit=500').then(r=>r.ok?r.json():null)
      .then(d=>{if(d)setGraphData(d)}).catch(console.error)
      .finally(()=>setLoading(false))
  }, [])

  const { nodes, nodeMap, edges, getSVGCoords } = useMemo(() => {
    if (!graphData?.nodes) return {}
    
    const lats = graphData.nodes.map(n => n.lat)
    const lngs = graphData.nodes.map(n => n.lng)
    const minLat = Math.min(...lats), maxLat = Math.max(...lats)
    const minLng = Math.min(...lngs), maxLng = Math.max(...lngs)
    const latRange = maxLat - minLat || 1
    const lngRange = maxLng - minLng || 1
    
    const getSVGCoords = (lat, lng) => ({
      x: PAD + ((lng - minLng) / lngRange) * (SVG_W - 2 * PAD),
      y: PAD + ((maxLat - lat) / latRange) * (SVG_H - 2 * PAD)
    })

    const nMap = new Map()
    const pNodes = graphData.nodes.map(n => {
      const {x, y} = getSVGCoords(n.lat, n.lng)
      const m = {...n, x, y}; nMap.set(n.id, m); return m
    })
    const edgeSet = new Set(), pEdges = []
    graphData.edges.forEach(e => {
      const u=nMap.get(e.source), v=nMap.get(e.target)
      if (!u||!v) return
      const key = u.id<v.id ? `${u.id}-${v.id}` : `${v.id}-${u.id}`
      if (edgeSet.has(key)) return; edgeSet.add(key)
      const ov = edgeOverrides[key]
      pEdges.push({ id:key, u, v, weight: ov?.weight??e.weight??e.length??10, status: ov?.status??'normal' })
    })
    return { nodes: pNodes, nodeMap: nMap, edges: pEdges }
  }, [graphData, edgeOverrides])

  // ── Current step data ──────────────────────────────────────
  const currentStepData = useMemo(() => {
    if (!steps?.length || currentStep < 0) return null
    return steps[Math.min(currentStep, steps.length - 1)]
  }, [steps, currentStep])

  // ── Cumulative visited set up to currentStep ───────────────
  const visitedSet = useMemo(() => {
    const s = new Set()
    if (!steps?.length) return s
    for (let i = 0; i <= Math.min(currentStep, steps.length-1); i++) {
      if (steps[i].visited) steps[i].visited.forEach(id => s.add(id))
      // Also track MST nodes in tree for intersection illumination
      if (steps[i].nodes_in_tree) steps[i].nodes_in_tree.forEach(id => s.add(id))
    }
    // Current step nodes in tree
    if (currentStepData?.nodes_in_tree) currentStepData.nodes_in_tree.forEach(id => s.add(id))
    return s
  }, [steps, currentStep, currentStepData])

  const pathSet = useMemo(() => new Set(path||[]), [path])

  // ── MST & Knapsack specific sets ─────────────────────────
  const { mstEdgeSet, mstFrontierSet, mstTotalCost } = useMemo(() => {
    const mSet = new Set(), fSet = new Set()
    let cost = 0
    if (currentStepData) {
      if (currentStepData.mst_edges) {
        currentStepData.mst_edges.forEach(e => {
          mSet.add(`${e[0]}-${e[1]}`)
          mSet.add(`${e[1]}-${e[0]}`)
        })
      }
      if (currentStepData.frontier_edges) {
        currentStepData.frontier_edges.forEach(e => {
          fSet.add(`${e[0]}-${e[1]}`)
          fSet.add(`${e[1]}-${e[0]}`)
        })
      }
      cost = currentStepData.total_weight || 0
    }
    return { mstEdgeSet: mSet, mstFrontierSet: fSet, mstTotalCost: cost }
  }, [currentStepData])

  const knapsackEdgeSet = useMemo(() => {
    const kSet = new Set()
    if (currentStepData?.selected_items) {
      currentStepData.selected_items.forEach(item => {
        const parts = item.split('_')
        if (parts.length >= 4 && parts[0] === 'edge') {
          kSet.add(`${parts[2]}-${parts[3]}`)
          kSet.add(`${parts[3]}-${parts[2]}`)
        } else {
          kSet.add(item)
        }
      })
    }
    return kSet
  }, [currentStepData])

  const vehiclePath = useMemo(() => {
    if (!path?.length || !nodeMap || !edges?.length) return []

    // Build adjacency list so we can BFS along roads
    const adj = new Map()
    edges.forEach(e => {
      if (!adj.has(e.u.id)) adj.set(e.u.id, [])
      if (!adj.has(e.v.id)) adj.set(e.v.id, [])
      adj.get(e.u.id).push(e.v.id)
      adj.get(e.v.id).push(e.u.id)
    })

    // BFS shortest path between two nodes following road edges
    const bfs = (startId, endId) => {
      if (startId === endId) return [startId]
      const queue = [[startId]]
      const visited = new Set([startId])
      while (queue.length) {
        const p = queue.shift()
        const last = p[p.length - 1]
        for (const nb of (adj.get(last) || [])) {
          if (nb === endId) return [...p, nb]
          if (!visited.has(nb)) { visited.add(nb); queue.push([...p, nb]) }
        }
      }
      return [startId, endId] // fallback: direct line
    }

    // Expand path — insert intermediate road nodes between each pair
    const expanded = [path[0]]
    for (let i = 1; i < path.length; i++) {
      const seg = bfs(path[i - 1], path[i])
      for (let j = 1; j < seg.length; j++) expanded.push(seg[j])
    }

    return expanded.map(id => nodeMap.get(id)).filter(Boolean).map(n => ({ x: n.x, y: n.y }))
  }, [path, nodeMap, edges])

  // Coloring data from result
  const coloringData = useMemo(() => {
    if (!steps?.length) return {}
    const si = Math.min(currentStep, steps.length-1)
    return steps[si]?.coloring || {}
  }, [steps, currentStep])

  if (loading || !nodes) {
    return <div className="w-full h-full flex items-center justify-center" style={{background:COLORS.bg}}>
      <span className="animate-pulse text-xl font-display text-white uppercase">Loading City…</span>
    </div>
  }

  const isAlgo = (ids) => ids.includes(algorithm)
  const isTSP = isAlgo(['tsp','nearest','2opt','heldkarp'])
  const isColoring = isAlgo(['coloring','graph_coloring'])
  const isKnapsack = isAlgo(['knapsack'])
  const isMST = isAlgo(['mst','prim','kruskal'])
  const isAStar = isAlgo(['astar'])
  const isDijkstra = isAlgo(['dijkstra'])
  const isPathfinding = isDijkstra || isAStar
  const isTrafficControl = isAlgo(['traffic_control'])
  const match = (n,c) => c && Math.abs(n.lat-c.lat)<0.001 && Math.abs(n.lng-c.lng)<0.001

  // Get distance/heuristic labels from step data
  const nodeDistances = currentStepData?.distances || {}
  const nodeHScores = currentStepData?.h_scores || {}
  const frontierSet = new Set(currentStepData?.frontier || [])
  const currentNodeId = currentStepData?.current_node

  return (
    <div className="relative w-full h-full overflow-hidden rounded" style={{background:COLORS.bg}}>
      <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`} preserveAspectRatio="xMidYMid meet" className="w-full h-full" style={{display:'block'}}>
        <defs>
          <filter id="glow-g"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
          <filter id="glow-r"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
          <filter id="glow-b"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        </defs>

        <rect width={SVG_W} height={SVG_H} fill={COLORS.bg}/>
        <Buildings nodes={nodes}/>

        {/* ── Roads ─────────────────────────────────────── */}
        {edges.map(edge => {
          const mx=(edge.u.x+edge.v.x)/2, my=(edge.u.y+edge.v.y)/2
          const isCong = edge.status==='congested', isBlk = edge.status==='blocked'
          // Is this edge on the final path?
          const onPath = pathSet.has(edge.u.id) && pathSet.has(edge.v.id)
          // Is this edge visited during exploration?
          const onVisited = visitedSet.has(edge.u.id) && visitedSet.has(edge.v.id)
          
          const key = `${edge.u.id}-${edge.v.id}`
          const isMSTEdge = mstEdgeSet.has(key)
          const isMSTCandidate = mstFrontierSet.has(key) && !isMSTEdge
          const isKnapsackEdge = knapsackEdgeSet.has(key) || knapsackEdgeSet.has(edge.id)
          
          const dimRoad = (isMST && !isMSTEdge && !isMSTCandidate) || (isKnapsack && !isKnapsackEdge)

          return (
            <g key={`r-${edge.id}`} className="cursor-pointer" onClick={()=>onEdgeClick?.(edge)} opacity={dimRoad ? 0.2 : 1} style={{ transition: 'opacity 0.5s ease' }}>
              {/* Sidewalk */}
              <line x1={edge.u.x} y1={edge.u.y} x2={edge.v.x} y2={edge.v.y} stroke={COLORS.sidewalk} strokeWidth={ROAD_W+8} strokeLinecap="round" opacity="0.4"/>
              {/* Road surface */}
              <line x1={edge.u.x} y1={edge.u.y} x2={edge.v.x} y2={edge.v.y} stroke={COLORS.road} strokeWidth={ROAD_W} strokeLinecap="round"/>
              <line x1={edge.u.x} y1={edge.u.y} x2={edge.v.x} y2={edge.v.y} stroke={COLORS.roadInner} strokeWidth={ROAD_W-6} strokeLinecap="round"/>
              {/* Center dash */}
              <line x1={edge.u.x} y1={edge.u.y} x2={edge.v.x} y2={edge.v.y} stroke={COLORS.dash} strokeWidth="2" strokeDasharray="10,14"/>

              {/* Congestion/Blocked overlay */}
              {isCong && <line x1={edge.u.x} y1={edge.u.y} x2={edge.v.x} y2={edge.v.y} stroke={COLORS.red} strokeWidth={ROAD_W-8} strokeLinecap="round" opacity="0.35"/>}
              {isBlk && <line x1={edge.u.x} y1={edge.u.y} x2={edge.v.x} y2={edge.v.y} stroke={COLORS.red} strokeWidth={ROAD_W-8} strokeLinecap="round" opacity="0.6" strokeDasharray="18,10"/>}

              {/* Exploration overlay */}
              {onVisited && !onPath && !isKnapsack && !isMST && (
                <line x1={edge.u.x} y1={edge.u.y} x2={edge.v.x} y2={edge.v.y}
                  stroke={COLORS.cyan} strokeWidth={ROAD_W-12} strokeLinecap="round" opacity="0.2"
                  style={{pointerEvents:'none'}}/>
              )}
              
              {/* MST overlays */}
              {isMST && isMSTCandidate && (
                <line x1={edge.u.x} y1={edge.u.y} x2={edge.v.x} y2={edge.v.y}
                  stroke={COLORS.yellow} strokeWidth={ROAD_W-12} strokeLinecap="round" opacity="0.5"
                  style={{pointerEvents:'none'}}/>
              )}
              {isMST && isMSTEdge && (
                <g>
                  <line x1={edge.u.x} y1={edge.u.y} x2={edge.v.x} y2={edge.v.y}
                    stroke={COLORS.green} strokeWidth="8" strokeLinecap="round" filter="url(#glow-g)"
                    style={{pointerEvents:'none', transition: 'stroke 0.5s ease'}}/>
                  <line x1={edge.u.x} y1={edge.u.y} x2={edge.v.x} y2={edge.v.y}
                    stroke={COLORS.cyan} strokeWidth="4" strokeLinecap="round" style={{pointerEvents:'none'}}>
                    <animate attributeName="opacity" values="0.8;0.3;0.8" dur="1.5s" repeatCount="indefinite"/>
                  </line>
                </g>
              )}

              {/* Knapsack Zone overlay */}
              {isKnapsack && isKnapsackEdge && (
                <g>
                  <line x1={edge.u.x} y1={edge.u.y} x2={edge.v.x} y2={edge.v.y}
                    stroke={COLORS.green} strokeWidth="8" strokeLinecap="round" opacity="0.7" filter="url(#glow-g)"
                    style={{pointerEvents:'none', transition: 'stroke 0.5s ease'}}/>
                  <line x1={edge.u.x} y1={edge.u.y} x2={edge.v.x} y2={edge.v.y}
                    stroke="#fff" strokeWidth="2" strokeLinecap="round" style={{pointerEvents:'none'}}>
                    <animate attributeName="opacity" values="0.8;0.2;0.8" dur="1.5s" repeatCount="indefinite"/>
                  </line>
                </g>
              )}

              {/* Final path overlay */}
              {onPath && !isKnapsack && !isMST && (
                <line x1={edge.u.x} y1={edge.u.y} x2={edge.v.x} y2={edge.v.y}
                  stroke={isTSP ? COLORS.blue : COLORS.green} strokeWidth={ROAD_W-12} strokeLinecap="round" opacity="0.7"
                  style={{pointerEvents:'none'}} filter="url(#glow-g)"/>
              )}

              {/* Weight label (hidden for Knapsack as we show V/C) */}
              {!isKnapsack && (
                <g transform={`translate(${mx},${my})`}>
                  <rect x="-20" y="-11" width="40" height="22" rx="3" fill="rgba(0,0,0,0.75)" stroke="rgba(255,255,255,0.12)" strokeWidth="1"/>
                  <text x="0" y="4" textAnchor="middle" fill={isCong?COLORS.red:isBlk?'#888':COLORS.dash} fontSize="12" fontFamily="system-ui" fontWeight="600">
                    {edge.weight >= 999999 ? '∞' : edge.weight}
                  </text>
                </g>
              )}
              
              {/* Knapsack Value/Cost label on road */}
              {isKnapsack && (() => {
                const kItem = knapsackItems.find(it => {
                  const p = it.id.split('_');
                  return p.length >= 4 && ((p[2] == edge.u.id && p[3] == edge.v.id) || (p[3] == edge.u.id && p[2] == edge.v.id));
                });
                if (kItem) {
                  return (
                    <g transform={`translate(${mx},${my})`}>
                      <rect x="-26" y="-11" width="52" height="22" rx="2" 
                        fill={isKnapsackEdge ? 'rgba(34,197,94,0.95)' : 'rgba(0,0,0,0.85)'} 
                        stroke={isKnapsackEdge ? '#fff' : 'rgba(255,255,255,0.2)'} strokeWidth="1"/>
                      <text x="0" y="4" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="bold" fontFamily="system-ui">
                        V:{Math.round(kItem.value)} C:{Math.round(kItem.weight)}
                      </text>
                    </g>
                  );
                }
                return null;
              })()}
            </g>
          )
        })}

        {/* MST Banner on completion */}
        {isMST && currentStep > 0 && currentStep === steps.length - 1 && (
          <g transform={`translate(${SVG_W/2}, ${SVG_H/2 - 100})`} className="animate-bounce">
            <rect x="-240" y="-30" width="480" height="60" rx="8" fill="rgba(0,0,0,0.85)" stroke={COLORS.green} strokeWidth="3" filter="url(#glow-g)" />
            <text x="0" y="8" textAnchor="middle" fill="#fff" fontSize="20" fontWeight="bold" fontFamily="system-ui">
              EMERGENCY BACKBONE NETWORK CONSTRUCTED
            </text>
          </g>
        )}

        {/* ── Intersections ────────────────────────────── */}
        {nodes.map(node => {
          const orig = match(node, origin)
          const dest = match(node, destination)
          const deliv = deliveryPoints?.some(dp => match(node, dp))
          const visited = visitedSet.has(node.id)
          const isFrontier = frontierSet.has(node.id)
          const isCurrent = currentNodeId === node.id
          const dist = nodeDistances[String(node.id)]
          const hScore = nodeHScores[String(node.id)]
          const nodeColor = coloringData[node.id]

          return (
            <g key={node.id} transform={`translate(${node.x},${node.y})`}
              className="cursor-pointer" onClick={()=>onMapClick?.({lat:node.lat, lng:node.lng})}>

              {/* Intersection square */}
              <rect x={-ROAD_W/2-4} y={-ROAD_W/2-4} width={ROAD_W+8} height={ROAD_W+8} fill="#3a3a4a" rx="4"
                stroke={isMST && visited ? COLORS.green : 'none'} strokeWidth="2" filter={isMST && visited ? 'url(#glow-g)' : 'none'} />
              <rect x={-ROAD_W/2} y={-ROAD_W/2} width={ROAD_W} height={ROAD_W} fill="#4a4a5a" rx="2"/>

              {/* Crosswalk lines */}
              {[-10,-3,3,10].map(o=><line key={o} x1={o} y1={-ROAD_W/2} x2={o} y2={ROAD_W/2} stroke="rgba(255,255,255,0.07)" strokeWidth="2"/>)}

              {/* Traffic light dots — for non-coloring, decorative */}
              {!isColoring && !isTrafficControl && (
                <>
                  <circle cx={-ROAD_W/2-8} cy={-ROAD_W/2-8} r="3.5" fill={COLORS.green} opacity="0.8"/>
                  <circle cx={ROAD_W/2+8} cy={-ROAD_W/2-8} r="3.5" fill={COLORS.red} opacity="0.8"/>
                  <circle cx={-ROAD_W/2-8} cy={ROAD_W/2+8} r="3.5" fill={COLORS.red} opacity="0.8"/>
                  <circle cx={ROAD_W/2+8} cy={ROAD_W/2+8} r="3.5" fill={COLORS.green} opacity="0.8"/>
                </>
              )}

              {/* ── Graph Coloring: Traffic Light Phase Scheduling ── */}
              {isColoring && (() => {
                const color = nodeColor !== undefined ? nodeColor : null;
                // Phase cycling: even phases = N/S green, odd = E/W green
                // nodeColor determines which phase this intersection gets green
                const phase = color !== null ? color % 2 : -1;
                const nsGreen = phase === 0;
                const ewGreen = phase === 1;
                const hasColor = color !== null;
                const phaseColor = hasColor ? GRAPH_COLORS[color % GRAPH_COLORS.length] : '#555';
                return (
                  <>
                    {/* Intersection overlay with phase color */}
                    {hasColor && (
                      <rect x={-ROAD_W/2} y={-ROAD_W/2} width={ROAD_W} height={ROAD_W} rx="2"
                        fill={phaseColor} opacity="0.25"/>
                    )}
                    {/* North traffic light */}
                    <g transform={`translate(0,${-ROAD_W/2-14})`}>
                      <rect x="-8" y="-6" width="16" height="12" rx="3" fill="#222" stroke="#555" strokeWidth="1"/>
                      <circle cx="0" cy="0" r="4" fill={hasColor ? (nsGreen ? '#22c55e' : '#ef4444') : '#555'}
                        filter={hasColor ? (nsGreen ? 'url(#glow-g)' : 'url(#glow-r)') : ''}/>
                      {hasColor && <text x="0" y="-10" textAnchor="middle" fill={nsGreen ? '#22c55e' : '#ef4444'} fontSize="7" fontWeight="bold" fontFamily="system-ui">N</text>}
                    </g>
                    {/* South traffic light */}
                    <g transform={`translate(0,${ROAD_W/2+14})`}>
                      <rect x="-8" y="-6" width="16" height="12" rx="3" fill="#222" stroke="#555" strokeWidth="1"/>
                      <circle cx="0" cy="0" r="4" fill={hasColor ? (nsGreen ? '#22c55e' : '#ef4444') : '#555'}
                        filter={hasColor ? (nsGreen ? 'url(#glow-g)' : 'url(#glow-r)') : ''}/>
                      {hasColor && <text x="0" y="12" textAnchor="middle" fill={nsGreen ? '#22c55e' : '#ef4444'} fontSize="7" fontWeight="bold" fontFamily="system-ui">S</text>}
                    </g>
                    {/* East traffic light */}
                    <g transform={`translate(${ROAD_W/2+14},0)`}>
                      <rect x="-6" y="-8" width="12" height="16" rx="3" fill="#222" stroke="#555" strokeWidth="1"/>
                      <circle cx="0" cy="0" r="4" fill={hasColor ? (ewGreen ? '#22c55e' : '#ef4444') : '#555'}
                        filter={hasColor ? (ewGreen ? 'url(#glow-g)' : 'url(#glow-r)') : ''}/>
                      {hasColor && <text x="12" y="4" textAnchor="start" fill={ewGreen ? '#22c55e' : '#ef4444'} fontSize="7" fontWeight="bold" fontFamily="system-ui">E</text>}
                    </g>
                    {/* West traffic light */}
                    <g transform={`translate(${-ROAD_W/2-14},0)`}>
                      <rect x="-6" y="-8" width="12" height="16" rx="3" fill="#222" stroke="#555" strokeWidth="1"/>
                      <circle cx="0" cy="0" r="4" fill={hasColor ? (ewGreen ? '#22c55e' : '#ef4444') : '#555'}
                        filter={hasColor ? (ewGreen ? 'url(#glow-g)' : 'url(#glow-r)') : ''}/>
                      {hasColor && <text x="-12" y="4" textAnchor="end" fill={ewGreen ? '#22c55e' : '#ef4444'} fontSize="7" fontWeight="bold" fontFamily="system-ui">W</text>}
                    </g>
                    {/* Phase label — moved up to avoid overlapping N traffic light */}
                    {hasColor && (
                      <g transform="translate(0,-56)">
                        <rect x="-35" y="-11" width="70" height="22" rx="4" fill="rgba(0,0,0,0.9)" stroke={phaseColor} strokeWidth="1"/>
                        <text x="0" y="4" textAnchor="middle" fill={phaseColor} fontSize="10" fontWeight="bold" fontFamily="system-ui">
                          Phase C{color}
                        </text>
                      </g>
                    )}
                  </>
                );
              })()}
              {isColoring && isCurrent && (
                <>
                  <rect x={-ROAD_W/2-6} y={-ROAD_W/2-6} width={ROAD_W+12} height={ROAD_W+12} rx="4"
                    fill="none" stroke={COLORS.yellow} strokeWidth="3">
                    <animate attributeName="opacity" values="1;0.3;1" dur="0.8s" repeatCount="indefinite"/>
                  </rect>
                  <g transform="translate(0,-58)">
                    <rect x="-55" y="-12" width="110" height="24" rx="4" fill="rgba(0,0,0,0.9)" stroke={COLORS.yellow} strokeWidth="1"/>
                    <text x="0" y="4" textAnchor="middle" fill={COLORS.yellow} fontSize="10" fontWeight="bold" fontFamily="system-ui">
                      COLORING NODE {node.id}…
                    </text>
                  </g>
                </>
              )}

              {/* ── Algorithm exploration states ── */}
              {isTrafficControl && currentStepData?.nodes?.[node.id] && (() => {
                const tcData = currentStepData.nodes[node.id];
                const nsGreen = tcData.phase === 'Phase A';
                const ewGreen = tcData.phase === 'Phase B';
                return (
                  <>
                    <rect x={-ROAD_W/2} y={-ROAD_W/2} width={ROAD_W} height={ROAD_W} rx="2" fill={nsGreen ? COLORS.green : COLORS.red} opacity="0.1"/>
                    {/* North */}
                    <g transform={`translate(0,${-ROAD_W/2-14})`}>
                      <rect x="-8" y="-6" width="16" height="12" rx="3" fill="#222" stroke="#555" strokeWidth="1"/>
                      <circle cx="0" cy="0" r="4" fill={nsGreen ? '#22c55e' : '#ef4444'} filter={nsGreen ? 'url(#glow-g)' : 'url(#glow-r)'}/>
                      {tcData.queues.N > 0 && <text x="0" y="-10" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="bold" fontFamily="system-ui">{tcData.queues.N}🚙</text>}
                    </g>
                    {/* South */}
                    <g transform={`translate(0,${ROAD_W/2+14})`}>
                      <rect x="-8" y="-6" width="16" height="12" rx="3" fill="#222" stroke="#555" strokeWidth="1"/>
                      <circle cx="0" cy="0" r="4" fill={nsGreen ? '#22c55e' : '#ef4444'} filter={nsGreen ? 'url(#glow-g)' : 'url(#glow-r)'}/>
                      {tcData.queues.S > 0 && <text x="0" y="16" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="bold" fontFamily="system-ui">{tcData.queues.S}🚙</text>}
                    </g>
                    {/* East */}
                    <g transform={`translate(${ROAD_W/2+14},0)`}>
                      <rect x="-6" y="-8" width="12" height="16" rx="3" fill="#222" stroke="#555" strokeWidth="1"/>
                      <circle cx="0" cy="0" r="4" fill={ewGreen ? '#22c55e' : '#ef4444'} filter={ewGreen ? 'url(#glow-g)' : 'url(#glow-r)'}/>
                      {tcData.queues.E > 0 && <text x="14" y="3" textAnchor="start" fill="#fff" fontSize="9" fontWeight="bold" fontFamily="system-ui">{tcData.queues.E}🚙</text>}
                    </g>
                    {/* West */}
                    <g transform={`translate(${-ROAD_W/2-14},0)`}>
                      <rect x="-6" y="-8" width="12" height="16" rx="3" fill="#222" stroke="#555" strokeWidth="1"/>
                      <circle cx="0" cy="0" r="4" fill={ewGreen ? '#22c55e' : '#ef4444'} filter={ewGreen ? 'url(#glow-g)' : 'url(#glow-r)'}/>
                      {tcData.queues.W > 0 && <text x="-14" y="3" textAnchor="end" fill="#fff" fontSize="9" fontWeight="bold" fontFamily="system-ui">{tcData.queues.W}🚙</text>}
                    </g>
                  </>
                );
              })()}

              {/* ── Algorithm exploration states ── */}
              {isCurrent && (
                <rect x={-ROAD_W/2-6} y={-ROAD_W/2-6} width={ROAD_W+12} height={ROAD_W+12} rx="4"
                  fill="none" stroke={COLORS.yellow} strokeWidth="3" filter="url(#glow-g)">
                  <animate attributeName="opacity" values="1;0.4;1" dur="1s" repeatCount="indefinite"/>
                </rect>
              )}
              {isFrontier && !isCurrent && !isMST && (
                <rect x={-ROAD_W/2-4} y={-ROAD_W/2-4} width={ROAD_W+8} height={ROAD_W+8} rx="4"
                  fill="none" stroke={COLORS.cyan} strokeWidth="2" opacity="0.6"/>
              )}
              {visited && !isCurrent && !isFrontier && !orig && !dest && !isMST && (
                <rect x={-ROAD_W/2-2} y={-ROAD_W/2-2} width={ROAD_W+4} height={ROAD_W+4} rx="4"
                  fill="none" stroke="rgba(100,200,255,0.3)" strokeWidth="1.5"/>
              )}

              {/* ── Distance label (Dijkstra) ── */}
              {isDijkstra && dist !== undefined && (
                <g transform="translate(0,-38)">
                  <rect x="-18" y="-10" width="36" height="20" rx="3" fill="rgba(0,0,0,0.85)" stroke={COLORS.cyan} strokeWidth="1"/>
                  <text x="0" y="4" textAnchor="middle" fill={COLORS.cyan} fontSize="11" fontWeight="bold" fontFamily="system-ui">
                    d={Math.round(dist)}
                  </text>
                </g>
              )}

              {/* ── A* labels: g(n) + h(n) ── */}
              {isAStar && (dist !== undefined || hScore !== undefined) && (
                <>
                  {dist !== undefined && (
                    <g transform="translate(-25,-38)">
                      <rect x="-16" y="-10" width="32" height="20" rx="3" fill="rgba(0,0,0,0.85)" stroke={COLORS.green} strokeWidth="1"/>
                      <text x="0" y="4" textAnchor="middle" fill={COLORS.green} fontSize="10" fontWeight="bold" fontFamily="system-ui">
                        g={Math.round(dist)}
                      </text>
                    </g>
                  )}
                  {hScore !== undefined && (
                    <g transform="translate(25,-38)">
                      <rect x="-16" y="-10" width="32" height="20" rx="3" fill="rgba(0,0,0,0.85)" stroke={COLORS.purple} strokeWidth="1"/>
                      <text x="0" y="4" textAnchor="middle" fill={COLORS.purple} fontSize="10" fontWeight="bold" fontFamily="system-ui">
                        h={Math.round(hScore)}
                      </text>
                    </g>
                  )}
                </>
              )}

              {/* ── Origin marker ── */}
              {orig && !isKnapsack && (
                <g filter="url(#glow-g)">
                  <circle r="18" fill="rgba(34,197,94,0.25)" stroke={COLORS.green} strokeWidth="3"/>
                  <circle r="7" fill={COLORS.green}/>
                  <g transform="translate(0,-50)">
                    <rect x="-32" y="-11" width="64" height="22" rx="4" fill="rgba(0,0,0,0.9)" stroke={COLORS.green} strokeWidth="1"/>
                    <text x="0" y="4" textAnchor="middle" fill={COLORS.green} fontSize="11" fontWeight="bold" fontFamily="system-ui">SOURCE</text>
                  </g>
                </g>
              )}

              {/* ── Destination marker ── */}
              {dest && !isKnapsack && (
                <g filter="url(#glow-r)">
                  <circle r="18" fill="rgba(239,68,68,0.25)" stroke={COLORS.red} strokeWidth="3"/>
                  <circle r="7" fill={COLORS.red}/>
                  <g transform="translate(0,-50)">
                    <rect x="-50" y="-11" width="100" height="22" rx="4" fill="rgba(0,0,0,0.9)" stroke={COLORS.red} strokeWidth="1"/>
                    <text x="0" y="4" textAnchor="middle" fill={COLORS.red} fontSize="11" fontWeight="bold" fontFamily="system-ui">DESTINATION</text>
                  </g>
                </g>
              )}
              
              {/* ── Hospital marker (Knapsack Start) ── */}
              {isKnapsack && orig && (
                <g filter="url(#glow-r)">
                  <rect x="-16" y="-16" width="32" height="32" fill="#fff" rx="4" />
                  <rect x="-12" y="-4" width="24" height="8" fill={COLORS.red} />
                  <rect x="-4" y="-12" width="8" height="24" fill={COLORS.red} />
                  <g transform="translate(0,-45)">
                    <rect x="-35" y="-11" width="70" height="22" rx="4" fill="rgba(0,0,0,0.9)" stroke="#fff" strokeWidth="1"/>
                    <text x="0" y="4" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="bold" fontFamily="system-ui">HOSPITAL</text>
                  </g>
                </g>
              )}

              {/* ── Delivery marker (TSP) — offset to side of intersection ── */}
              {deliv && !orig && !dest && (
                <g transform="translate(35,-35)" filter="url(#glow-b)">
                  <rect x="-10" y="-8" width="20" height="18" fill="#fbbf24" rx="1" />
                  <polygon points="-13,-8 0,-18 13,-8" fill="#f59e0b" />
                  <rect x="-3" y="2" width="6" height="8" fill="#78350f" />
                  <g transform="translate(0,-24)">
                    <rect x="-26" y="-9" width="52" height="18" rx="3" fill="rgba(0,0,0,0.9)" stroke={COLORS.blue} strokeWidth="1"/>
                    <text x="0" y="3" textAnchor="middle" fill={COLORS.blue} fontSize="9" fontWeight="bold" fontFamily="system-ui">📦 DELIVERY</text>
                  </g>
                </g>
              )}
            </g>
          )
        })}

        {/* ── Smart Vehicle ────────────────────────────── */}
        {vehiclePath?.length > 1 && !isKnapsack && (
          <SmartVehicle 
            pathPoints={vehiclePath} 
            type={isTSP ? 'truck' : 'car'} 
            color={isTSP ? COLORS.blue : COLORS.green}
          />
        )}
        
        {/* ── Knapsack: Zone overlay with risk/cost labels ── */}
        {isKnapsack && (() => {
          const cxMid = SVG_W / 2, cyMid = SVG_H / 2;
          const zones = [
            { id: 'TL', label: 'ZONE NW', x: PAD, y: PAD, w: cxMid - PAD, h: cyMid - PAD, val: 0, cost: 0, sVal: 0, sCost: 0 },
            { id: 'TR', label: 'ZONE NE', x: cxMid, y: PAD, w: SVG_W - cxMid - PAD, h: cyMid - PAD, val: 0, cost: 0, sVal: 0, sCost: 0 },
            { id: 'BL', label: 'ZONE SW', x: PAD, y: cyMid, w: cxMid - PAD, h: SVG_H - cyMid - PAD, val: 0, cost: 0, sVal: 0, sCost: 0 },
            { id: 'BR', label: 'ZONE SE', x: cxMid, y: cyMid, w: SVG_W - cxMid - PAD, h: SVG_H - cyMid - PAD, val: 0, cost: 0, sVal: 0, sCost: 0 },
          ];

          // Compute zone stats based on knapsackItems
          knapsackItems.forEach(item => {
            const parts = item.id.split('_');
            if (parts.length >= 4 && parts[0] === 'edge') {
              const uId = parts[2], vId = parts[3];
              const e = edges.find(ed => (ed.u.id == uId && ed.v.id == vId) || (ed.v.id == uId && ed.u.id == vId));
              if (e) {
                const mx = (e.u.x + e.v.x) / 2;
                const my = (e.u.y + e.v.y) / 2;
                const isSelected = knapsackEdgeSet.has(`${uId}-${vId}`) || knapsackEdgeSet.has(`${vId}-${uId}`);
                zones.forEach(z => {
                  if (mx >= z.x && mx < z.x + z.w && my >= z.y && my < z.y + z.h) {
                    z.val += item.value;
                    z.cost += item.weight;
                    if (isSelected) {
                      z.sVal += item.value;
                      z.sCost += item.weight;
                    }
                  }
                });
              }
            }
          });

          return zones.map(z => {
            const isSelected = z.sVal > 0;
            return (
              <g key={z.id}>
                {/* Zone background */}
                <rect x={z.x} y={z.y} width={z.w} height={z.h} rx="4"
                  fill={isSelected ? 'rgba(34,197,94,0.08)' : 'rgba(59,130,246,0.03)'}
                  stroke={isSelected ? 'rgba(34,197,94,0.4)' : 'rgba(255,255,255,0.05)'}
                  strokeWidth={isSelected ? '2' : '1'}
                  strokeDasharray={isSelected ? '' : '8,4'}
                  style={{pointerEvents:'none'}}
                />
                
                {/* Zone label */}
                <g transform={`translate(${z.x + z.w/2}, ${z.y + 22})`}>
                  <rect x="-45" y="-12" width="90" height="24" rx="4"
                    fill={isSelected ? 'rgba(34,197,94,0.8)' : 'rgba(0,0,0,0.5)'}
                    stroke={isSelected ? '#fff' : 'rgba(255,255,255,0.1)'} strokeWidth="1"/>
                  <text x="0" y="4" textAnchor="middle"
                    fill={isSelected ? '#fff' : 'rgba(255,255,255,0.7)'} fontSize="10" fontWeight="bold" fontFamily="system-ui">
                    {isSelected ? '✅ ' : ''}{z.label}
                  </text>
                </g>
                
                {/* Value/Cost stats */}
                <g transform={`translate(${z.x + z.w/2}, ${z.y + 54})`}>
                  <rect x="-60" y="-14" width="120" height="34" rx="4" fill="rgba(0,0,0,0.85)" stroke="rgba(255,255,255,0.15)"/>
                  <text x="0" y="-2" textAnchor="middle" fill="rgba(255,255,255,0.9)" fontSize="10" fontFamily="system-ui" fontWeight="bold">
                    Zone Profit: {Math.round(z.val)}
                  </text>
                  <text x="0" y="12" textAnchor="middle" fill="rgba(255,255,255,0.6)" fontSize="9" fontFamily="system-ui">
                    Maint. Cost: {Math.round(z.cost)}
                  </text>
                </g>
                
                {/* Selected stats (if any) */}
                {isSelected && (
                  <g transform={`translate(${z.x + z.w/2}, ${z.y + 96})`}>
                    <rect x="-65" y="-12" width="130" height="24" rx="4" fill="rgba(34,197,94,0.15)" stroke="#22c55e" strokeWidth="1"/>
                    <text x="0" y="4" textAnchor="middle" fill="#22c55e" fontSize="9" fontFamily="system-ui" fontWeight="bold">
                      CAPTURED: V:{Math.round(z.sVal)} C:{Math.round(z.sCost)}
                    </text>
                  </g>
                )}
              </g>
            );
          });
        })()}

        {/* ── HUD ──────────────────────────────────────── */}
        <g transform="translate(14,14)">
          <rect width="240" height="32" rx="4" fill="rgba(0,0,0,0.7)" stroke="rgba(255,255,255,0.1)" strokeWidth="1"/>
          <text x="12" y="21" fill="#fff" fontSize="12" fontWeight="bold" fontFamily="system-ui">
            METROMIND CITY · {nodes.length} nodes · {edges.length} roads
          </text>
        </g>

        {/* Step counter */}
        {steps?.length > 0 && (
          <g transform={`translate(${SVG_W-14},14)`}>
            <rect x="-200" width="200" height="32" rx="4" fill="rgba(0,0,0,0.7)" stroke="rgba(255,255,255,0.1)" strokeWidth="1"/>
            <text x="-100" y="21" textAnchor="middle" fill={COLORS.yellow} fontSize="12" fontWeight="bold" fontFamily="system-ui">
              STEP {Math.min(currentStep+1, steps.length)} / {steps.length}
            </text>
          </g>
        )}

        {/* Legend for A* */}
        {isAStar && steps?.length > 0 && (
          <g transform={`translate(14,${SVG_H-50})`}>
            <rect width="260" height="40" rx="4" fill="rgba(0,0,0,0.8)" stroke="rgba(255,255,255,0.1)" strokeWidth="1"/>
            <circle cx="16" cy="20" r="5" fill={COLORS.green}/><text x="28" y="24" fill={COLORS.green} fontSize="11" fontFamily="system-ui">g(n) = cost from start</text>
            <circle cx="150" cy="20" r="5" fill={COLORS.purple}/><text x="162" y="24" fill={COLORS.purple} fontSize="11" fontFamily="system-ui">h(n) = heuristic</text>
          </g>
        )}

        {/* Legend for Dijkstra */}
        {isDijkstra && steps?.length > 0 && (
          <g transform={`translate(14,${SVG_H-50})`}>
            <rect width="340" height="40" rx="4" fill="rgba(0,0,0,0.8)" stroke="rgba(255,255,255,0.1)" strokeWidth="1"/>
            <rect x="12" y="12" width="14" height="14" rx="2" fill="none" stroke={COLORS.yellow} strokeWidth="2"/>
            <text x="32" y="24" fill={COLORS.yellow} fontSize="11" fontFamily="system-ui">Current</text>
            <rect x="82" y="12" width="14" height="14" rx="2" fill="none" stroke={COLORS.cyan} strokeWidth="2"/>
            <text x="102" y="24" fill={COLORS.cyan} fontSize="11" fontFamily="system-ui">Frontier</text>
            <circle cx="170" cy="19" r="5" fill={COLORS.cyan}/>
            <text x="182" y="24" fill={COLORS.cyan} fontSize="11" fontFamily="system-ui">d(n) = shortest dist</text>
          </g>
        )}
        
        {/* Legend for MST */}
        {isMST && steps?.length > 0 && (
          <g transform={`translate(14,${SVG_H-50})`}>
            <rect width="320" height="40" rx="4" fill="rgba(0,0,0,0.85)" stroke="rgba(255,255,255,0.1)" strokeWidth="1"/>
            <line x1="12" y1="20" x2="26" y2="20" stroke={COLORS.green} strokeWidth="4" filter="url(#glow-g)"/>
            <text x="32" y="24" fill={COLORS.green} fontSize="11" fontFamily="system-ui">MST Selected</text>
            <line x1="120" y1="20" x2="134" y2="20" stroke={COLORS.yellow} strokeWidth="4"/>
            <text x="140" y="24" fill={COLORS.yellow} fontSize="11" fontFamily="system-ui">Candidate Edge</text>
            <text x="230" y="24" fill="#fff" fontSize="11" fontWeight="bold" fontFamily="system-ui">Total Cost: {Math.round(mstTotalCost)}</text>
          </g>
        )}

        {/* Legend for Graph Coloring — Traffic Light Phases */}
        {isColoring && steps?.length > 0 && (
          <g transform={`translate(14,${SVG_H-75})`}>
            <rect width="540" height="65" rx="4" fill="rgba(0,0,0,0.9)" stroke="rgba(255,255,255,0.15)" strokeWidth="1"/>
            <text x="12" y="16" fill="#fff" fontSize="11" fontWeight="bold" fontFamily="system-ui">TRAFFIC SIGNAL SCHEDULING (Welsh-Powell Graph Coloring)</text>
            <text x="12" y="30" fill="rgba(255,255,255,0.6)" fontSize="10" fontFamily="system-ui">Each color = one signal phase. Same-color nodes get GREEN simultaneously.</text>
            {GRAPH_COLORS.slice(0,4).map((c,i) => (
              <g key={i}>
                <rect x={12+i*70} y={38} width="14" height="14" rx="2" fill={c}/>
                <text x={30+i*70} y={50} fill={c} fontSize="10" fontFamily="system-ui">Phase {i}: {i%2===0?'N/S':'E/W'} 🟢</text>
              </g>
            ))}
            <text x={300} y={50} fill={COLORS.yellow} fontSize="10" fontFamily="system-ui">
              Step {Math.min(currentStep+1, steps.length)}: {currentStepData?.current_node !== undefined ? `Assigning Node ${currentStepData.current_node} → C${currentStepData.assigned_color}` : 'Complete'}
            </text>
          </g>
        )}

        {/* Legend for Knapsack — Zone Allocation */}
        {isKnapsack && steps?.length > 0 && (
          <g transform={`translate(14,${SVG_H-65})`}>
            <rect width="520" height="55" rx="4" fill="rgba(0,0,0,0.9)" stroke="rgba(255,255,255,0.15)" strokeWidth="1"/>
            <text x="12" y="16" fill="#fff" fontSize="11" fontWeight="bold" fontFamily="system-ui">EMERGENCY RESOURCE ALLOCATION (0/1 Knapsack)</text>
            <text x="12" y="30" fill="rgba(255,255,255,0.6)" fontSize="10" fontFamily="system-ui">Select zones to maximize risk coverage within resource budget ({knapsackBudget || '?'})</text>
            <rect x="12" y="36" width="14" height="12" rx="2" fill={COLORS.green}/>
            <text x="30" y="46" fill={COLORS.green} fontSize="10" fontFamily="system-ui">🚑 Selected Zone</text>
            <rect x="140" y="36" width="14" height="12" rx="2" fill="rgba(59,130,246,0.3)" stroke="rgba(255,255,255,0.2)" strokeWidth="1"/>
            <text x="158" y="46" fill="rgba(255,255,255,0.5)" fontSize="10" fontFamily="system-ui">Unselected Zone</text>
            <text x="290" y="46" fill="#fff" fontSize="10" fontFamily="system-ui">
              Items: {currentStepData?.selected_items?.length || 0} | Value: {Math.round(currentStepData?.current_value || 0)}
            </text>
          </g>
        )}

        {/* Legend for TSP */}
        {isTSP && steps?.length > 0 && (
          <g transform={`translate(14,${SVG_H-50})`}>
            <rect width="400" height="40" rx="4" fill="rgba(0,0,0,0.85)" stroke="rgba(255,255,255,0.15)" strokeWidth="1"/>
            <text x="12" y="16" fill="#fff" fontSize="11" fontWeight="bold" fontFamily="system-ui">TSP: Find shortest route visiting all delivery points exactly once</text>
            <rect x="12" y="22" width="14" height="12" rx="2" fill={COLORS.blue}/>
            <text x="30" y="32" fill={COLORS.blue} fontSize="11" fontFamily="system-ui">Optimal Route</text>
            <text x="150" y="32" fill="#fbbf24" fontSize="11" fontFamily="system-ui">🏠 = Delivery Point</text>
            <text x="290" y="32" fill="#fff" fontSize="11" fontFamily="system-ui">Dist: {Math.round(currentStepData?.current_distance || 0)}</text>
          </g>
        )}
        {/* Legend for Traffic Control */}
        {isTrafficControl && steps?.length > 0 && (
          <g transform={`translate(14,${SVG_H-50})`}>
            <rect width="360" height="40" rx="4" fill="rgba(0,0,0,0.85)" stroke="rgba(255,255,255,0.15)" strokeWidth="1"/>
            <text x="12" y="16" fill="#fff" fontSize="11" fontWeight="bold" fontFamily="system-ui">UCB + Skyline AI Traffic Controller</text>
            <circle cx="16" cy="28" r="4" fill={COLORS.green} filter="url(#glow-g)"/><text x="24" y="32" fill={COLORS.green} fontSize="11" fontFamily="system-ui">Green Phase</text>
            <circle cx="106" cy="28" r="4" fill={COLORS.red} filter="url(#glow-r)"/><text x="114" y="32" fill={COLORS.red} fontSize="11" fontFamily="system-ui">Red Phase</text>
            <text x="180" y="32" fill="#fff" fontSize="11" fontFamily="system-ui">🚙 = Cars Queued</text>
          </g>
        )}
      </svg>
    </div>
  )
}
