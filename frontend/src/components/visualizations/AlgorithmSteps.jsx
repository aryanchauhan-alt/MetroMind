import { useMemo, forwardRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ALGORITHM_COLORS } from '../../utils/constants'

const StepNode = forwardRef(({ node, isActive, isVisited, isPath, color }, ref) => {
  let bgColor = 'bg-gray-700'
  let borderColor = 'border-gray-600'
  let scale = 1

  if (isPath) {
    bgColor = 'bg-green-500'
    borderColor = 'border-green-400'
  } else if (isActive) {
    bgColor = ''
    borderColor = ''
    scale = 1.2
  } else if (isVisited) {
    bgColor = ''
    borderColor = ''
  }

  return (
    <motion.div
      ref={ref}
      layout
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale, opacity: 1 }}
      exit={{ scale: 0, opacity: 0 }}
      className={`
        w-8 h-8 rounded-full flex items-center justify-center
        text-xs font-mono border-2 transition-colors
        ${bgColor} ${borderColor}
      `}
      style={{
        backgroundColor: isActive || isVisited ? color : undefined,
        borderColor: isActive || isVisited ? color : undefined,
        opacity: isVisited && !isActive ? 0.6 : 1,
      }}
    >
      {node}
    </motion.div>
  )
})

function StepTimeline({ steps, currentStep, algorithm }) {
  const color = ALGORITHM_COLORS[algorithm] || '#0ea5e9'

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm text-gray-400">
        <span>Timeline</span>
        <span className="text-xs">({steps.length} steps)</span>
      </div>

      <div className="relative">
        {/* Timeline line */}
        <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-800" />

        {/* Steps */}
        <div className="space-y-3 max-h-80 overflow-y-auto pr-2">
          {steps.slice(Math.max(0, currentStep - 5), currentStep + 5).map((step, index) => {
            const actualIndex = Math.max(0, currentStep - 5) + index
            const isCurrentStep = actualIndex === currentStep

            return (
              <motion.div
                key={actualIndex}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className={`
                  flex items-center gap-3 pl-2
                  ${isCurrentStep ? 'opacity-100' : 'opacity-50'}
                `}
              >
                {/* Dot */}
                <div
                  className={`
                    w-4 h-4 rounded-full border-2 z-10
                    ${isCurrentStep ? 'bg-white' : 'bg-metro-darker'}
                  `}
                  style={{
                    borderColor: isCurrentStep ? color : '#374151',
                  }}
                />

                {/* Step info */}
                <div className="flex-1 bg-metro-dark/50 rounded px-3 py-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-500">
                      Step {actualIndex + 1}
                    </span>
                    <span className="text-xs font-mono uppercase">
                      {algorithm === 'knapsack' 
                        ? `Item ${step.item_index} (${step.action})` 
                        : `Node ${step.current_node}`}
                    </span>
                  </div>
                  <div className="text-xs text-gray-400 mt-1">
                    {algorithm === 'knapsack' ? (
                      `Weight: ${Math.round(step.current_weight || 0)} | Value: ${Math.round(step.current_value || 0)}`
                    ) : (
                      `Distance: ${(step.current_distance || step.g_score || 0).toFixed(1)}m`
                    )}
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function VisitedNodesGrid({ visited, current, path, algorithm }) {
  const color = ALGORITHM_COLORS[algorithm] || '#0ea5e9'
  const pathSet = new Set(path)

  const displayNodes = useMemo(() => {
    const nodes = [...new Set([...visited, current].filter(Boolean))]
    return nodes.slice(-30)
  }, [visited, current])

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-sm">
        <span className="text-gray-400">Explored Nodes</span>
        <span className="text-xs font-mono">{visited.length} total</span>
      </div>

      <div className="flex flex-wrap gap-1">
        <AnimatePresence mode="popLayout">
          {displayNodes.map((nodeId) => (
            <StepNode
              key={nodeId}
              node={nodeId}
              isActive={nodeId === current}
              isVisited={visited.includes(nodeId)}
              isPath={pathSet.has(nodeId)}
              color={color}
            />
          ))}
        </AnimatePresence>
      </div>

      {visited.length > 30 && (
        <p className="text-xs text-gray-500">
          Showing last 30 of {visited.length} nodes
        </p>
      )}
    </div>
  )
}

function FrontierVisualization({ frontier, algorithm }) {
  const color = ALGORITHM_COLORS[algorithm] || '#0ea5e9'

  if (!frontier || frontier.length === 0) {
    return null
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-sm">
        <span className="text-gray-400">Frontier (Queue)</span>
        <span className="text-xs font-mono">{frontier.length} nodes</span>
      </div>

      <div className="flex gap-1 overflow-x-auto pb-2">
        {frontier.slice(0, 15).map((nodeId, index) => (
          <motion.div
            key={`${nodeId}-${index}`}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: index * 0.02 }}
            className="w-7 h-7 rounded flex items-center justify-center text-xs font-mono border"
            style={{
              borderColor: color,
              backgroundColor: `${color}20`,
              opacity: 1 - index * 0.05,
            }}
          >
            {nodeId}
          </motion.div>
        ))}
        {frontier.length > 15 && (
          <div className="w-7 h-7 rounded flex items-center justify-center text-xs text-gray-500">
            +{frontier.length - 15}
          </div>
        )}
      </div>
    </div>
  )
}

function AlgorithmSteps({
  steps = [],
  currentStep = 0,
  path = [],
  algorithm = 'dijkstra',
  variant = 'grid',
}) {
  const currentStepData = steps[currentStep]
  const visited = currentStepData?.visited || []
  const current = currentStepData?.current_node
  const frontier = currentStepData?.frontier || []

  if (steps.length === 0) {
    return (
      <div className="text-center text-gray-500 py-8">
        <p>No algorithm steps to display.</p>
      </div>
    )
  }

  if (variant === 'timeline') {
    return <StepTimeline steps={steps} currentStep={currentStep} algorithm={algorithm} />
  }

  return (
    <div className="space-y-6">
      <VisitedNodesGrid
        visited={visited}
        current={current}
        path={path}
        algorithm={algorithm}
      />

      <FrontierVisualization frontier={frontier} algorithm={algorithm} />
    </div>
  )
}

AlgorithmSteps.Timeline = StepTimeline
AlgorithmSteps.Grid = VisitedNodesGrid
AlgorithmSteps.Frontier = FrontierVisualization

export default AlgorithmSteps
