import { useEffect, useRef, useState } from 'react'
import { ALGORITHM_COLORS } from '../../utils/constants'

function GraphCanvas({
  nodes = [],
  edges = [],
  visitedNodes = [],
  currentNode = null,
  pathNodes = [],
  width = 400,
  height = 300,
  algorithm = 'dijkstra',
}) {
  const canvasRef = useRef(null)
  const [scale, setScale] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    const dpr = window.devicePixelRatio || 1

    canvas.width = width * dpr
    canvas.height = height * dpr
    ctx.scale(dpr, dpr)

    // Clear canvas
    ctx.fillStyle = '#1a1a2e'
    ctx.fillRect(0, 0, width, height)

    if (nodes.length === 0) {
      ctx.fillStyle = '#64748b'
      ctx.font = '14px Inter'
      ctx.textAlign = 'center'
      ctx.fillText('No graph data', width / 2, height / 2)
      return
    }

    // Calculate bounds
    const lats = nodes.map((n) => n.lat)
    const lngs = nodes.map((n) => n.lng)
    const minLat = Math.min(...lats)
    const maxLat = Math.max(...lats)
    const minLng = Math.min(...lngs)
    const maxLng = Math.max(...lngs)

    const padding = 30
    const scaleX = (width - padding * 2) / (maxLng - minLng || 1)
    const scaleY = (height - padding * 2) / (maxLat - minLat || 1)
    const s = Math.min(scaleX, scaleY) * scale

    const toCanvas = (lat, lng) => ({
      x: (lng - minLng) * s + padding + offset.x,
      y: height - ((lat - minLat) * s + padding) + offset.y,
    })

    // Create node lookup
    const nodeMap = new Map(nodes.map((n) => [n.id, n]))
    const visitedSet = new Set(visitedNodes.map((v) => v.id || v))
    const pathSet = new Set(pathNodes.map((p) => p.id || p))

    // Draw edges
    ctx.strokeStyle = '#374151'
    ctx.lineWidth = 0.5
    ctx.beginPath()
    edges.forEach((edge) => {
      const source = nodeMap.get(edge.source)
      const target = nodeMap.get(edge.target)
      if (source && target) {
        const from = toCanvas(source.lat, source.lng)
        const to = toCanvas(target.lat, target.lng)
        ctx.moveTo(from.x, from.y)
        ctx.lineTo(to.x, to.y)
      }
    })
    ctx.stroke()

    // Draw path edges
    if (pathNodes.length > 1) {
      const color = ALGORITHM_COLORS[algorithm] || '#0ea5e9'
      ctx.strokeStyle = color
      ctx.lineWidth = 3
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.beginPath()

      for (let i = 0; i < pathNodes.length - 1; i++) {
        const curr = pathNodes[i]
        const next = pathNodes[i + 1]
        const from = toCanvas(curr.lat || curr.y, curr.lng || curr.x)
        const to = toCanvas(next.lat || next.y, next.lng || next.x)

        if (i === 0) {
          ctx.moveTo(from.x, from.y)
        }
        ctx.lineTo(to.x, to.y)
      }
      ctx.stroke()
    }

    // Draw nodes
    nodes.forEach((node) => {
      const { x, y } = toCanvas(node.lat, node.lng)
      const isVisited = visitedSet.has(node.id)
      const isPath = pathSet.has(node.id)
      const isCurrent = currentNode === node.id

      let radius = 2
      let color = '#64748b'

      if (isPath) {
        radius = 4
        color = '#22c55e'
      } else if (isCurrent) {
        radius = 6
        color = '#e94560'
      } else if (isVisited) {
        radius = 3
        color = ALGORITHM_COLORS[algorithm] || '#0ea5e9'
      }

      ctx.beginPath()
      ctx.arc(x, y, radius, 0, Math.PI * 2)
      ctx.fillStyle = color
      ctx.fill()

      if (isCurrent) {
        ctx.beginPath()
        ctx.arc(x, y, radius + 3, 0, Math.PI * 2)
        ctx.strokeStyle = '#e94560'
        ctx.lineWidth = 2
        ctx.stroke()
      }
    })

    // Draw current node highlight
    if (currentNode !== null) {
      const node = nodeMap.get(currentNode)
      if (node) {
        const { x, y } = toCanvas(node.lat, node.lng)
        ctx.beginPath()
        ctx.arc(x, y, 12, 0, Math.PI * 2)
        ctx.strokeStyle = '#e9456050'
        ctx.lineWidth = 3
        ctx.stroke()
      }
    }
  }, [nodes, edges, visitedNodes, currentNode, pathNodes, width, height, scale, offset, algorithm])

  const handleWheel = (e) => {
    e.preventDefault()
    const delta = e.deltaY > 0 ? 0.9 : 1.1
    setScale((s) => Math.max(0.5, Math.min(3, s * delta)))
  }

  return (
    <div className="relative rounded-lg overflow-hidden bg-metro-dark">
      <canvas
        ref={canvasRef}
        style={{ width, height }}
        onWheel={handleWheel}
        className="cursor-move"
      />

      {/* Controls */}
      <div className="absolute bottom-2 right-2 flex gap-1">
        <button
          onClick={() => setScale((s) => Math.min(3, s * 1.2))}
          className="w-6 h-6 bg-metro-darker/80 rounded text-xs hover:bg-metro-accent"
        >
          +
        </button>
        <button
          onClick={() => setScale((s) => Math.max(0.5, s / 1.2))}
          className="w-6 h-6 bg-metro-darker/80 rounded text-xs hover:bg-metro-accent"
        >
          -
        </button>
        <button
          onClick={() => {
            setScale(1)
            setOffset({ x: 0, y: 0 })
          }}
          className="w-6 h-6 bg-metro-darker/80 rounded text-xs hover:bg-metro-accent"
        >
          R
        </button>
      </div>

      {/* Legend */}
      <div className="absolute top-2 left-2 bg-metro-darker/80 rounded px-2 py-1 text-xs space-y-1">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-gray-500" />
          <span className="text-gray-400">Node</span>
        </div>
        <div className="flex items-center gap-2">
          <div
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: ALGORITHM_COLORS[algorithm] }}
          />
          <span className="text-gray-400">Visited</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-green-500" />
          <span className="text-gray-400">Path</span>
        </div>
      </div>
    </div>
  )
}

export default GraphCanvas
