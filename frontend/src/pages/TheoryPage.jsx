import { useState, useEffect, useMemo, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Play, Pause, SkipForward, SkipBack, RotateCcw, Upload, Edit3, BookOpen, ChevronDown } from 'lucide-react'
import { theoryData } from '../data/theoryData'
import GraphEditor from '../components/theory/GraphEditor'
import { SOLVERS } from '../components/theory/solvers'

const ALGO_KEYS = Object.keys(theoryData)

export default function TheoryPage() {
  // ── State ──────────────────────────────────────────────
  const [activeAlgoId, setActiveAlgoId] = useState(ALGO_KEYS[0])
  const algo = theoryData[activeAlgoId]
  const solver = SOLVERS[activeAlgoId]

  // Graph state
  const [nodes, setNodes] = useState([])
  const [edges, setEdges] = useState([])

  // Algorithm config
  const [sourceId, setSourceId] = useState(null)
  const [destId, setDestId] = useState(null)
  const [capacity, setCapacity] = useState(5)

  // Input mode
  const [inputMode, setInputMode] = useState('example') // 'edit' | 'input' | 'example'
  const [selectedExample, setSelectedExample] = useState('')
  const [inputText, setInputText] = useState('')
  const [exampleDropdownOpen, setExampleDropdownOpen] = useState(false)

  // Interaction mode
  const [interactionMode, setInteractionMode] = useState('edit') // 'edit' | 'setSource' | 'setDest'

  // Approach (for algos with multiple approaches like TSP)
  const [selectedApproach, setSelectedApproach] = useState(null)

  // Simulation state
  const [steps, setSteps] = useState([])
  const [currentStep, setCurrentStep] = useState(-1)
  const [isPlaying, setIsPlaying] = useState(false)
  const [speed, setSpeed] = useState(600)
  const [hasRun, setHasRun] = useState(false)

  // ── Load first example on algo change ──────────────────
  useEffect(() => {
    const exNames = Object.keys(algo.exampleGraphs || {})
    if (exNames.length > 0) {
      loadExample(exNames[0])
    }
    setSteps([]); setCurrentStep(-1); setIsPlaying(false); setHasRun(false)
    setInteractionMode('edit')
    // Reset approach to first if available
    const approaches = solver?.approaches
    if (approaches) setSelectedApproach(Object.keys(approaches)[0])
    else setSelectedApproach(null)
  }, [activeAlgoId])

  const loadExample = useCallback((name) => {
    const ex = algo.exampleGraphs?.[name]
    if (!ex) return
    setNodes(ex.nodes.map(n => ({ ...n })))
    setEdges(ex.edges.map(e => ({ ...e })))
    setSourceId(ex.defaultSource || ex.nodes[0]?.id || null)
    setDestId(ex.defaultDest || null)
    if (ex.capacity) setCapacity(ex.capacity)
    setSelectedExample(name)
    setSteps([]); setCurrentStep(-1); setIsPlaying(false); setHasRun(false)
  }, [algo])

  // ── Parse input text ──────────────────────────────────
  const parseInput = useCallback(() => {
    try {
      const lines = inputText.trim().split('\n').filter(l => l.trim())
      const newNodes = [], newEdges = [], nodeSet = new Set()

      for (const line of lines) {
        const parts = line.trim().split(/[\s,]+/)
        if (parts.length >= 2) {
          const [src, tgt, w] = parts
          if (!nodeSet.has(src)) { nodeSet.add(src); newNodes.push({ id: src, x: 100 + Math.random() * 700, y: 80 + Math.random() * 340 }) }
          if (!nodeSet.has(tgt)) { nodeSet.add(tgt); newNodes.push({ id: tgt, x: 100 + Math.random() * 700, y: 80 + Math.random() * 340 }) }
          newEdges.push({ source: src, target: tgt, weight: w || '1' })
        }
      }

      if (newNodes.length > 0) {
        setNodes(newNodes); setEdges(newEdges)
        setSourceId(newNodes[0]?.id || null); setDestId(null)
        setSteps([]); setCurrentStep(-1); setHasRun(false)
      }
    } catch (e) {
      console.error('Parse error:', e)
    }
  }, [inputText])

  // ── Run algorithm ─────────────────────────────────────
  const handleRun = useCallback(() => {
    if (!solver || nodes.length === 0) return
    const config = { source: sourceId, dest: destId, capacity }
    // Use the selected approach if available, otherwise default solver
    const fn = (solver.approaches && selectedApproach)
      ? solver.approaches[selectedApproach]?.fn
      : solver.fn
    if (!fn) return
    const result = fn(nodes, edges, config)
    setSteps(result)
    setCurrentStep(0)
    setIsPlaying(true)
    setHasRun(true)
  }, [solver, nodes, edges, sourceId, destId, capacity, selectedApproach])

  // ── Playback ──────────────────────────────────────────
  useEffect(() => {
    if (!isPlaying || steps.length === 0) return
    const iv = setInterval(() => {
      setCurrentStep(prev => {
        if (prev >= steps.length - 1) { setIsPlaying(false); return prev }
        return prev + 1
      })
    }, speed)
    return () => clearInterval(iv)
  }, [isPlaying, steps.length, speed])

  const handleNodeClick = useCallback((nodeId) => {
    if (interactionMode === 'setSource') { setSourceId(nodeId); setInteractionMode('edit') }
    else if (interactionMode === 'setDest') { setDestId(nodeId); setInteractionMode('edit') }
  }, [interactionMode])

  const stepData = currentStep >= 0 && currentStep < steps.length ? steps[currentStep] : null

  // ── Floyd-Warshall matrix display ─────────────────────
  const matrixDisplay = useMemo(() => {
    if (activeAlgoId !== 'floydwarshall' || !stepData?.matrix) return null
    const ids = nodes.map(n => n.id)
    return stepData.matrix.map((row, i) => ({
      id: ids[i],
      values: row.map((v, j) => ({
        to: ids[j],
        dist: v === Infinity ? '∞' : v,
        updated: stepData.updates?.some(u => u.includes(`d[${ids[i]}][${ids[j]}]`)),
      })),
    }))
  }, [activeAlgoId, stepData, nodes])

  // ── Knapsack DP row display ───────────────────────────
  const dpDisplay = useMemo(() => {
    if (activeAlgoId !== 'knapsack' || !stepData?.dpRow) return null
    return stepData.dpRow
  }, [activeAlgoId, stepData])

  // ── BnB Matrix and Tree display ───────────────────────
  const bnbMatrixDisplay = useMemo(() => {
    if (activeAlgoId !== 'tsp' || !stepData?.bnbMatrix) return null
    const ids = stepData.bnbMatrix.ids
    return stepData.bnbMatrix.matrix.map((row, i) => ({
      id: ids[i],
      values: row.map((v, j) => ({
        to: ids[j],
        dist: v === Infinity ? '∞' : v,
      })),
    }))
  }, [activeAlgoId, stepData])
  
  const bnbTreeDisplay = useMemo(() => {
    if (activeAlgoId !== 'tsp' || !stepData?.bnbTree) return null
    return stepData.bnbTree
  }, [activeAlgoId, stepData])

  // ══════════════════════════════════════════════════════
  // RENDER
  // ══════════════════════════════════════════════════════
  return (
    <div className="pt-12 px-6 max-w-screen-2xl mx-auto space-y-6 pb-20 bg-thonik-white text-thonik-black">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <h2 className="text-6xl font-display uppercase mb-2">ALGORITHM THEORY</h2>
        <div className="w-full h-2 bg-thonik-black mb-6" />
      </motion.div>

      <div className="flex flex-col lg:flex-row gap-6">

        {/* ── Sidebar ─────────────────────────────────── */}
        <div className="w-full lg:w-1/5 space-y-2 max-h-[850px] overflow-y-auto brutalist-panel p-4 brutalist-shadow">
          {ALGO_KEYS.map(key => {
            const a = theoryData[key]
            const active = activeAlgoId === key
            return (
              <button
                key={key} onClick={() => setActiveAlgoId(key)}
                className={`w-full text-left p-3 border-4 transition-all font-display text-lg uppercase
                  ${active ? 'bg-thonik-black text-thonik-white border-thonik-black' : 'bg-thonik-white text-thonik-black border-thonik-black hover:bg-thonik-accent'}`}
              >
                {a.name.split('—')[0].split('(')[0].trim()}
              </button>
            )
          })}
        </div>

        {/* ── Main Content ────────────────────────────── */}
        <div className="w-full lg:w-4/5 flex flex-col gap-5">

          {/* Info bar */}
          <div className="brutalist-panel p-5 brutalist-shadow">
            <h3 className="text-3xl font-display mb-2 uppercase">{algo.name}</h3>
            <p className="font-sans font-bold text-base leading-relaxed mb-3">{algo.concept}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="border-4 border-thonik-black p-3 bg-gray-100">
                <p className="text-xs font-display uppercase mb-1 text-gray-500">Real World Application</p>
                <p className="font-bold text-sm">{algo.useCase}</p>
              </div>
              <div className="border-4 border-thonik-black p-3 bg-thonik-accent text-thonik-black">
                <p className="text-xs font-display uppercase mb-1">Time Complexity</p>
                <p className="font-display text-2xl">{algo.complexity}</p>
              </div>
            </div>
          </div>

          {/* ── Approach Selector (for TSP etc.) ────────── */}
          {solver?.approaches && (
            <div className="brutalist-panel p-4 brutalist-shadow bg-gray-50">
              <p className="text-xs font-display uppercase mb-2 text-gray-500">SELECT APPROACH</p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(solver.approaches).map(([name, info]) => (
                  <button key={name}
                    onClick={() => { setSelectedApproach(name); setSteps([]); setCurrentStep(-1); setHasRun(false) }}
                    className={`px-4 py-2 border-4 font-display text-sm uppercase transition-all
                      ${selectedApproach === name
                        ? 'bg-thonik-black text-thonik-white border-thonik-black'
                        : 'border-thonik-black hover:bg-thonik-accent'}`}>
                    {name}
                    <span className="ml-2 text-xs opacity-60">{info.complexity}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ── Input Mode Tabs + Controls ─────────────── */}
          <div className="brutalist-panel p-4 brutalist-shadow">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              {/* Mode tabs */}
              <button onClick={() => setInputMode('edit')}
                className={`px-4 py-2 border-4 border-thonik-black font-display text-sm uppercase flex items-center gap-1.5 transition-colors
                  ${inputMode === 'edit' ? 'bg-thonik-black text-thonik-white' : 'hover:bg-gray-100'}`}>
                <Edit3 className="w-4 h-4" /> Edit Graph
              </button>
              <button onClick={() => setInputMode('input')}
                className={`px-4 py-2 border-4 border-thonik-black font-display text-sm uppercase flex items-center gap-1.5 transition-colors
                  ${inputMode === 'input' ? 'bg-thonik-black text-thonik-white' : 'hover:bg-gray-100'}`}>
                <Upload className="w-4 h-4" /> Input Graph
              </button>

              {/* Example dropdown */}
              <div className="relative">
                <button onClick={() => setExampleDropdownOpen(!exampleDropdownOpen)}
                  className={`px-4 py-2 border-4 border-thonik-black font-display text-sm uppercase flex items-center gap-1.5 transition-colors
                    ${inputMode === 'example' ? 'bg-thonik-black text-thonik-white' : 'hover:bg-gray-100'}`}>
                  <BookOpen className="w-4 h-4" /> Example Graphs <ChevronDown className="w-3 h-3" />
                </button>
                {exampleDropdownOpen && (
                  <div className="absolute z-50 top-full left-0 mt-1 bg-white border-4 border-thonik-black shadow-lg min-w-[180px]">
                    {Object.keys(algo.exampleGraphs || {}).map(name => (
                      <button key={name} onClick={() => { loadExample(name); setInputMode('example'); setExampleDropdownOpen(false) }}
                        className={`block w-full text-left px-4 py-2 font-display text-sm uppercase hover:bg-thonik-accent border-b border-gray-200
                          ${selectedExample === name ? 'bg-thonik-black text-thonik-white' : ''}`}>
                        {name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex-1" />

              {/* Source / Dest buttons */}
              {solver?.needsSource && (
                <button onClick={() => setInteractionMode(interactionMode === 'setSource' ? 'edit' : 'setSource')}
                  className={`px-3 py-2 border-4 font-display text-xs uppercase
                    ${interactionMode === 'setSource' ? 'bg-green-500 text-white border-green-600 animate-pulse' : 'border-thonik-black hover:bg-green-50'}`}>
                  🟢 {sourceId ? `SRC: ${sourceId}` : 'Set Source'}
                </button>
              )}
              {solver?.needsDest && (
                <button onClick={() => setInteractionMode(interactionMode === 'setDest' ? 'edit' : 'setDest')}
                  className={`px-3 py-2 border-4 font-display text-xs uppercase
                    ${interactionMode === 'setDest' ? 'bg-red-500 text-white border-red-600 animate-pulse' : 'border-thonik-black hover:bg-red-50'}`}>
                  🔴 {destId ? `DST: ${destId}` : 'Set Dest'}
                </button>
              )}
              {solver?.needsCapacity && (
                <div className="flex items-center gap-2 px-3 py-1 border-4 border-thonik-black">
                  <span className="font-display text-xs uppercase">Cap:</span>
                  <input type="number" value={capacity} onChange={e => setCapacity(parseInt(e.target.value) || 1)}
                    className="w-14 text-center font-mono text-sm border-2 border-gray-300 px-1" />
                </div>
              )}
            </div>

            {/* Input Text area */}
            {inputMode === 'input' && (
              <div className="mb-3">
                <textarea
                  value={inputText}
                  onChange={e => setInputText(e.target.value)}
                  placeholder="Enter edges: source target weight (one per line)&#10;Example:&#10;A B 4&#10;A C 2&#10;B C 1"
                  className="w-full h-28 p-3 border-4 border-thonik-black font-mono text-sm resize-none"
                />
                <button onClick={parseInput}
                  className="mt-2 px-4 py-2 bg-thonik-black text-thonik-white font-display text-sm uppercase border-4 border-thonik-black hover:bg-thonik-accent hover:text-thonik-black transition-colors">
                  PARSE & LOAD
                </button>
              </div>
            )}

            {/* Interaction mode banner */}
            {interactionMode !== 'edit' && (
              <div className="mb-2 p-2 bg-thonik-black text-thonik-white text-center font-display text-sm uppercase animate-pulse">
                {interactionMode === 'setSource' && '👆 Click a node to set as SOURCE'}
                {interactionMode === 'setDest' && '👆 Click a node to set as DESTINATION'}
                <button className="ml-4 px-3 py-1 bg-thonik-white text-thonik-black text-xs" onClick={() => setInteractionMode('edit')}>CANCEL</button>
              </div>
            )}
          </div>

          {/* ── Graph Canvas ──────────────────────────── */}
          <div className="brutalist-panel brutalist-shadow">
            <GraphEditor
              nodes={nodes} edges={edges}
              onNodesChange={setNodes} onEdgesChange={setEdges}
              stepData={stepData} algorithm={activeAlgoId}
              sourceId={sourceId} destId={destId}
              onNodeClick={handleNodeClick}
              mode={interactionMode}
            />
          </div>

          {/* ── Playback + Run ────────────────────────── */}
          <div className="flex flex-col md:flex-row gap-4">

            {/* Run button */}
            <button onClick={handleRun}
              className="btn btn-primary brutalist-shadow-hover text-xl py-4 px-8 font-display uppercase flex items-center justify-center gap-2 min-w-[200px]">
              <Play className="w-6 h-6" /> RUN {algo.name.split('—')[0].split('(')[0].trim()}
            </button>

            {/* Playback controls */}
            {steps.length > 0 && (
              <div className="flex-1 brutalist-panel p-4 brutalist-shadow flex flex-wrap items-center gap-3">
                <button onClick={() => { setCurrentStep(0); setIsPlaying(false) }}
                  className="p-2 border-4 border-thonik-black hover:bg-gray-100" disabled={currentStep <= 0}>
                  <RotateCcw className="w-5 h-5" />
                </button>
                <button onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
                  className="p-2 border-4 border-thonik-black hover:bg-gray-100" disabled={currentStep <= 0}>
                  <SkipBack className="w-5 h-5" />
                </button>
                <button onClick={() => setIsPlaying(!isPlaying)}
                  className="p-2 px-4 border-4 border-thonik-black bg-thonik-black text-thonik-white hover:bg-thonik-accent hover:text-thonik-black">
                  {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                </button>
                <button onClick={() => setCurrentStep(Math.min(steps.length - 1, currentStep + 1))}
                  className="p-2 border-4 border-thonik-black hover:bg-gray-100" disabled={currentStep >= steps.length - 1}>
                  <SkipForward className="w-5 h-5" />
                </button>

                <span className="font-display text-sm uppercase">
                  Step {currentStep + 1} / {steps.length}
                </span>

                {/* Progress bar */}
                <div className="flex-1 h-3 bg-gray-200 border-2 border-thonik-black cursor-pointer min-w-[100px]"
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect()
                    const pct = (e.clientX - rect.left) / rect.width
                    setCurrentStep(Math.floor(pct * steps.length))
                  }}>
                  <div className="h-full bg-thonik-black transition-all" style={{ width: `${((currentStep + 1) / steps.length) * 100}%` }} />
                </div>

                {/* Speed */}
                <div className="flex items-center gap-2">
                  <span className="text-xs font-display">Speed:</span>
                  <input type="range" min="100" max="1500" value={1600 - speed}
                    onChange={e => setSpeed(1600 - parseInt(e.target.value))}
                    className="w-20 accent-thonik-black" />
                  <span className="text-xs font-mono w-12">{speed}ms</span>
                </div>
              </div>
            )}
          </div>

          {/* ── Execution Log ─────────────────────────── */}
          <div className="brutalist-panel p-5 brutalist-shadow bg-thonik-black text-thonik-white">
            <h3 className="text-2xl font-display mb-3">EXECUTION LOG</h3>
            <div className="p-4 border-4 border-thonik-white/20 font-mono text-sm leading-relaxed min-h-[60px] whitespace-pre-wrap">
              <AnimatePresence mode="wait">
                <motion.div key={currentStep}
                  initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                  className="text-thonik-accent">
                  {stepData?.text || (hasRun ? 'Algorithm complete.' : 'Select an algorithm, configure the graph, then click RUN.')}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Floyd-Warshall distance matrix */}
            {matrixDisplay && (
              <div className="mt-4 overflow-x-auto">
                <p className="text-xs font-display uppercase mb-2 text-gray-400">Distance Matrix</p>
                <table className="border-collapse text-center font-mono text-sm">
                  <thead>
                    <tr>
                      <th className="px-3 py-1 border border-gray-700"></th>
                      {matrixDisplay[0]?.values.map(v => (
                        <th key={v.to} className="px-3 py-1 border border-gray-700 text-thonik-accent">{v.to}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {matrixDisplay.map(row => (
                      <tr key={row.id}>
                        <td className="px-3 py-1 border border-gray-700 text-thonik-accent font-bold">{row.id}</td>
                        {row.values.map(v => (
                          <td key={v.to} className={`px-3 py-1 border border-gray-700 ${v.updated ? 'bg-yellow-600/40 text-yellow-300 font-bold' : 'text-white'}`}>
                            {v.dist}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Knapsack DP row */}
            {dpDisplay && (
              <div className="mt-4 overflow-x-auto">
                <p className="text-xs font-display uppercase mb-2 text-gray-400">DP Table (current row, capacity 0…{capacity})</p>
                <div className="flex gap-1">
                  {dpDisplay.map((v, i) => (
                    <div key={i} className={`flex flex-col items-center border border-gray-700 px-2 py-1 ${v > 0 ? 'bg-green-800/40' : ''}`}>
                      <span className="text-[10px] text-gray-500">{i}</span>
                      <span className="font-bold">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* BnB Matrix */}
            {bnbMatrixDisplay && (
              <div className="mt-4 overflow-x-auto">
                <p className="text-xs font-display uppercase mb-2 text-gray-400">Reduced Cost Matrix (Lower Bound: {stepData.bnbMatrix.bound})</p>
                <table className="border-collapse text-center font-mono text-sm">
                  <thead>
                    <tr>
                      <th className="px-3 py-1 border border-gray-700"></th>
                      {bnbMatrixDisplay[0]?.values.map(v => (
                        <th key={v.to} className="px-3 py-1 border border-gray-700 text-thonik-accent">{v.to}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {bnbMatrixDisplay.map(row => (
                      <tr key={row.id}>
                        <td className="px-3 py-1 border border-gray-700 text-thonik-accent font-bold">{row.id}</td>
                        {row.values.map((v, i) => (
                          <td key={i} className="px-3 py-1 border border-gray-700 text-white">
                            {v.dist}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* BnB Tree */}
            {bnbTreeDisplay && (
              <div className="mt-4 overflow-x-auto">
                <p className="text-xs font-display uppercase mb-2 text-gray-400">State Space Tree</p>
                <div className="flex flex-col gap-2 min-w-max p-4 border border-gray-700 bg-gray-900/50 max-h-96 overflow-y-auto">
                  {bnbTreeDisplay.map(node => (
                    <div key={node.id} className="flex items-center gap-2 text-xs font-mono" style={{ marginLeft: `${(node.path.length - 1) * 24}px` }}>
                      <span className="text-gray-500 w-8">#{node.id}</span>
                      <span className="text-thonik-accent w-32 truncate">Path: {node.path.map(p => nodes[p]?.id).join('→')}</span>
                      <span className="w-20">LB: {node.bound === Infinity ? '∞' : node.bound}</span>
                      <span>
                        {node.status === 'active' && <span className="text-blue-400 font-bold border border-blue-400 px-1">ACTIVE</span>}
                        {node.status === 'explored' && <span className="text-gray-400 border border-gray-400 px-1">EXPLORED</span>}
                        {node.status === 'pruned' && <span className="text-red-400 border border-red-400 px-1">PRUNED</span>}
                        {node.status === 'solution' && <span className="text-green-400 font-bold border border-green-400 px-1">SOLUTION</span>}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  )
}
