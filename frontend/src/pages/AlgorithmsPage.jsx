import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { GitBranch, Play, Pause, SkipBack, SkipForward, RotateCcw, Brain, MapPin, Target, Network, Zap } from 'lucide-react'
import LoadingSpinner from '../components/ui/LoadingSpinner'
import StepVisualizer from '../components/algorithms/StepVisualizer'
import AlgorithmSteps from '../components/visualizations/AlgorithmSteps'
import TrafficSimulation from '../components/simulations/TrafficSimulation'
import { formatDistance, formatExecutionTime } from '../utils/helpers'
import { ALGORITHM_COLORS } from '../utils/constants'

function AlgorithmsPage() {
  const [algorithms, setAlgorithms] = useState({ classical: [], ai: [] })
  const [selectedAlgo, setSelectedAlgo] = useState(null)
  const [activeTab, setActiveTab] = useState('classical')
  const [loading, setLoading] = useState(true)

  // Execution state — defaults to SW corner (node 7) and NE corner (node 3)
  const [origin, setOrigin] = useState({ lat: 12.9252, lng: 77.6145 })
  const [destination, setDestination] = useState({ lat: 12.9452, lng: 77.6345 })
  const [deliveryPoints, setDeliveryPoints] = useState([])
  const [selectionMode, setSelectionMode] = useState(null)
  const [edgeOverrides, setEdgeOverrides] = useState({})

  const [result, setResult] = useState(null)
  const [steps, setSteps] = useState([])
  const [currentStep, setCurrentStep] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [speed, setSpeed] = useState(600)
  const [executing, setExecuting] = useState(false)
  const [metrics, setMetrics] = useState(null)

  // AI parameters
  const [rlEpisodes, setRlEpisodes] = useState(100)
  const [gnnLayers, setGnnLayers] = useState(3)

  // Knapsack parameters
  const [knapsackBudget, setKnapsackBudget] = useState(500)

  // ── Fetch algorithm list ───────────────────────────────────
  useEffect(() => {
    fetch('/api/algorithms/list')
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data) {
          setAlgorithms(data)
          if (data.classical?.length > 0) setSelectedAlgo(data.classical[0])
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  // ── Step playback ──────────────────────────────────────────
  useEffect(() => {
    if (!isPlaying || steps.length === 0) return
    const interval = setInterval(() => {
      setCurrentStep(prev => {
        if (prev >= steps.length - 1) { setIsPlaying(false); return prev }
        return prev + 1
      })
    }, speed)
    return () => clearInterval(interval)
  }, [isPlaying, steps.length, speed])

  // ── Execute algorithm ──────────────────────────────────────
  const handleRunAlgorithm = async () => {
    if (!selectedAlgo || selectedAlgo.available === false) return

    setExecuting(true)
    setResult(null); setSteps([]); setCurrentStep(0); setMetrics(null); setIsPlaying(false)

    try {
      let endpoint = '/api/routing/find?include_steps=true&use_micro_graph=true'
      let body = { origin, destination, algorithm: selectedAlgo.id, edge_overrides: edgeOverrides }

      if (selectedAlgo.id === 'rl') {
        endpoint = `/api/algorithms/rl?episodes=${rlEpisodes}&include_steps=true&use_micro_graph=true`
        body = { origin, destination }
      } else if (selectedAlgo.id === 'gnn') {
        endpoint = `/api/algorithms/gnn?num_layers=${gnnLayers}&include_steps=true&use_micro_graph=true`
        body = { origin, destination }
      } else if (selectedAlgo.id === 'coloring' || selectedAlgo.id === 'graph_coloring') {
        endpoint = `/api/algorithms/coloring?include_steps=true&max_nodes=10&use_micro_graph=true`
        body = undefined
      } else if (selectedAlgo.id === 'prim' || selectedAlgo.id === 'kruskal' || selectedAlgo.id === 'mst') {
        const algo = selectedAlgo.id === 'mst' ? 'prim' : selectedAlgo.id
        endpoint = `/api/algorithms/mst?algorithm=${algo}&include_steps=true&max_nodes=10&use_micro_graph=true`
        body = undefined
      } else if (selectedAlgo.id === 'knapsack') {
        endpoint = `/api/algorithms/knapsack?include_steps=true&budget=${knapsackBudget}&max_edges=20&use_micro_graph=true`
        body = undefined
      } else if (selectedAlgo.id === 'traffic_control') {
        endpoint = `/api/algorithms/traffic_control?include_steps=true`
        body = undefined
      } else if (['tsp','nearest','2opt','heldkarp'].includes(selectedAlgo.id)) {
        endpoint = `/api/algorithms/tsp?algorithm=2opt&include_steps=true&use_micro_graph=true`
        body = deliveryPoints.length >= 2 ? deliveryPoints : [
          origin,
          { lat: 0.5, lng: 0.2 },
          { lat: 0.5, lng: 0.8 },
          { lat: 0.8, lng: 0.5 },
          destination
        ]
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body || {}),
      })

      if (res.ok) {
        const data = await res.json()
        setResult(data)
        // Prefer rich algorithm_steps (with distances, h_scores) over basic steps
        const s = data.algorithm_steps || data.steps || []
        setSteps(s)
        if (data.metrics) setMetrics(data.metrics)
        // Auto-play step by step
        if (s.length > 0) {
          setCurrentStep(0)
          setIsPlaying(true)
          setSpeed(500) // Slower for visibility
        }
      }
    } catch (error) {
      console.error('Algorithm execution failed:', error)
    } finally {
      setExecuting(false)
    }
  }

  // ── Handlers ───────────────────────────────────────────────
  const handleMapClick = (coord) => {
    if (selectionMode === 'origin') { setOrigin(coord); setSelectionMode(null) }
    else if (selectionMode === 'destination') { setDestination(coord); setSelectionMode(null) }
    else if (selectionMode === 'delivery') { setDeliveryPoints(prev => [...prev, coord]) }
  }

  const handleEdgeClick = (edge) => {
    const key = `${edge.u.id}-${edge.v.id}`
    if (selectionMode === 'congestion') {
      setEdgeOverrides(prev => ({ ...prev, [key]: { status: 'congested', weight: 100 } }))
    } else if (selectionMode === 'block') {
      setEdgeOverrides(prev => ({ ...prev, [key]: { status: 'blocked', weight: 999999 } }))
    } else if (selectionMode === 'clear_edge') {
      setEdgeOverrides(prev => { const n = {...prev}; delete n[key]; delete n[`${edge.v.id}-${edge.u.id}`]; return n })
    }
  }

  const handleTabChange = (tab) => {
    setActiveTab(tab)
    const list = tab === 'classical' ? algorithms.classical : algorithms.ai
    if (list?.length > 0) setSelectedAlgo(list[0])
    setResult(null); setSteps([]); setCurrentStep(0); setSelectionMode(null)
  }

  const isAI = activeTab === 'ai'
  const isTSP = ['tsp','nearest','2opt','heldkarp'].includes(selectedAlgo?.id)

  if (loading) {
    return <div className="h-screen flex items-center justify-center bg-thonik-white"><LoadingSpinner size="lg" /></div>
  }

  // ══════════════════════════════════════════════════════════
  // RENDER
  // ══════════════════════════════════════════════════════════
  return (
    <div className="pt-20 px-6 max-w-screen-2xl mx-auto pb-20 bg-thonik-white text-thonik-black">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <h2 className="text-5xl lg:text-6xl font-display mb-2">SIMULATION ENGINE</h2>
        <div className="w-full h-2 bg-thonik-black mb-4" />
        <p className="text-lg font-bold max-w-3xl mb-8">
          Select an algorithm, set source & destination on the city map, inject congestion, and execute to watch the algorithm find the optimal path in real-time.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <a href="https://patil-archit.github.io/TSP/" target="_blank" rel="noreferrer" 
            className="block text-center font-display text-2xl p-4 border-4 border-thonik-black bg-thonik-white text-thonik-black transition-transform hover:-translate-y-1 hover:-translate-x-1 hover:shadow-[6px_6px_0px_#000]">
            ▶ 3D TSP SIMULATION
          </a>
          <a href="https://patil-archit.github.io/Astar/" target="_blank" rel="noreferrer" 
            className="block text-center font-display text-2xl p-4 border-4 border-thonik-black bg-thonik-accent text-thonik-white transition-transform hover:-translate-y-1 hover:-translate-x-1 hover:shadow-[6px_6px_0px_#000]">
            ▶ 3D A* SIMULATION
          </a>
          <a href="https://patil-archit.github.io/Dijkstras/" target="_blank" rel="noreferrer" 
            className="block text-center font-display text-2xl p-4 border-4 border-thonik-black bg-thonik-black text-thonik-white transition-transform hover:-translate-y-1 hover:-translate-x-1 hover:shadow-[6px_6px_0px_#e94560]">
            ▶ 3D DIJKSTRA'S SIMULATION
          </a>
        </div>
      </motion.div>

      {/* ── Selection Mode Banner ─────────────────────────── */}
      {selectionMode && (
        <div className="mb-4 p-3 bg-thonik-black text-thonik-white text-center font-display text-lg uppercase animate-pulse">
          {selectionMode === 'origin' && '👆 CLICK AN INTERSECTION TO SET SOURCE'}
          {selectionMode === 'destination' && '👆 CLICK AN INTERSECTION TO SET DESTINATION'}
          {selectionMode === 'delivery' && '👆 CLICK INTERSECTIONS TO ADD DELIVERY POINTS'}
          {selectionMode === 'congestion' && '👆 CLICK A ROAD TO ADD CONGESTION'}
          {selectionMode === 'block' && '👆 CLICK A ROAD TO BLOCK IT'}
          {selectionMode === 'clear_edge' && '👆 CLICK A ROAD TO CLEAR IT'}
          <button className="ml-6 px-4 py-1 bg-thonik-white text-thonik-black text-sm" onClick={() => setSelectionMode(null)}>CANCEL</button>
        </div>
      )}

      {/* ── City Map ──────────────────────────────────────── */}
      <div className="brutalist-panel brutalist-shadow border-4 border-thonik-black mb-8 relative" style={{ height: '750px' }}>
        <TrafficSimulation
          steps={steps}
          currentStep={currentStep}
          path={result?.path || result?.result?.path || []}
          algorithm={selectedAlgo?.id}
          onMapClick={handleMapClick}
          onEdgeClick={handleEdgeClick}
          origin={origin}
          destination={destination}
          edgeOverrides={edgeOverrides}
          deliveryPoints={deliveryPoints}
          knapsackBudget={knapsackBudget}
          knapsackItems={result?.result?.all_items || result?.all_items || []}
        />
        
        {/* Floating Playback Controls Overlay */}
        {steps.length > 0 && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-thonik-white border-4 border-thonik-black p-2 flex items-center gap-3 shadow-[4px_4px_0_#000]">
            <button onClick={() => { setCurrentStep(0); setIsPlaying(false) }} className="p-2 border-2 border-thonik-black hover:bg-gray-100 disabled:opacity-50" disabled={currentStep === 0}>
               <RotateCcw className="w-5 h-5 text-thonik-black" />
            </button>
            <button onClick={() => setCurrentStep(Math.max(0, currentStep - 1))} className="p-2 border-2 border-thonik-black hover:bg-gray-100 disabled:opacity-50" disabled={currentStep === 0}>
               <SkipBack className="w-5 h-5 text-thonik-black" />
            </button>
            <button onClick={() => setIsPlaying(!isPlaying)} className="p-2 px-6 bg-thonik-black text-thonik-white border-2 border-thonik-black hover:bg-thonik-accent hover:text-thonik-black transition-colors">
               {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            </button>
            <button onClick={() => setCurrentStep(Math.min(steps.length - 1, currentStep + 1))} className="p-2 border-2 border-thonik-black hover:bg-gray-100 disabled:opacity-50" disabled={currentStep >= steps.length - 1}>
               <SkipForward className="w-5 h-5 text-thonik-black" />
            </button>
          </div>
        )}
      </div>

      {/* ── Metrics Row ───────────────────────────────────── */}
      {result && (
        <div className="brutalist-panel brutalist-shadow p-4 grid grid-cols-2 lg:grid-cols-4 gap-4 text-center bg-thonik-black text-thonik-white mb-8 border-4 border-thonik-black">
          <div className="p-3 border-2 border-thonik-white/20">
            <p className="text-xs font-display uppercase opacity-70">Algorithm</p>
            <p className="font-display text-xl">{result.algorithm?.toUpperCase() || selectedAlgo?.name}</p>
          </div>
          <div className="p-3 border-2 border-thonik-white/20">
            <p className="text-xs font-display uppercase opacity-70">Execution Time</p>
            <p className="font-display text-xl">{formatExecutionTime(result.execution_time_ms || result.duration_ms)}</p>
          </div>
          <div className="p-3 border-2 border-thonik-white/20">
            <p className="text-xs font-display uppercase opacity-70">Path Length</p>
            <p className="font-display text-xl">{result.result?.path_length || result.result?.path?.length || result.path?.length || '–'}</p>
          </div>
          <div className="p-3 border-2 border-thonik-white/20">
            <p className="text-xs font-display uppercase opacity-70">Steps</p>
            <p className="font-display text-xl">{steps.length || '–'}</p>
          </div>
        </div>
      )}

      {/* ── Controls Grid ─────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Panel 1: Algorithms */}
        <div className="space-y-6">
          <div className="brutalist-panel p-6 brutalist-shadow">
            <h3 className="text-3xl font-display mb-4">ALGORITHMS</h3>
            <div className="flex gap-2 mb-4">
              <button onClick={() => handleTabChange('classical')}
                className={`flex-1 py-3 px-4 text-lg font-display uppercase border-4 transition-colors flex items-center justify-center gap-2 ${activeTab === 'classical' ? 'bg-thonik-black text-thonik-white' : 'hover:bg-gray-100'}`}>
                <GitBranch className="w-5 h-5" /> Classical
              </button>
              <button onClick={() => handleTabChange('ai')}
                className={`flex-1 py-3 px-4 text-lg font-display uppercase border-4 transition-colors flex items-center justify-center gap-2 ${activeTab === 'ai' ? 'bg-thonik-accent text-thonik-black' : 'hover:bg-gray-100'}`}>
                <Brain className="w-5 h-5" /> AI
              </button>
            </div>
            <div className="space-y-2 max-h-[300px] overflow-y-auto">
              {(activeTab === 'classical' ? algorithms.classical : algorithms.ai)?.map(algo => (
                <button key={algo.id} onClick={() => setSelectedAlgo(algo)}
                  className={`w-full p-3 text-left border-4 transition-colors ${selectedAlgo?.id === algo.id ? 'bg-thonik-black text-thonik-white' : 'hover:bg-gray-100'} ${algo.available === false ? 'opacity-40 line-through' : ''}`}>
                  <span className="font-display text-lg uppercase">{algo.name}</span>
                  {algo.description && <p className="text-xs mt-1 opacity-70">{algo.description}</p>}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Panel 2: Controls & Environment */}
        <div className="space-y-6">
          <div className="brutalist-panel p-6 brutalist-shadow">
            <h3 className="text-3xl font-display mb-4">CONTROLS</h3>

            {isTSP ? (
              <div className="space-y-3 mb-6">
                <p className="text-sm font-bold">DELIVERY POINTS: {deliveryPoints.length}</p>
                <button className={`btn w-full ${selectionMode === 'delivery' ? 'bg-thonik-accent text-thonik-black' : ''}`}
                  onClick={() => setSelectionMode(selectionMode === 'delivery' ? null : 'delivery')}>
                  {selectionMode === 'delivery' ? '👆 CLICK MAP…' : '+ ADD DELIVERY POINT'}
                </button>
                <button className="btn w-full bg-gray-200" onClick={() => setDeliveryPoints([])}>CLEAR</button>
              </div>
            ) : selectedAlgo?.id === 'knapsack' ? (
              <div className="space-y-3 mb-6">
                <p className="text-sm font-bold">RESOURCE BUDGET: {knapsackBudget} units</p>
                <input 
                  type="range" min="50" max="2000" step="50" 
                  value={knapsackBudget} onChange={(e) => setKnapsackBudget(parseInt(e.target.value))}
                  className="w-full accent-thonik-accent"
                />
                <p className="text-xs opacity-60">Determines how much road length can be repaired/covered.</p>
              </div>
            ) : ['coloring','graph_coloring','kruskal','prim','mst'].includes(selectedAlgo?.id) ? (
              <div className="mb-6 p-4 bg-thonik-black text-thonik-white text-center font-display text-sm uppercase">
                Operates on full map
              </div>
            ) : (
              <div className="space-y-3 mb-6">
                <div className="flex gap-2">
                  <button className={`btn flex-1 ${selectionMode === 'origin' ? 'bg-thonik-black text-thonik-white' : ''}`}
                    onClick={() => setSelectionMode(selectionMode === 'origin' ? null : 'origin')}>
                    <MapPin className="w-4 h-4 inline mr-1" /> {selectionMode === 'origin' ? 'CLICK MAP…' : 'SET SOURCE'}
                  </button>
                  <button className={`btn flex-1 ${selectionMode === 'destination' ? 'bg-thonik-accent text-thonik-white' : ''}`}
                    onClick={() => setSelectionMode(selectionMode === 'destination' ? null : 'destination')}>
                    <Target className="w-4 h-4 inline mr-1" /> {selectionMode === 'destination' ? 'CLICK MAP…' : 'SET DEST'}
                  </button>
                </div>
              </div>
            )}

            <h3 className="text-2xl font-display mb-3 uppercase border-t-4 border-thonik-black pt-4">ENVIRONMENT</h3>
            <div className="space-y-2 mb-6">
              <button className={`btn w-full text-sm ${selectionMode === 'congestion' ? 'bg-thonik-accent text-thonik-white' : ''}`}
                onClick={() => setSelectionMode(selectionMode === 'congestion' ? null : 'congestion')}>
                🚗 {selectionMode === 'congestion' ? 'CLICK A ROAD…' : 'INJECT CONGESTION'}
              </button>
              <button className={`btn w-full text-sm ${selectionMode === 'block' ? 'bg-thonik-accent text-thonik-white' : ''}`}
                onClick={() => setSelectionMode(selectionMode === 'block' ? null : 'block')}>
                🚧 {selectionMode === 'block' ? 'CLICK A ROAD…' : 'BLOCK ROAD'}
              </button>
              <button className={`btn w-full text-sm ${selectionMode === 'clear_edge' ? 'bg-thonik-black text-thonik-white' : 'bg-gray-200'}`}
                onClick={() => setSelectionMode(selectionMode === 'clear_edge' ? null : 'clear_edge')}>
                {selectionMode === 'clear_edge' ? 'CLICK TO CLEAR…' : 'CLEAR ROAD'}
              </button>
              {Object.keys(edgeOverrides).length > 0 && (
                <button className="btn w-full text-xs bg-gray-200" onClick={() => setEdgeOverrides({})}>
                  RESET ALL ({Object.keys(edgeOverrides).length} modified)
                </button>
              )}
            </div>

            <button onClick={handleRunAlgorithm}
              disabled={executing || !selectedAlgo || selectedAlgo.available === false}
              className="btn btn-primary w-full brutalist-shadow-hover text-xl py-4">
              {executing ? <span className="animate-pulse">EXECUTING…</span> : <>▶ EXECUTE {selectedAlgo?.name?.toUpperCase()}</>}
            </button>
          </div>
        </div>

        {/* Panel 3: Telemetry */}
        <div className="space-y-6">
          <div className="brutalist-panel p-6 brutalist-shadow">
            <h3 className="text-3xl font-display mb-4">TELEMETRY</h3>
            {steps.length > 0 ? (
              <StepVisualizer
                steps={steps} currentStep={currentStep} algorithm={selectedAlgo?.id}
                onStepChange={setCurrentStep} isPlaying={isPlaying}
                onPlayPause={() => setIsPlaying(!isPlaying)} onReset={() => { setCurrentStep(0); setIsPlaying(false) }}
                speed={speed} onSpeedChange={setSpeed}
              />
            ) : (
              <div className="text-center p-8 border-4 border-thonik-black bg-gray-100">
                <p className="text-xl font-display uppercase">Awaiting Execution</p>
                <p className="text-sm mt-2 opacity-60">Select an algorithm and click Execute</p>
              </div>
            )}
          </div>

          {steps.length > 0 && (
            <div className="brutalist-panel p-6 brutalist-shadow">
              <h3 className="text-3xl font-display mb-4">ALGORITHM STACK</h3>
              <AlgorithmSteps steps={steps} currentStep={currentStep} path={result?.path || []} algorithm={selectedAlgo?.id} />
            </div>
          )}

          {isAI && selectedAlgo && (
            <div className="brutalist-panel p-6 brutalist-shadow">
              <h3 className="text-3xl font-display mb-4">HYPERPARAMETERS</h3>
              {selectedAlgo.id === 'rl' && (
                <div>
                  <label className="label">TRAINING EPISODES</label>
                  <input type="range" min="10" max="500" value={rlEpisodes}
                    onChange={e => setRlEpisodes(parseInt(e.target.value))} className="w-full accent-thonik-black" />
                  <p className="text-xl font-display text-right mt-1">{rlEpisodes}</p>
                </div>
              )}
              {selectedAlgo.id === 'gnn' && (
                <div>
                  <label className="label">GNN LAYERS</label>
                  <input type="range" min="1" max="5" value={gnnLayers}
                    onChange={e => setGnnLayers(parseInt(e.target.value))} className="w-full accent-thonik-black" />
                  <p className="text-xl font-display text-right mt-1">{gnnLayers}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default AlgorithmsPage
