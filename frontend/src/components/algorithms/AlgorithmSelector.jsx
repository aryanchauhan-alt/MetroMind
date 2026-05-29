import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Check, Clock, Cpu, GitBranch } from 'lucide-react'
import { ALGORITHM_COLORS, ALGORITHM_NAMES } from '../../utils/constants'

function AlgorithmSelector({
  algorithms = [],
  selected = [],
  onSelectionChange,
  multiple = true,
  disabled = false,
}) {
  const handleToggle = (algoId) => {
    if (disabled) return

    if (multiple) {
      const newSelection = selected.includes(algoId)
        ? selected.filter((id) => id !== algoId)
        : [...selected, algoId]
      onSelectionChange(newSelection)
    } else {
      onSelectionChange([algoId])
    }
  }

  const getIcon = (category) => {
    switch (category) {
      case 'shortest_path':
        return GitBranch
      case 'optimization':
        return Clock
      case 'learning':
      case 'prediction':
        return Cpu
      default:
        return GitBranch
    }
  }

  return (
    <div className="space-y-2">
      {algorithms.map((algo, index) => {
        const isSelected = selected.includes(algo.id)
        const Icon = getIcon(algo.category)
        const color = ALGORITHM_COLORS[algo.id] || '#64748b'

        return (
          <motion.button
            key={algo.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.05 }}
            onClick={() => handleToggle(algo.id)}
            disabled={disabled || algo.available === false}
            className={`
              w-full p-3 rounded-lg text-left transition-all duration-200
              flex items-center gap-3
              ${disabled || algo.available === false
                ? 'opacity-50 cursor-not-allowed'
                : 'cursor-pointer hover:bg-metro-accent/30'
              }
              ${isSelected
                ? 'bg-metro-accent/50 border-2'
                : 'bg-metro-dark/50 border border-gray-800'
              }
            `}
            style={{
              borderColor: isSelected ? color : undefined,
            }}
          >
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: `${color}20` }}
            >
              <Icon className="w-5 h-5" style={{ color }} />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-medium truncate">
                  {ALGORITHM_NAMES[algo.id] || algo.name}
                </span>
                {algo.available === false && (
                  <span className="text-xs px-2 py-0.5 rounded bg-gray-700 text-gray-400">
                    Soon
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500 truncate">
                {algo.complexity || algo.category}
              </p>
            </div>

            {isSelected && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="w-6 h-6 rounded-full flex items-center justify-center"
                style={{ backgroundColor: color }}
              >
                <Check className="w-4 h-4 text-white" />
              </motion.div>
            )}
          </motion.button>
        )
      })}
    </div>
  )
}

export default AlgorithmSelector
