import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { Trophy, Clock, Route, Zap } from 'lucide-react'
import { ALGORITHM_COLORS, ALGORITHM_NAMES } from '../../utils/constants'
import { formatExecutionTime, formatDistance } from '../../utils/helpers'

function BarChart({ data, maxValue, color, label }) {
  const percentage = maxValue > 0 ? (data / maxValue) * 100 : 0

  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-gray-400">{label}</span>
        <span className="font-mono">{typeof data === 'number' ? data.toFixed(2) : data}</span>
      </div>
      <div className="h-2 bg-metro-dark rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="h-full rounded-full"
          style={{ backgroundColor: color }}
        />
      </div>
    </div>
  )
}

function ComparisonCard({ result, isWinner, rank }) {
  const color = ALGORITHM_COLORS[result.algorithm] || '#64748b'
  const name = ALGORITHM_NAMES[result.algorithm] || result.algorithm

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: rank * 0.1 }}
      className={`
        p-4 rounded-xl border-2 transition-all
        ${isWinner
          ? 'bg-green-500/10 border-green-500/50'
          : 'bg-metro-darker border-gray-800'
        }
      `}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: color }}
          />
          <h4 className="font-semibold text-lg">{name}</h4>
        </div>
        {isWinner && (
          <div className="flex items-center gap-1 text-green-400">
            <Trophy className="w-5 h-5" />
            <span className="text-sm font-medium">Winner</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-gray-400 text-xs">
            <Clock className="w-3 h-3" />
            Execution Time
          </div>
          <p className="font-mono text-lg" style={{ color }}>
            {formatExecutionTime(result.execution_time_ms)}
          </p>
        </div>

        <div className="space-y-1">
          <div className="flex items-center gap-2 text-gray-400 text-xs">
            <Route className="w-3 h-3" />
            Distance
          </div>
          <p className="font-mono text-lg">
            {formatDistance(result.result?.distance_m || 0)}
          </p>
        </div>

        <div className="space-y-1">
          <div className="flex items-center gap-2 text-gray-400 text-xs">
            <Zap className="w-3 h-3" />
            Nodes Visited
          </div>
          <p className="font-mono text-lg">
            {result.result?.nodes_visited || 0}
          </p>
        </div>

        <div className="space-y-1">
          <div className="flex items-center gap-2 text-gray-400 text-xs">
            Path Length
          </div>
          <p className="font-mono text-lg">
            {result.result?.path_length || 0}
          </p>
        </div>
      </div>

      {result.metrics?.efficiency && (
        <div className="mt-4 pt-4 border-t border-gray-800">
          <div className="flex justify-between text-sm">
            <span className="text-gray-400">Efficiency</span>
            <span className="font-mono">
              {(result.metrics.efficiency * 100).toFixed(1)}%
            </span>
          </div>
        </div>
      )}
    </motion.div>
  )
}

function AlgorithmComparison({ results = [], winner = null }) {
  const sortedResults = useMemo(() => {
    return [...results].sort((a, b) => a.execution_time_ms - b.execution_time_ms)
  }, [results])

  const maxTime = useMemo(() => {
    return Math.max(...results.map((r) => r.execution_time_ms))
  }, [results])

  const maxVisited = useMemo(() => {
    return Math.max(...results.map((r) => r.result?.nodes_visited || 0))
  }, [results])

  if (results.length === 0) {
    return (
      <div className="text-center text-gray-500 py-12">
        <p>No comparison results yet.</p>
        <p className="text-sm">Run a comparison to see results.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Summary Bar Chart */}
      <div className="bg-metro-dark/50 rounded-xl p-4">
        <h4 className="text-sm font-medium text-gray-400 mb-4">
          Execution Time Comparison
        </h4>
        <div className="space-y-3">
          {sortedResults.map((result) => (
            <BarChart
              key={result.algorithm}
              data={result.execution_time_ms}
              maxValue={maxTime}
              color={ALGORITHM_COLORS[result.algorithm]}
              label={ALGORITHM_NAMES[result.algorithm] || result.algorithm}
            />
          ))}
        </div>
      </div>

      {/* Nodes Visited Chart */}
      <div className="bg-metro-dark/50 rounded-xl p-4">
        <h4 className="text-sm font-medium text-gray-400 mb-4">
          Nodes Explored
        </h4>
        <div className="space-y-3">
          {sortedResults.map((result) => (
            <BarChart
              key={`visited-${result.algorithm}`}
              data={result.result?.nodes_visited || 0}
              maxValue={maxVisited}
              color={ALGORITHM_COLORS[result.algorithm]}
              label={ALGORITHM_NAMES[result.algorithm] || result.algorithm}
            />
          ))}
        </div>
      </div>

      {/* Detail Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {sortedResults.map((result, index) => (
          <ComparisonCard
            key={result.algorithm}
            result={result}
            isWinner={result.algorithm === winner}
            rank={index}
          />
        ))}
      </div>
    </div>
  )
}

export default AlgorithmComparison
