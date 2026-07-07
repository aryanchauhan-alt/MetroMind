import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Play, RotateCcw, MapPin, Target, Truck, GitBranch } from 'lucide-react'
import LoadingSpinner from '../components/ui/LoadingSpinner'
import MapView from '../components/map/MapView'
import { formatDistance, formatExecutionTime } from '../utils/helpers'

function RoutingPage() {
  const [mode, setMode] = useState('pathfinding') // 'pathfinding' or 'tsp'
  
  // Pathfinding state
  const [origin, setOrigin] = useState({ lat: 12.9352, lng: 77.6245 })
  const [destination, setDestination] = useState({ lat: 12.9420, lng: 77.6280 })
  const [algorithm, setAlgorithm] = useState('astar')
  
  // TSP state
  const [deliveryPoints, setDeliveryPoints] = useState([])
  const [tspAlgorithm, setTspAlgorithm] = useState('2opt')

  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [selectionMode, setSelectionMode] = useState(null)

  // Animation State
  const [steps, setSteps] = useState([])
  const [currentStep, setCurrentStep] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)

  // Playback Loop
  useEffect(() => {
    if (!isPlaying || steps.length === 0) return
    
    // For pathfinding (large graphs), skip some steps to animate faster
    const stepIncrement = mode === 'pathfinding' && steps.length > 500 ? Math.ceil(steps.length / 100) : 1
    
    const interval = setInterval(() => {
      setCurrentStep(prev => {
        if (prev >= steps.length - 1) {
          setIsPlaying(false)
          return prev
        }
        return Math.min(prev + stepIncrement, steps.length - 1)
      })
    }, 50)
    
    return () => clearInterval(interval)
  }, [isPlaying, steps.length, mode])

  const handleFindRoute = async () => {
    setLoading(true)
    setResult(null)
    setSteps([])
    setCurrentStep(0)
    setIsPlaying(false)
    
    try {
      let res;
      if (mode === 'pathfinding') {
        res = await fetch('/api/routing/find?include_steps=true', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ origin, destination, algorithm }),
        })
      } else {
        if (deliveryPoints.length < 2) {
          alert('Please select at least 2 delivery points on the map.')
          setLoading(false)
          return
        }
        res = await fetch(`/api/algorithms/tsp?algorithm=${tspAlgorithm}&include_steps=true`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(deliveryPoints),
        })
      }

      if (res.ok) {
        const data = await res.json()
        setResult(mode === 'pathfinding' ? data : {
           algorithm: data.algorithm || tspAlgorithm,
           distance: data.result?.total_distance || 0,
           duration_ms: data.execution_time_ms || 0,
           path: data.result?.path || [],
           coordinates: data.result?.coordinates || []
        })
        
        const algoSteps = data.steps || data.algorithm_steps || []
        setSteps(algoSteps)
        if (algoSteps.length > 0) {
          setIsPlaying(true)
        }
      }
    } catch (error) {
      console.error('Routing failed:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    setResult(null)
    setSteps([])
    setIsPlaying(false)
    if (mode === 'pathfinding') {
      setOrigin({ lat: 12.9352, lng: 77.6245 })
      setDestination({ lat: 12.9420, lng: 77.6280 })
    } else {
      setDeliveryPoints([])
    }
  }

  const handleMapClick = (coord) => {
    if (selectionMode === 'origin') {
      setOrigin(coord)
      setSelectionMode(null)
      setResult(null)
    } else if (selectionMode === 'destination') {
      setDestination(coord)
      setSelectionMode(null)
      setResult(null)
    } else if (selectionMode === 'delivery') {
      setDeliveryPoints([...deliveryPoints, coord])
      setResult(null)
    }
  }

  // Derive MapView props from animation state
  const visitedNodes = mode === 'pathfinding' && steps.length > 0
    ? steps.slice(0, currentStep).filter(s => s.current_lat !== undefined || s.lat !== undefined).map(s => ({ lat: s.current_lat ?? s.lat, lng: s.current_lng ?? s.lng }))
    : [];
    
  const currentStepData = steps[currentStep] || {}
  const currentNode = mode === 'pathfinding' && (currentStepData.current_lat !== undefined || currentStepData.lat !== undefined) 
    ? { lat: currentStepData.current_lat ?? currentStepData.lat, lng: currentStepData.current_lng ?? currentStepData.lng } 
    : null;

  // We only show the full route path when the animation completes
  const activeRoute = (isPlaying && mode === 'pathfinding') ? null : result;

  return (
    <div className="pt-12 px-6 max-w-screen-2xl mx-auto space-y-6 pb-20 bg-thonik-white text-thonik-black">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h2 className="text-6xl font-display mb-2">ROUTING PROTOCOL</h2>
        <div className="w-full h-2 bg-thonik-black mb-8" />
      </motion.div>

      {/* Mode Toggle */}
      <div className="flex gap-4 mb-4">
        <button 
          onClick={() => { setMode('pathfinding'); setSelectionMode(null); setResult(null); setSteps([]); setIsPlaying(false); }}
          className={`px-6 py-3 font-display text-xl uppercase border-4 transition-colors flex items-center gap-2 ${mode === 'pathfinding' ? 'bg-thonik-black text-thonik-white' : 'hover:bg-gray-200'}`}
        >
          <GitBranch className="w-5 h-5" /> Point-to-Point
        </button>
        <button 
          onClick={() => { setMode('tsp'); setSelectionMode(null); setResult(null); setSteps([]); setIsPlaying(false); }}
          className={`px-6 py-3 font-display text-xl uppercase border-4 transition-colors flex items-center gap-2 ${mode === 'tsp' ? 'bg-thonik-accent text-thonik-black' : 'hover:bg-gray-200'}`}
        >
          <Truck className="w-5 h-5" /> Multi-Delivery (TSP)
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 flex-1 min-h-0">
        <div className="brutalist-panel p-6 brutalist-shadow lg:col-span-1 overflow-auto flex flex-col gap-6">
          <div>
            <h3 className="text-3xl font-display mb-6">CONFIGURATION</h3>
            
            <div className="space-y-6">
              {mode === 'pathfinding' ? (
                <>
                  <div>
                    <label className="label">ORIGIN</label>
                    <button
                      className={`btn w-full flex items-center justify-center gap-2 ${selectionMode === 'origin' ? 'bg-thonik-black text-thonik-white' : ''}`}
                      onClick={() => setSelectionMode(selectionMode === 'origin' ? null : 'origin')}
                    >
                      <MapPin className="w-4 h-4" />
                      {selectionMode === 'origin' ? 'CLICK MAP TO SET...' : 'PICK ORIGIN ON MAP'}
                    </button>
                  </div>

                  <div>
                    <label className="label">DESTINATION</label>
                    <button
                      className={`btn w-full flex items-center justify-center gap-2 ${selectionMode === 'destination' ? 'bg-thonik-accent text-thonik-white border-thonik-accent' : ''}`}
                      onClick={() => setSelectionMode(selectionMode === 'destination' ? null : 'destination')}
                    >
                      <Target className="w-4 h-4" />
                      {selectionMode === 'destination' ? 'CLICK MAP TO SET...' : 'PICK DESTINATION ON MAP'}
                    </button>
                  </div>

                  <div>
                    <label className="label">ALGORITHM</label>
                    <select
                      value={algorithm}
                      onChange={(e) => setAlgorithm(e.target.value)}
                      className="input font-display text-xl uppercase cursor-pointer"
                    >
                      <option value="dijkstra">Dijkstra's Algorithm</option>
                      <option value="astar">A* Search</option>
                    </select>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="label">DELIVERY POINTS: {deliveryPoints.length}</label>
                    <button
                      className={`btn w-full mb-2 flex items-center justify-center gap-2 ${selectionMode === 'delivery' ? 'bg-thonik-accent text-thonik-white' : ''}`}
                      onClick={() => setSelectionMode(selectionMode === 'delivery' ? null : 'delivery')}
                    >
                      <MapPin className="w-4 h-4" />
                      {selectionMode === 'delivery' ? 'CLICK MAP TO ADD...' : '+ ADD DELIVERY POINT'}
                    </button>
                    <button className="btn w-full bg-gray-200" onClick={() => setDeliveryPoints([])}>
                      CLEAR ALL POINTS
                    </button>
                  </div>

                  <div>
                    <label className="label">TSP ALGORITHM</label>
                    <select
                      value={tspAlgorithm}
                      onChange={(e) => setTspAlgorithm(e.target.value)}
                      className="input font-display text-xl uppercase cursor-pointer"
                    >
                      <option value="2opt">2-Opt Optimization</option>
                      <option value="nearest">Nearest Neighbor</option>
                      <option value="branch_and_bound">Branch & Bound (Optimal)</option>
                    </select>
                  </div>
                </>
              )}

              <div className="flex gap-4 pt-4">
                <button
                  onClick={handleFindRoute}
                  disabled={loading}
                  className="btn btn-primary flex-1 brutalist-shadow-hover"
                >
                  {loading ? <LoadingSpinner size="sm" /> : <>TRACE ROUTE <Play className="inline w-4 h-4 ml-1"/></>}
                </button>
                <button
                  onClick={handleReset}
                  className="btn px-4 hover:bg-gray-200"
                  title="Reset"
                >
                  <RotateCcw className="w-6 h-6" />
                </button>
              </div>
            </div>
          </div>

          {/* Animation Progress */}
          {steps.length > 0 && (
            <div className="border-t-4 border-thonik-black pt-4">
              <h4 className="text-xl font-display mb-2">LIVE TRACE</h4>
              <div className="flex justify-between text-sm font-bold mb-1">
                <span>PROGRESS</span>
                <span>{Math.round((currentStep / (steps.length - 1)) * 100)}%</span>
              </div>
              <div className="w-full h-4 bg-gray-200 border-2 border-thonik-black overflow-hidden mb-2">
                <div 
                  className="h-full bg-thonik-accent" 
                  style={{ width: `${(currentStep / (steps.length - 1)) * 100}%` }}
                />
              </div>
              <p className="text-xs font-bold text-gray-500 uppercase">
                Nodes Explored: {currentStep} / {steps.length}
              </p>
            </div>
          )}

          {/* Result Output */}
          {result && !isPlaying && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-auto border-t-8 border-thonik-black pt-6"
            >
              <h4 className="text-3xl font-display mb-4">OUTPUT</h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 border-4 border-thonik-black bg-thonik-accent text-thonik-white text-center">
                  <p className="text-sm font-bold uppercase mb-1">ALGORITHM</p>
                  <p className="font-display text-xl leading-none">
                    {result.algorithm.replace('tsp_', '').toUpperCase()}
                  </p>
                </div>
                <div className="p-4 border-4 border-thonik-black bg-gray-100 text-center">
                  <p className="text-sm font-bold uppercase mb-1">DISTANCE</p>
                  <p className="font-display text-2xl">{formatDistance(result.distance)}</p>
                </div>
                <div className="p-4 border-4 border-thonik-black bg-gray-100 text-center">
                  <p className="text-sm font-bold uppercase mb-1">NODES</p>
                  <p className="font-display text-2xl">{result.path?.length || 0}</p>
                </div>
                <div className="p-4 border-4 border-thonik-black bg-gray-100 text-center">
                  <p className="text-sm font-bold uppercase mb-1">TIME</p>
                  <p className="font-display text-2xl">{formatExecutionTime(result.duration_ms)}</p>
                </div>
              </div>
            </motion.div>
          )}
        </div>

        <div className="brutalist-panel p-2 lg:col-span-3 flex flex-col relative brutalist-shadow h-[800px]">
          <div className="w-full h-full border-4 border-thonik-black relative z-0">
            <MapView 
              origin={mode === 'pathfinding' ? origin : null}
              destination={mode === 'pathfinding' ? destination : null}
              deliveryPoints={deliveryPoints}
              route={activeRoute}
              onMapClick={handleMapClick}
              currentNode={currentNode}
              visitedNodes={visitedNodes}
              onOriginSet={setOrigin}
              onDestinationSet={setDestination}
              isSelectingOrigin={selectionMode === 'origin'}
              isSelectingDestination={selectionMode === 'destination'}
              onRouteFetched={(data) => {
                if (result && result.distance !== data.distance) {
                  setResult(prev => ({ ...prev, distance: data.distance }))
                }
              }}
            />
          </div>
          
          {selectionMode && (
            <div className="absolute top-6 left-1/2 transform -translate-x-1/2 z-[1000] pointer-events-none">
              <div className="bg-thonik-black text-thonik-white px-6 py-3 border-4 border-thonik-black shadow-[8px_8px_0px_rgba(233,69,96,1)] animate-bounce">
                <p className="text-xl font-display uppercase tracking-wider">
                  {selectionMode === 'origin' && '👆 CLICK MAP TO SET ORIGIN'}
                  {selectionMode === 'destination' && '👆 CLICK MAP TO SET DESTINATION'}
                  {selectionMode === 'delivery' && '👆 CLICK MAP TO ADD DELIVERY POINT'}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default RoutingPage
