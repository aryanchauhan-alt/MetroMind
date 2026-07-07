import { useState, useRef, useCallback, useEffect } from 'react'

/*
 * Interactive SVG Graph Editor
 * - Click canvas: add node
 * - Click node then another node: add edge
 * - Drag node: move it
 * - Click edge weight: edit
 * - Right-click node/edge: delete
 */

const SVG_W = 900, SVG_H = 500
const NODE_R = 24
const GRAPH_COLORS = ['#ef4444','#3b82f6','#22c55e','#eab308','#a855f7','#f97316','#06b6d4','#ec4899']

export default function GraphEditor({
  nodes, edges, onNodesChange, onEdgesChange,
  stepData, algorithm, sourceId, destId,
  onNodeClick, mode = 'edit', // 'edit' | 'setSource' | 'setDest' | 'view'
}) {
  const svgRef = useRef(null)
  const [dragging, setDragging] = useState(null) // node id being dragged
  const [edgeStart, setEdgeStart] = useState(null) // first node for edge creation
  const [mousePos, setMousePos] = useState(null)

  const getSVGCoords = useCallback((e) => {
    const svg = svgRef.current
    if (!svg) return { x: 0, y: 0 }
    const pt = svg.createSVGPoint()
    pt.x = e.clientX; pt.y = e.clientY
    const ctm = svg.getScreenCTM()?.inverse()
    if (!ctm) return { x: 0, y: 0 }
    const svgP = pt.matrixTransform(ctm)
    return { x: Math.round(svgP.x), y: Math.round(svgP.y) }
  }, [])

  const handleSVGClick = useCallback((e) => {
    if (e.target !== svgRef.current && e.target.tagName !== 'rect') return
    if (mode !== 'edit') return
    if (edgeStart) { setEdgeStart(null); return }
    const { x, y } = getSVGCoords(e)
    // Add new node
    const ids = nodes.map(n => parseInt(n.id) || 0)
    const newId = String(Math.max(0, ...ids) + 1)
    onNodesChange([...nodes, { id: newId, x, y }])
  }, [nodes, onNodesChange, getSVGCoords, edgeStart, mode])

  const handleNodeMouseDown = useCallback((e, nodeId) => {
    e.stopPropagation()
    if (e.button === 2) return // right click handled separately
    if (mode === 'setSource' || mode === 'setDest') {
      onNodeClick?.(nodeId)
      return
    }
    if (mode !== 'edit') return
    if (edgeStart) {
      if (edgeStart !== nodeId) {
        const exists = edges.some(e =>
          (e.source === edgeStart && e.target === nodeId) ||
          (e.source === nodeId && e.target === edgeStart)
        )
        if (!exists) {
          const weight = prompt('Edge weight:', '1')
          if (weight !== null) {
            onEdgesChange([...edges, { source: edgeStart, target: nodeId, weight }])
          }
        }
      }
      setEdgeStart(null)
      return
    }
    setDragging(nodeId)
  }, [edgeStart, edges, onEdgesChange, mode, onNodeClick])

  const handleNodeDoubleClick = useCallback((e, nodeId) => {
    e.stopPropagation()
    if (mode !== 'edit') return
    setEdgeStart(nodeId)
  }, [mode])

  const handleMouseMove = useCallback((e) => {
    const coords = getSVGCoords(e)
    setMousePos(coords)
    if (!dragging) return
    onNodesChange(nodes.map(n => n.id === dragging ? { ...n, x: coords.x, y: coords.y } : n))
  }, [dragging, nodes, onNodesChange, getSVGCoords])

  const handleMouseUp = useCallback(() => { setDragging(null) }, [])

  const handleContextMenu = useCallback((e, type, id) => {
    e.preventDefault()
    e.stopPropagation()
    if (mode !== 'edit') return
    if (type === 'node') {
      onNodesChange(nodes.filter(n => n.id !== id))
      onEdgesChange(edges.filter(e => e.source !== id && e.target !== id))
    } else if (type === 'edge') {
      onEdgesChange(edges.filter((_, i) => i !== id))
    }
  }, [nodes, edges, onNodesChange, onEdgesChange, mode])

  const handleEdgeWeightClick = useCallback((e, idx) => {
    e.stopPropagation()
    if (mode !== 'edit') return
    const newW = prompt('New weight:', edges[idx].weight)
    if (newW !== null) {
      onEdgesChange(edges.map((edge, i) => i === idx ? { ...edge, weight: newW } : edge))
    }
  }, [edges, onEdgesChange, mode])

  // Step data visualisation helpers
  const visitedSet = new Set(stepData?.visited || [])
  const frontierSet = new Set(stepData?.frontier || [])
  const currentNode = stepData?.current
  const pathSet = new Set(stepData?.path || [])
  const tourEdges = new Set(stepData?.tour
    ? stepData.tour.slice(0, -1).map((n, i) => `${n}-${stepData.tour[i + 1]}`)
    : []
  )
  const mstEdgeSet = new Set(stepData?.mstEdges || [])
  const highlightEdgeSet = new Set(stepData?.highlightEdges || [])
  const coloring = stepData?.coloring || {}

  const isEdgeHighlighted = (src, tgt) => {
    return highlightEdgeSet.has(`${src}-${tgt}`) || highlightEdgeSet.has(`${tgt}-${src}`) ||
           tourEdges.has(`${src}-${tgt}`) || tourEdges.has(`${tgt}-${src}`) ||
           mstEdgeSet.has(`${src}-${tgt}`) || mstEdgeSet.has(`${tgt}-${src}`)
  }

  const isEdgeOnPath = (src, tgt) => {
    if (!stepData?.path) return false
    const p = stepData.path
    for (let i = 0; i < p.length - 1; i++) {
      if ((p[i] === src && p[i+1] === tgt) || (p[i] === tgt && p[i+1] === src)) return true
    }
    return false
  }

  return (
    <div className="relative w-full" style={{ background: '#fff' }}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        preserveAspectRatio="xMidYMid meet"
        className="w-full border-4 border-thonik-black cursor-crosshair"
        style={{ display: 'block', minHeight: '420px' }}
        onClick={handleSVGClick}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onContextMenu={(e) => e.preventDefault()}
      >
        <rect width={SVG_W} height={SVG_H} fill="#fafafa" />

        {/* Grid */}
        {Array.from({ length: 18 }).map((_, i) => (
          <line key={`gx${i}`} x1={(i+1)*50} y1={0} x2={(i+1)*50} y2={SVG_H} stroke="#e5e5e5" strokeWidth="0.5" />
        ))}
        {Array.from({ length: 10 }).map((_, i) => (
          <line key={`gy${i}`} x1={0} y1={(i+1)*50} x2={SVG_W} y2={(i+1)*50} stroke="#e5e5e5" strokeWidth="0.5" />
        ))}

        {/* Draw edge-creation line */}
        {edgeStart && mousePos && (() => {
          const n = nodes.find(n => n.id === edgeStart)
          if (!n) return null
          return <line x1={n.x} y1={n.y} x2={mousePos.x} y2={mousePos.y}
            stroke="#aaa" strokeWidth="2" strokeDasharray="6,4" />
        })()}

        {/* Edges */}
        {edges.map((edge, idx) => {
          const src = nodes.find(n => n.id === edge.source)
          const tgt = nodes.find(n => n.id === edge.target)
          if (!src || !tgt) return null
          const mx = (src.x + tgt.x) / 2, my = (src.y + tgt.y) / 2
          const highlighted = isEdgeHighlighted(edge.source, edge.target)
          const onPath = isEdgeOnPath(edge.source, edge.target)
          const color = onPath ? '#22c55e' : highlighted ? '#f97316' : '#1a1a1a'
          const width = (onPath || highlighted) ? 6 : 3

          return (
            <g key={`e-${idx}`}>
              <line x1={src.x} y1={src.y} x2={tgt.x} y2={tgt.y}
                stroke={color} strokeWidth={width}
                onContextMenu={(e) => handleContextMenu(e, 'edge', idx)}
                className="cursor-pointer" />
              {edge.weight && edge.weight !== 'conflict' && (
                <g onClick={(e) => handleEdgeWeightClick(e, idx)} className="cursor-pointer">
                  <rect x={mx - 20} y={my - 16} width={40} height={32} rx="6"
                    fill="#fff" stroke={color} strokeWidth="2.5"
                    filter="drop-shadow(0 1px 3px rgba(0,0,0,0.15))" />
                  <text x={mx} y={my + 1} textAnchor="middle" dominantBaseline="central"
                    fontSize="18" fontWeight="900" fontFamily="system-ui" fill="#1a1a1a">
                    {edge.weight}
                  </text>
                </g>
              )}
              {edge.weight === 'conflict' && (
                <line x1={src.x} y1={src.y} x2={tgt.x} y2={tgt.y}
                  stroke="#ccc" strokeWidth="2" strokeDasharray="8,6" pointerEvents="none" />
              )}
            </g>
          )
        })}

        {/* Nodes */}
        {nodes.map(node => {
          const isSource = node.id === sourceId
          const isDest = node.id === destId
          const isVisited = visitedSet.has(node.id)
          const isFrontier = frontierSet.has(node.id)
          const isCurrent = currentNode === node.id
          const isOnPath = pathSet.has(node.id)
          const nodeColor = coloring[node.id]

          let fill = '#fff', stroke = '#1a1a1a', textFill = '#1a1a1a'
          if (nodeColor !== undefined) {
            fill = GRAPH_COLORS[nodeColor % GRAPH_COLORS.length]
            textFill = '#1a1a1a'
          } else if (isCurrent) {
            fill = '#eab308'; stroke = '#eab308'
          } else if (isOnPath) {
            fill = '#22c55e'; textFill = '#1a1a1a'; stroke = '#22c55e'
          } else if (isSource) {
            fill = '#22c55e'; textFill = '#1a1a1a'; stroke = '#16a34a'
          } else if (isDest) {
            fill = '#ef4444'; textFill = '#fff'; stroke = '#dc2626'
          } else if (isFrontier) {
            fill = '#dbeafe'; stroke = '#3b82f6'
          } else if (isVisited) {
            fill = '#1a1a1a'; textFill = '#fff'
          }

          // A* labels
          const g = stepData?.g_scores?.[node.id]
          const h = stepData?.h_scores?.[node.id]
          const f = stepData?.f_scores?.[node.id]
          // Dijkstra label
          const dVal = stepData?.distances?.[node.id]

          return (
            <g key={node.id}
              onMouseDown={(e) => handleNodeMouseDown(e, node.id)}
              onDoubleClick={(e) => handleNodeDoubleClick(e, node.id)}
              onContextMenu={(e) => handleContextMenu(e, 'node', node.id)}
              className="cursor-grab"
            >
              {/* Pulse for current */}
              {isCurrent && (
                <circle cx={node.x} cy={node.y} r={NODE_R + 8}
                  fill="none" stroke="#eab308" strokeWidth="3" opacity="0.6">
                  <animate attributeName="r" values={`${NODE_R+4};${NODE_R+12};${NODE_R+4}`} dur="1s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.8;0.2;0.8" dur="1s" repeatCount="indefinite" />
                </circle>
              )}

              <circle cx={node.x} cy={node.y} r={NODE_R}
                fill={fill} stroke={stroke} strokeWidth="3" />
              <text x={node.x} y={node.y + 1} textAnchor="middle" dominantBaseline="central"
                fill={textFill} fontSize="16" fontWeight="bold" fontFamily="system-ui">
                {node.id}
              </text>

              {/* Source/Dest badge */}
              {isSource && !isDest && (
                <text x={node.x} y={node.y - NODE_R - 8} textAnchor="middle"
                  fill="#16a34a" fontSize="11" fontWeight="bold" fontFamily="system-ui">SRC</text>
              )}
              {isDest && !isSource && (
                <text x={node.x} y={node.y - NODE_R - 8} textAnchor="middle"
                  fill="#dc2626" fontSize="11" fontWeight="bold" fontFamily="system-ui">DEST</text>
              )}

              {/* A* labels: g, h, f */}
              {algorithm === 'astar' && g !== undefined && g < Infinity && (
                <g transform={`translate(${node.x + NODE_R + 4}, ${node.y - 16})`}>
                  <rect x="-2" y="-10" width="62" height="36" rx="3" fill="rgba(0,0,0,0.85)" />
                  <text x="3" y="2" fill="#22c55e" fontSize="10" fontFamily="monospace">g={typeof g === 'number' ? g.toFixed(1) : g}</text>
                  <text x="3" y="13" fill="#a855f7" fontSize="10" fontFamily="monospace">h={typeof h === 'number' ? h.toFixed(1) : h}</text>
                  <text x="3" y="24" fill="#eab308" fontSize="10" fontFamily="monospace">f={typeof f === 'number' ? f.toFixed(1) : f}</text>
                </g>
              )}

              {/* Dijkstra distance label */}
              {algorithm === 'dijkstra' && dVal !== undefined && dVal < Infinity && (
                <g transform={`translate(${node.x + NODE_R + 4}, ${node.y - 6})`}>
                  <rect x="-2" y="-10" width="48" height="20" rx="3" fill="rgba(0,0,0,0.85)" />
                  <text x="3" y="4" fill="#06b6d4" fontSize="11" fontFamily="monospace">d={typeof dVal === 'number' ? dVal.toFixed(1) : dVal}</text>
                </g>
              )}

              {/* Graph coloring label */}
              {algorithm === 'coloring' && nodeColor !== undefined && (
                <text x={node.x} y={node.y + NODE_R + 16} textAnchor="middle"
                  fill={GRAPH_COLORS[nodeColor % GRAPH_COLORS.length]}
                  fontSize="12" fontWeight="bold" fontFamily="system-ui">C{nodeColor}</text>
              )}

              {/* Node label */}
              {node.label && (
                <text x={node.x} y={node.y + NODE_R + 16} textAnchor="middle"
                  fill="#000" fontSize="10" fontFamily="system-ui" fontWeight="bold">{node.label}</text>
              )}
            </g>
          )
        })}

        {/* Mode indicator */}
        {edgeStart && (
          <g>
            <rect x="4" y="4" width="220" height="28" rx="4" fill="rgba(0,0,0,0.8)" />
            <text x="12" y="22" fill="#eab308" fontSize="12" fontFamily="system-ui" fontWeight="bold">
              Click another node to create edge…
            </text>
          </g>
        )}
      </svg>

      {/* Instructions bar */}
      {mode === 'edit' && (
        <div className="text-xs text-gray-500 mt-1 font-mono">
          Click: add node · Double-click node: start edge · Drag: move · Right-click: delete · Click weight: edit
        </div>
      )}
    </div>
  )
}
