import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { Play, Pause, SkipBack, SkipForward, RotateCcw } from 'lucide-react'
import Button from '../ui/Button'
import { ALGORITHM_COLORS } from '../../utils/constants'

function StepVisualizer({
  steps = [],
  currentStep = 0,
  algorithm = 'dijkstra',
  onStepChange,
  isPlaying = false,
  onPlayPause,
  onReset,
  speed = 100,
  onSpeedChange,
}) {
  const progressRef = useRef(null)
  const color = ALGORITHM_COLORS[algorithm] || '#0ea5e9'

  const progress = steps.length > 0 ? ((currentStep + 1) / steps.length) * 100 : 0
  const currentStepData = steps[currentStep] || null

  const handleProgressClick = (e) => {
    if (!progressRef.current || steps.length === 0) return

    const rect = progressRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left
    const percentage = x / rect.width
    const stepIndex = Math.floor(percentage * steps.length)
    onStepChange(Math.max(0, Math.min(stepIndex, steps.length - 1)))
  }

  const handlePrev = () => {
    if (currentStep > 0) {
      onStepChange(currentStep - 1)
    }
  }

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      onStepChange(currentStep + 1)
    }
  }

  if (steps.length === 0) {
    return (
      <div className="text-center text-gray-500 py-8">
        <p>No steps to visualize.</p>
        <p className="text-sm">Run an algorithm with steps enabled.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Progress Bar */}
      <div
        ref={progressRef}
        onClick={handleProgressClick}
        className="h-3 bg-metro-dark rounded-full cursor-pointer overflow-hidden"
      >
        <motion.div
          className="h-full rounded-full"
          style={{ backgroundColor: color }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.1 }}
        />
      </div>

      {/* Step Counter */}
      <div className="flex items-center justify-between text-sm">
        <span className="text-gray-400">
          Step {currentStep + 1} of {steps.length}
        </span>
        <span className="font-mono" style={{ color }}>
          {progress.toFixed(0)}%
        </span>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          icon={RotateCcw}
          onClick={onReset}
          disabled={currentStep === 0}
        />
        <Button
          variant="ghost"
          size="sm"
          icon={SkipBack}
          onClick={handlePrev}
          disabled={currentStep === 0}
        />
        <Button
          variant="primary"
          size="md"
          icon={isPlaying ? Pause : Play}
          onClick={onPlayPause}
          className="w-12 h-12 rounded-full"
        />
        <Button
          variant="ghost"
          size="sm"
          icon={SkipForward}
          onClick={handleNext}
          disabled={currentStep >= steps.length - 1}
        />
      </div>

      {/* Speed Control */}
      <div className="flex items-center gap-3">
        <span className="text-sm text-gray-400">Speed:</span>
        <input
          type="range"
          min="20"
          max="500"
          value={500 - speed}
          onChange={(e) => onSpeedChange(500 - parseInt(e.target.value))}
          className="flex-1 accent-primary-500"
        />
        <span className="text-sm font-mono w-16">{speed}ms</span>
      </div>

      {/* Current Step Details */}
      {currentStepData && (
        <motion.div
          key={currentStep}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-metro-dark/50 rounded-lg p-4 space-y-3"
        >
          <h4 className="font-medium text-sm text-gray-300">Step Details</h4>

          {/* Classical Algorithm Steps */}
          {(algorithm === 'dijkstra' || algorithm === 'astar') && (
            <>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-gray-500">Current Node</span>
                  <p className="font-mono">{currentStepData.current_node}</p>
                </div>
                <div>
                  <span className="text-gray-500">Visited Count</span>
                  <p className="font-mono">{currentStepData.visited_count || currentStepData.visited?.length || 0}</p>
                </div>
                <div>
                  <span className="text-gray-500">Current Distance</span>
                  <p className="font-mono">
                    {(currentStepData.current_distance || currentStepData.g_score || 0).toFixed(1)}m
                  </p>
                </div>
                <div>
                  <span className="text-gray-500">Frontier Size</span>
                  <p className="font-mono">{currentStepData.frontier?.length || 0}</p>
                </div>
              </div>

              <div className="pt-2 border-t border-gray-800">
                <span className="text-xs text-gray-500">Recently Visited</span>
                <div className="flex flex-wrap gap-1 mt-1">
                  {(currentStepData.visited || []).slice(-10).map((nodeId, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 text-xs rounded bg-metro-accent/50 font-mono"
                      style={{
                        opacity: 0.4 + (i / 10) * 0.6,
                      }}
                    >
                      {nodeId}
                    </span>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* RL Algorithm Steps */}
          {algorithm === 'rl' && (
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-gray-500">Episode</span>
                <p className="font-mono text-purple-400">{currentStepData.episode || currentStep + 1}</p>
              </div>
              <div>
                <span className="text-gray-500">Total Reward</span>
                <p className="font-mono text-green-400">
                  {(currentStepData.total_reward || 0).toFixed(2)}
                </p>
              </div>
              <div>
                <span className="text-gray-500">Epsilon</span>
                <p className="font-mono">{(currentStepData.epsilon || 0).toFixed(3)}</p>
              </div>
              <div>
                <span className="text-gray-500">Steps Taken</span>
                <p className="font-mono">{currentStepData.steps || 0}</p>
              </div>
              {currentStepData.reached_goal !== undefined && (
                <div className="col-span-2">
                  <span className="text-gray-500">Status</span>
                  <p className={`font-medium ${currentStepData.reached_goal ? 'text-green-400' : 'text-yellow-400'}`}>
                    {currentStepData.reached_goal ? 'Goal Reached!' : 'Exploring...'}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Traffic Control Steps */}
          {algorithm === 'traffic_control' && (
            <div className="space-y-2 text-sm">
              <div>
                <span className="text-gray-500">Action</span>
                <p className="font-mono text-green-400">{currentStepData.description}</p>
              </div>
              {currentStepData.nodes && (
                <div className="pt-2 border-t border-gray-800 grid grid-cols-3 gap-2">
                  {Object.entries(currentStepData.nodes).slice(0, 3).map(([nid, data]) => (
                    <div key={nid} className="bg-metro-darker p-2 rounded">
                      <span className="text-xs text-gray-500 block">Int {nid} Phase</span>
                      <span className="font-mono text-yellow-400">{data.phase}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* GNN Algorithm Steps */}
          {algorithm === 'gnn' && (
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-gray-500">Layer</span>
                <p className="font-mono text-cyan-400">{currentStepData.layer + 1 || 1}</p>
              </div>
              <div>
                <span className="text-gray-500">Node</span>
                <p className="font-mono">{currentStepData.node || 0}</p>
              </div>
              {currentStepData.embedding && (
                <div className="col-span-2">
                  <span className="text-gray-500">Embedding (first 3)</span>
                  <div className="flex gap-1 mt-1">
                    {currentStepData.embedding.slice(0, 3).map((val, i) => (
                      <span key={i} className="px-2 py-0.5 text-xs rounded bg-cyan-900/50 font-mono">
                        {val.toFixed(3)}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {currentStepData.attention_weights && (
                <div className="col-span-2">
                  <span className="text-gray-500">Top Attention</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {Object.entries(currentStepData.attention_weights)
                      .sort((a, b) => b[1] - a[1])
                      .slice(0, 3)
                      .map(([node, weight]) => (
                        <span key={node} className="px-2 py-0.5 text-xs rounded bg-purple-900/50 font-mono">
                          {node}: {weight.toFixed(2)}
                        </span>
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* MST Steps */}
          {['mst','prim','kruskal'].includes(algorithm) && currentStepData && (
            <div className="grid grid-cols-2 gap-3 text-sm">
              {currentStepData.node !== undefined && (
                <div>
                  <span className="text-gray-500">Node</span>
                  <p className="font-mono">{currentStepData.node}</p>
                </div>
              )}
              {currentStepData.edge !== undefined && (
                <div>
                  <span className="text-gray-500">Edge</span>
                  <p className="font-mono">{JSON.stringify(currentStepData.edge)}</p>
                </div>
              )}
              {currentStepData.weight !== undefined && (
                <div>
                  <span className="text-gray-500">Weight</span>
                  <p className="font-mono">{currentStepData.weight.toFixed(2)}</p>
                </div>
              )}
            </div>
          )}

          {/* Graph Coloring Steps — Welsh-Powell Explanation */}
          {['coloring','graph_coloring'].includes(algorithm) && currentStepData && (
            <div className="space-y-2 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-gray-500">Current Node</span>
                  <p className="font-mono text-yellow-400">{currentStepData.current_node}</p>
                </div>
                <div>
                  <span className="text-gray-500">Assigned Color</span>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="w-5 h-5 rounded" style={{
                      backgroundColor: ['#ef4444','#3b82f6','#22c55e','#eab308','#a855f7','#f97316'][currentStepData.assigned_color % 6]
                    }}/>
                    <span className="font-mono">C{currentStepData.assigned_color}</span>
                  </div>
                </div>
                <div>
                  <span className="text-gray-500">Nodes Colored</span>
                  <p className="font-mono">{currentStepData.nodes_colored || Object.keys(currentStepData.coloring || {}).length}</p>
                </div>
                <div>
                  <span className="text-gray-500">Available Colors</span>
                  <div className="flex gap-1 mt-1">
                    {(currentStepData.available_colors || []).map(c => (
                      <span key={c} className="px-1.5 py-0.5 text-xs rounded font-mono" style={{
                        backgroundColor: ['#ef4444','#3b82f6','#22c55e','#eab308','#a855f7','#f97316'][c % 6],
                        color: '#fff'
                      }}>C{c}</span>
                    ))}
                  </div>
                </div>
              </div>
              {currentStepData.conflicts?.length > 0 && (
                <div className="pt-2 border-t border-gray-800">
                  <span className="text-xs text-red-400">Conflicting Neighbors (already colored):</span>
                  <div className="flex gap-1 mt-1">
                    {currentStepData.conflicts.map((nid, i) => (
                      <span key={i} className="px-2 py-0.5 text-xs rounded bg-red-900/50 font-mono text-red-300">
                        Node {nid}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <p className="text-xs text-gray-400 italic pt-1">
                Welsh-Powell picks the smallest color not used by any neighbor.
              </p>
            </div>
          )}

          {/* Knapsack Steps */}
          {algorithm === 'knapsack' && currentStepData && (
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-gray-500">Action</span>
                <p className={`font-mono ${currentStepData.action === 'include' ? 'text-green-400' : currentStepData.action === 'exclude' ? 'text-red-400' : 'text-yellow-400'}`}>
                  {currentStepData.action?.toUpperCase()}
                </p>
              </div>
              <div>
                <span className="text-gray-500">Items Selected</span>
                <p className="font-mono">{currentStepData.num_selected || currentStepData.selected_items?.length || 0}</p>
              </div>
              <div>
                <span className="text-gray-500">Current Weight</span>
                <p className="font-mono">{(currentStepData.current_weight || 0).toFixed(1)}</p>
              </div>
              <div>
                <span className="text-gray-500">Current Value</span>
                <p className="font-mono text-green-400">{(currentStepData.current_value || 0).toFixed(1)}</p>
              </div>
            </div>
          )}

          {/* TSP Steps */}
          {['tsp','nearest','2opt','heldkarp'].includes(algorithm) && currentStepData && (
            <div className="space-y-2 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-gray-500">Action</span>
                  <p className={`font-mono ${currentStepData.action === 'complete' ? 'text-green-400' : 'text-blue-400'}`}>
                    {currentStepData.action?.toUpperCase()}
                  </p>
                </div>
                <div>
                  <span className="text-gray-500">Tour Distance</span>
                  <p className="font-mono">{(currentStepData.current_distance || 0).toFixed(1)}</p>
                </div>
                <div>
                  <span className="text-gray-500">Path Length</span>
                  <p className="font-mono">{currentStepData.path_length || currentStepData.current_path?.length || 0}</p>
                </div>
                <div>
                  <span className="text-gray-500">Remaining</span>
                  <p className="font-mono">{currentStepData.nodes_remaining?.length || 0}</p>
                </div>
              </div>
              {currentStepData.current_path && (
                <div className="pt-2 border-t border-gray-800">
                  <span className="text-xs text-gray-500">Current Tour</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {currentStepData.current_path.map((nid, i) => (
                      <span key={i} className="px-2 py-0.5 text-xs rounded bg-blue-900/50 font-mono text-blue-300">
                        {nid}{i < currentStepData.current_path.length - 1 ? ' →' : ''}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </motion.div>
      )}
    </div>
  )
}

export default StepVisualizer
